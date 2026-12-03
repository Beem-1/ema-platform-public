#!/usr/bin/env node
/**
 * EMA Hub — Lightweight & Versatile User Simulation Runner
 *
 * Usage:
 *   node scripts/simulate-users.mjs [--profile smoke|realistic|stress]
 *     [--users N] [--days N] [--seed N] [--chaos] [--url URL]
 *     [--port PORT] [--keep-alive] [--clinic-code CODE]
 */

import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  buildCohort,
  CHAT_SAMPLES,
  createRng,
  generateSurveyAnswers,
  pick,
  resolvePiping,
} from './simulation/personas.mjs';
import {
  SimSupabaseClient,
  TelemetryCollector,
  withTransientRetry,
} from './simulation/client.mjs';
import { runVerifications } from './simulation/verifiers.mjs';
import {
  buildPersonaBreakdown,
  printConsoleSummary,
  writeReports,
} from './simulation/reporter.mjs';
import { analyzeUxAndFriction } from './simulation/ux-analyzer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOCK_SERVER_PATH = path.join(__dirname, 'mock-supabase.mjs');
const REPORTS_DIR = path.join(__dirname, 'sim-reports');

const PROFILES = {
  smoke: { users: 12, days: 7, concurrency: 6, chaos: false },
  realistic: { users: 30, days: 14, concurrency: 10, chaos: false },
  stress: { users: 100, days: 14, concurrency: 25, chaos: true },
};

function parseArgs(argv) {
  const opts = {
    profile: 'smoke',
    users: null,
    days: null,
    seed: 42,
    chaos: null,
    url: null,
    port: null,
    keepAlive: false,
    clinicCode: 'EXAMPLE-2027',
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--profile') opts.profile = argv[++i];
    else if (arg === '--users') opts.users = Number(argv[++i]);
    else if (arg === '--days') opts.days = Number(argv[++i]);
    else if (arg === '--seed') opts.seed = Number(argv[++i]);
    else if (arg === '--chaos') opts.chaos = true;
    else if (arg === '--no-chaos') opts.chaos = false;
    else if (arg === '--url') opts.url = argv[++i];
    else if (arg === '--port') opts.port = Number(argv[++i]);
    else if (arg === '--keep-alive') opts.keepAlive = true;
    else if (arg === '--clinic-code') opts.clinicCode = argv[++i];
  }

  const preset = PROFILES[opts.profile];
  if (!preset) {
    throw new Error(
      `Tuntematon profiili "${opts.profile}". Käytä: ${Object.keys(PROFILES).join(', ')}`
    );
  }

  return {
    ...opts,
    users: opts.users ?? preset.users,
    days: opts.days ?? preset.days,
    concurrency: preset.concurrency,
    chaos: opts.chaos ?? preset.chaos,
  };
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitForHealth(baseUrl, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/health`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`Mock Supabase server did not become healthy at ${baseUrl} within ${timeoutMs}ms`);
}

async function startMockServer(port) {
  const child = spawn(process.execPath, [MOCK_SERVER_PATH], {
    env: {
      ...process.env,
      MOCK_SUPABASE_PORT: String(port),
      MOCK_SUPABASE_HOST: '127.0.0.1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await waitForHealth(baseUrl);
  } catch (err) {
    child.kill('SIGTERM');
    throw new Error(`${err.message}${stderr ? `\n${stderr}` : ''}`);
  }
  return { child, baseUrl };
}

async function runInBatches(items, batchSize, worker) {
  for (let i = 0; i < items.length; i += batchSize) {
    const slice = items.slice(i, i + batchSize);
    await Promise.all(slice.map(worker));
  }
}

async function flushOfflineQueue(user, userClient, telemetry) {
  if (user.offlineQueue.length === 0) return;
  const jobs = [...user.offlineQueue];
  user.offlineQueue = [];

  for (const job of jobs) {
    await withTransientRetry(
      () =>
        userClient.upsert('responses', job.payload, {
          onConflict: 'schedule_id,question_id',
        }),
      telemetry
    );
    if (job.scheduleId) {
      await withTransientRetry(
        () => userClient.update('schedules', { id: `eq.${job.scheduleId}` }, { status: 'completed' }),
        telemetry
      );
    }
    if (job.safetyAlerts.length > 0) {
      await withTransientRetry(
        () => userClient.insert('safety_alerts', job.safetyAlerts),
        telemetry
      );
    }
  }

  user.stats.offlineBatchesFlushed++;

  // Simulate realistic duplicate retry on the last job to verify upsert idempotency
  const lastJob = jobs[jobs.length - 1];
  if (lastJob?.scheduleId) {
    await withTransientRetry(
      () =>
        userClient.upsert('responses', lastJob.payload, {
          onConflict: 'schedule_id,question_id',
        }),
      telemetry
    );
    user.stats.duplicateRetries++;
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(`
EMA Hub — Käyttäjäsimulaatio

Käyttö:
  node scripts/simulate-users.mjs [asetukset]

Asetukset:
  --profile <smoke|realistic|stress>  Valmis ajoprofiili (oletus: smoke)
  --users <N>                         Virtuaalikäyttäjien määrä
  --days <N>                          Simuloitujen virtuaalipäivien määrä
  --seed <N>                          Deterministinen siemenluku (oletus: 42)
  --chaos                             Ota käyttöön 503-häiriöinjektio & retry-testaus
  --url <URL>                         Käytä olemassa olevaa Supabase/mock-palvelinta
  --port <PORT>                       Portti käynnistettävälle mock-palvelimelle
  --keep-alive                        Jätä mock-palvelin käyntiin simulaation jälkeen
  --clinic-code <CODE>                Tutkimuksen klinikkakoodi (oletus: EXAMPLE-2027)
`);
    process.exit(0);
  }

  const startedAt = performance.now();
  const rng = createRng(opts.seed);
  const telemetry = new TelemetryCollector();

  let mockProc = null;
  let targetUrl = opts.url;

  if (!targetUrl) {
    const port = opts.port || (opts.keepAlive ? 54321 : await getFreePort());
    const started = await startMockServer(port);
    mockProc = started.child;
    targetUrl = started.baseUrl;
  }

  const cleanup = () => {
    if (mockProc && !opts.keepAlive) {
      mockProc.kill('SIGTERM');
    }
  };
  process.on('SIGINT', () => {
    cleanup();
    process.exit(130);
  });

  try {
    const baseClient = new SimSupabaseClient({
      baseUrl: targetUrl,
      telemetry,
      chaos: opts.chaos,
      rng,
    });

    // 1. Researcher sign-in & study metadata load
    const researcherSession = await baseClient.signInResearcher();
    const researcherClient = baseClient.withToken(researcherSession.access_token);

    const studyRows = await researcherClient.rpc('study_join_info', {
      p_code: opts.clinicCode,
    });
    if (!Array.isArray(studyRows) || studyRows.length === 0) {
      throw new Error(`Tutkimusta klinikkakoodilla "${opts.clinicCode}" ei löytynyt.`);
    }
    const study = studyRows[0];

    const [surveys, questions, protocols] = await Promise.all([
      researcherClient.select('surveys', { study_id: `eq.${study.id}`, is_active: 'eq.true' }),
      researcherClient.select('questions', { order: 'order_index.asc' }),
      researcherClient.select('study_protocols', { study_id: `eq.${study.id}` }),
    ]);

    const surveysById = new Map(surveys.map((s) => [s.id, s]));
    const questionsBySurvey = new Map();
    for (const q of questions) {
      if (!surveysById.has(q.survey_id)) continue;
      if (!questionsBySurvey.has(q.survey_id)) questionsBySurvey.set(q.survey_id, []);
      questionsBySurvey.get(q.survey_id).push(q);
    }

    const eventSurveys = surveys.filter((s) => s.trigger_type === 'event');
    const scheduledProtocols = protocols.filter((p) => surveysById.has(p.survey_id));

    // 2. Build & enroll virtual participant cohort
    const cohort = buildCohort(opts.users, rng);
    const invalidClinicRejections = { attempted: 0, rejected: 0 };
    const userClients = new Map();

    await runInBatches(cohort, opts.concurrency, async (user) => {
      const anonSession = await baseClient.signUpAnonymous();
      const userClient = baseClient.withToken(anonSession.access_token);
      userClients.set(user.simIndex, userClient);

      // Edge-case persona tests invalid clinic code first
      if (user.config.edgeCase) {
        invalidClinicRejections.attempted++;
        user.stats.invalidClinicAttempts++;
        const badRes = await userClient.rpc('study_join_info', { p_code: 'INVALID-9999' });
        if (Array.isArray(badRes) && badRes.length === 0) {
          invalidClinicRejections.rejected++;
        }
      }

      const joinInfo = await userClient.rpc('study_join_info', { p_code: opts.clinicCode });
      if (!Array.isArray(joinInfo) || joinInfo.length === 0) {
        throw new Error(`Participant ${user.simIndex} failed study_join_info`);
      }

      const reg = await userClient.rpc('register_anonymous_participant', {
        clinic_code: opts.clinicCode,
        p_auth_id: anonSession.user.id,
        p_language: user.language,
        p_timezone: user.timezone,
      });

      user.participantId = reg.participant_id;
      user.participantCode = reg.participant_code;
      user.studyId = reg.study_id;

      await userClient.rpc('schedule_from_enrollment', {
        p_participant_id: user.participantId,
      });
    });

    // 3. Simulate time-compressed longitudinal days
    const nowMs = Date.now();
    const dayMs = 24 * 3600_000;

    for (let day = 1; day <= opts.days; day++) {
      const virtualDayBaseMs = nowMs - (opts.days - day) * dayMs;

      await runInBatches(cohort, opts.concurrency, async (user) => {
        const userClient = userClients.get(user.simIndex);

        // Edge-case users switch language mid-study
        if (user.config.edgeCase && day === Math.ceil(opts.days / 2)) {
          user.language = user.language === 'fi' ? 'en' : 'fi';
          await withTransientRetry(
            () =>
              userClient.update(
                'participants',
                { id: `eq.${user.participantId}` },
                { language: user.language }
              ),
            telemetry
          );
        }

        // Early dropout logic
        if (user.config.dropoutDay && day > user.config.dropoutDay) {
          if (!user.withdrawn && rng() < 0.5) {
            user.withdrawn = true;
            const reasons =
              user.language === 'fi'
                ? ['Liikaa ilmoituksia', 'Aikataulu ei sopinut', 'Kyselyt tuntuivat liian pitkiltä']
                : ['Too many notifications', 'Schedule did not fit', 'Surveys felt too long'];
            await withTransientRetry(
              () =>
                userClient.update(
                  'participants',
                  { id: `eq.${user.participantId}` },
                  {
                    status: 'withdrawn',
                    withdrawal_reason: pick(rng, reasons),
                    withdrawn_at: new Date(virtualDayBaseMs + 10 * 3600_000).toISOString(),
                  }
                ),
              telemetry
            );
          }
          return;
        }

        // Fetch day 1 enrollment schedules or generate subsequent day schedules
        let daySchedules = [];
        if (day === 1) {
          daySchedules = await userClient.select('schedules', {
            participant_id: `eq.${user.participantId}`,
            status: 'eq.pending',
          });
        } else if (scheduledProtocols.length > 0) {
          const toInsert = [];
          for (const proto of scheduledProtocols) {
            const count = Math.max(1, Math.min(3, Number(proto.prompts_per_day) || 1));
            const expiryMins = Number(proto.expiry_minutes) || 90;
            for (let pIdx = 0; pIdx < count; pIdx++) {
              const triggerMs = virtualDayBaseMs + (8 + pIdx * 4) * 3600_000;
              toInsert.push({
                participant_id: user.participantId,
                survey_id: proto.survey_id,
                trigger_time: new Date(triggerMs).toISOString(),
                status: 'pending',
                expiry_minutes: expiryMins,
                expires_at: new Date(triggerMs + expiryMins * 60_000).toISOString(),
              });
            }
          }
          daySchedules = await withTransientRetry(
            () => researcherClient.insert('schedules', toInsert, { allowFault: false }),
            telemetry
          );
        }

        // Answer, expire, or skip each prompt
        for (const sched of daySchedules) {
          user.stats.promptsSeen++;
          const qs = questionsBySurvey.get(sched.survey_id) || [];
          if (qs.length === 0) continue;

          const willAnswer = rng() < user.config.responseRate;
          if (!willAnswer) {
            if (day < opts.days) {
              // Past day unanswered prompt expires
              await withTransientRetry(
                () =>
                  researcherClient.update(
                    'schedules',
                    { id: `eq.${sched.id}` },
                    { status: 'expired' },
                    { allowFault: false }
                  ),
                telemetry
              );
              user.stats.promptsExpired++;
            } else {
              user.stats.promptsSkipped++;
            }
            continue;
          }

          const { ordered, visibleQuestions, answers, safetyTriggers } = generateSurveyAnswers(
            user,
            qs,
            rng
          );

          // Verify piping resolution on any visible piped question
          for (const q of visibleQuestions) {
            const qText = q.translations?.[user.language]?.text || q.text;
            if (qText.includes('{{')) {
              resolvePiping(qText, ordered, answers);
            }
          }

          const answeredAt = new Date(virtualDayBaseMs + (9 + rng() * 10) * 3600_000).toISOString();
          const payload = visibleQuestions
            .filter((q) => answers[q.id] !== undefined)
            .map((q) => ({
              participant_id: user.participantId,
              survey_id: sched.survey_id,
              question_id: q.id,
              schedule_id: sched.id,
              answer_value: { value: answers[q.id] },
              created_at: answeredAt,
            }));

          const safetyAlerts = safetyTriggers.map((tr) => ({
            study_id: user.studyId,
            participant_id: user.participantId,
            survey_id: sched.survey_id,
            question_id: tr.question.id,
            trigger_value: tr.value,
            threshold: tr.threshold,
            status: 'open',
            created_at: answeredAt,
          }));

          if (user.config.offlineBatch) {
            user.offlineQueue.push({
              scheduleId: sched.id,
              payload,
              safetyAlerts,
            });
            user.stats.promptsCompleted++;
            user.stats.safetyAlertsTriggered += safetyAlerts.length;
            if (user.offlineQueue.length >= 3) {
              await flushOfflineQueue(user, userClient, telemetry);
            }
          } else {
            await withTransientRetry(
              () =>
                userClient.upsert('responses', payload, {
                  onConflict: 'schedule_id,question_id',
                }),
              telemetry
            );
            await withTransientRetry(
              () =>
                userClient.update(
                  'schedules',
                  { id: `eq.${sched.id}` },
                  { status: 'completed' }
                ),
              telemetry
            );
            if (safetyAlerts.length > 0) {
              await withTransientRetry(
                () => userClient.insert('safety_alerts', safetyAlerts),
                telemetry
              );
              user.stats.safetyAlertsTriggered += safetyAlerts.length;
            }
            user.stats.promptsCompleted++;

            // Edge-case persona occasionally double-submits to test idempotency
            if (user.config.edgeCase && rng() < 0.25) {
              await withTransientRetry(
                () =>
                  userClient.upsert('responses', payload, {
                    onConflict: 'schedule_id,question_id',
                  }),
                telemetry
              );
              user.stats.duplicateRetries++;
            }
          }
        }

        // Optional event-contingent survey log
        if (eventSurveys.length > 0 && rng() < user.config.eventRate) {
          const evSurvey = pick(rng, eventSurveys);
          const evQs = questionsBySurvey.get(evSurvey.id) || [];
          const { visibleQuestions, answers } = generateSurveyAnswers(user, evQs, rng);
          const evAt = new Date(virtualDayBaseMs + (12 + rng() * 6) * 3600_000).toISOString();
          const evPayload = visibleQuestions
            .filter((q) => answers[q.id] !== undefined)
            .map((q) => ({
              participant_id: user.participantId,
              survey_id: evSurvey.id,
              question_id: q.id,
              schedule_id: null,
              answer_value: { value: answers[q.id] },
              created_at: evAt,
            }));
          if (evPayload.length > 0) {
            await withTransientRetry(
              () => userClient.insert('responses', evPayload),
              telemetry
            );
            user.stats.eventLogsSubmitted++;
          }
        }

        // Participant chat message
        if (
          day === Math.min(opts.days, 3) &&
          rng() < user.config.chatRate
        ) {
          const pool = CHAT_SAMPLES[user.language] || CHAT_SAMPLES.en;
          const text = pick(rng, user.config.distressBias ? pool.distress : pool.normal);
          await withTransientRetry(
            () =>
              userClient.insert('chat_messages', {
                participant_id: user.participantId,
                sender_type: 'participant',
                text,
                is_read: false,
              }),
            telemetry
          );
          user.stats.chatMessagesSent++;
        }
      });
    }

    // Flush any remaining offline batches at the end of the study
    await runInBatches(cohort, opts.concurrency, async (user) => {
      if (user.offlineQueue.length > 0) {
        await flushOfflineQueue(user, userClients.get(user.simIndex), telemetry);
      }
    });

    // 4. Researcher dashboard triage & export verification workflow
    const simIds = new Set(cohort.map((u) => u.participantId));
    const [unreadMsgs, openAlerts] = await Promise.all([
      researcherClient.select('chat_messages', {
        sender_type: 'eq.participant',
        is_read: 'eq.false',
      }),
      researcherClient.select('safety_alerts', { status: 'eq.open' }),
    ]);

    const participantLangById = new Map(cohort.map((u) => [u.participantId, u.language]));
    const simUnread = unreadMsgs.filter((m) => simIds.has(m.participant_id));
    for (const msg of simUnread) {
      const lang = participantLangById.get(msg.participant_id) || 'en';
      const replyText = pick(rng, (CHAT_SAMPLES[lang] || CHAT_SAMPLES.en).researcherReply);
      await researcherClient.update(
        'chat_messages',
        { id: `eq.${msg.id}` },
        { is_read: true },
        { allowFault: false }
      );
      await researcherClient.insert(
        'chat_messages',
        {
          participant_id: msg.participant_id,
          sender_type: 'researcher',
          text: replyText,
          is_read: false,
        },
        { allowFault: false }
      );
    }

    const simOpenAlerts = openAlerts.filter((a) => simIds.has(a.participant_id));
    if (simOpenAlerts.length > 0) {
      await researcherClient.rpc('log_audit_event', {
        p_study_id: study.id,
        p_action: 'sim.safety_alerts_reviewed',
        p_detail: `Reviewed ${simOpenAlerts.length} clinical safety alerts`,
      });
    }

    await researcherClient.rpc('log_audit_event', {
      p_study_id: study.id,
      p_action: 'sim.triage_and_export_checked',
      p_detail: `Replied to ${simUnread.length} participant messages and verified study export`,
    });

    // 5. Run integrity checks & generate reports
    const telemetrySummary = telemetry.summarize();
    const verification = await runVerifications({
      researcherClient,
      cohort,
      surveysById,
      questionsBySurvey,
      telemetrySummary,
      invalidClinicRejections,
    });

    const durationMs = Math.round(performance.now() - startedAt);
    const personaBreakdown = buildPersonaBreakdown(cohort);
    const ux = analyzeUxAndFriction({
      cohort,
      personaBreakdown,
      verification,
      telemetry: telemetrySummary,
      days: opts.days,
    });
    const report = {
      meta: {
        finishedAt: new Date().toISOString(),
        profile: opts.profile,
        users: opts.users,
        days: opts.days,
        seed: opts.seed,
        chaos: opts.chaos,
        targetUrl,
        durationMs,
      },
      telemetry: telemetrySummary,
      personaBreakdown,
      ux,
      verification,
    };

    printConsoleSummary(report);
    const { mdPath, jsonPath } = writeReports(report, REPORTS_DIR);
    console.log(`Raportit tallennettu:\n  - ${mdPath}\n  - ${jsonPath}`);

    if (opts.keepAlive && mockProc) {
      console.log(
        `\n[--keep-alive] Mock Supabase pysyy käynnissä osoitteessa ${targetUrl}.\n` +
          `Avaa web-dashboard tai mobile-app tarkastellaksesi simuloitua dataa. Lopeta Ctrl+C:llä.`
      );
      await new Promise(() => {});
    }

    cleanup();
    process.exit(verification.passed ? 0 : 1);
  } catch (err) {
    cleanup();
    console.error('Simulaatio epäonnistui:', err);
    process.exit(1);
  }
}

main();
