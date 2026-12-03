/**
 * Post-simulation data integrity, clinical safety, branching, and export verifiers.
 */

import { checkSafetyThreshold, checkShowIf } from './personas.mjs';

export async function runVerifications({
  researcherClient,
  cohort,
  surveysById,
  questionsBySurvey,
  telemetrySummary,
  invalidClinicRejections,
}) {
  const simParticipantIds = new Set(cohort.map((u) => u.participantId).filter(Boolean));

  const [allSchedules, allResponses, allSafetyAlerts, allChatMessages, allAuditLogs] =
    await Promise.all([
      researcherClient.select('schedules', { select: '*' }),
      researcherClient.select('responses', { select: '*' }),
      researcherClient.select('safety_alerts', { select: '*' }),
      researcherClient.select('chat_messages', { select: '*' }),
      researcherClient.select('audit_log', { select: '*' }),
    ]);

  const schedules = allSchedules.filter((s) => simParticipantIds.has(s.participant_id));
  const responses = allResponses.filter((r) => simParticipantIds.has(r.participant_id));
  const safetyAlerts = allSafetyAlerts.filter((a) => simParticipantIds.has(a.participant_id));
  const chatMessages = allChatMessages.filter((m) => simParticipantIds.has(m.participant_id));

  const checks = [];

  // 1. No duplicate (schedule_id, question_id) responses
  {
    const seen = new Set();
    let duplicates = 0;
    for (const r of responses) {
      if (!r.schedule_id) continue;
      const key = `${r.schedule_id}::${r.question_id}`;
      if (seen.has(key)) duplicates++;
      else seen.add(key);
    }
    checks.push({
      id: 'no_duplicate_responses',
      title: 'Ei duplikaattivastauksia (upsert-idempotenssi)',
      passed: duplicates === 0,
      detail:
        duplicates === 0
          ? `${responses.length} vastausta tarkistettu, 0 duplikaattia.`
          : `Löytyi ${duplicates} duplikaattivastausta samalle (schedule_id, question_id)-parille.`,
    });
  }

  // 2. Every completed schedule has at least one response
  {
    const responsesBySchedule = new Map();
    for (const r of responses) {
      if (!r.schedule_id) continue;
      if (!responsesBySchedule.has(r.schedule_id)) responsesBySchedule.set(r.schedule_id, []);
      responsesBySchedule.get(r.schedule_id).push(r);
    }
    const completed = schedules.filter((s) => s.status === 'completed');
    const missing = completed.filter((s) => !(responsesBySchedule.get(s.id)?.length > 0));
    checks.push({
      id: 'completed_schedules_have_responses',
      title: 'Valmiiden aikataulujen ja vastausten täsmäys',
      passed: missing.length === 0,
      detail:
        missing.length === 0
          ? `Kaikilla ${completed.length} suoritetulla aikataululla on tallennetut vastaukset.`
          : `${missing.length} aikataulua merkitty completed ilman vastauksia.`,
    });
  }

  // 3. Conditional show_if integrity (no phantom answers)
  {
    const grouped = new Map();
    for (const r of responses) {
      const key = r.schedule_id || `event::${r.participant_id}::${r.survey_id}::${r.created_at}`;
      if (!grouped.has(key)) grouped.set(key, { surveyId: r.survey_id, answers: {} });
      grouped.get(key).answers[r.question_id] = r.answer_value?.value;
    }
    let violations = 0;
    for (const { surveyId, answers } of grouped.values()) {
      const qs = (questionsBySurvey.get(surveyId) || []).sort(
        (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
      );
      for (const q of qs) {
        if (!q.options?.show_if) continue;
        const shouldShow = checkShowIf(q.options.show_if, qs, answers);
        if (!shouldShow && answers[q.id] !== undefined) {
          violations++;
        }
      }
    }
    checks.push({
      id: 'show_if_branching_integrity',
      title: 'Ehdollisten kysymysten (show_if) eheys',
      passed: violations === 0,
      detail:
        violations === 0
          ? `${grouped.size} kyselysuoritusta tarkistettu, 0 haamuvastausta.`
          : `Löytyi ${violations} vastausta ehdollisiin kysymyksiin, joiden ehto ei täyttynyt.`,
    });
  }

  // 4. Safety threshold -> safety_alerts coverage
  {
    const questionsById = new Map();
    for (const qs of questionsBySurvey.values()) {
      for (const q of qs) questionsById.set(q.id, q);
    }
    let thresholdCrossings = 0;
    for (const r of responses) {
      const q = questionsById.get(r.question_id);
      if (q && checkSafetyThreshold(q.options?.safety_threshold, r.answer_value?.value)) {
        thresholdCrossings++;
      }
    }
    const passed = safetyAlerts.length >= thresholdCrossings;
    checks.push({
      id: 'safety_alert_coverage',
      title: 'Kliinisten turvahälytysten (safety_alerts) kattavuus',
      passed,
      detail: `${safetyAlerts.length} turvahälytystä kirjattu (${thresholdCrossings} raja-arvon ylitystä).`,
    });
  }

  // 5. Export codebook compatibility (multiple_choice values match valid choices)
  {
    const questionsById = new Map();
    for (const qs of questionsBySurvey.values()) {
      for (const q of qs) questionsById.set(q.id, q);
    }
    let invalidChoices = 0;
    let checkedChoices = 0;
    for (const r of responses) {
      const q = questionsById.get(r.question_id);
      if (!q || q.question_type !== 'multiple_choice') continue;
      checkedChoices++;
      const allowed = new Set([
        ...(q.options?.choices || []),
        ...(q.translations?.fi?.options?.choices || []),
        ...(q.translations?.en?.options?.choices || []),
      ]);
      const val = r.answer_value?.value;
      const vals = Array.isArray(val) ? val : [val];
      for (const v of vals) {
        if (!allowed.has(v)) invalidChoices++;
      }
    }
    checks.push({
      id: 'export_choice_mapping',
      title: 'CSV/Codebook-vientikelpoisuus (monivalinnat)',
      passed: invalidChoices === 0,
      detail:
        invalidChoices === 0
          ? `Kaikki ${checkedChoices} monivalintavastausta vastaavat määriteltyjä vaihtoehtoja.`
          : `${invalidChoices} monivalintavastausta ei löydy kysymyksen vaihtoehdoista.`,
    });
  }

  // 6. Chat triage & audit log
  {
    const participantMsgs = chatMessages.filter((m) => m.sender_type === 'participant');
    const researcherReplies = chatMessages.filter(
      (m) => m.sender_type === 'researcher' && !m.text?.startsWith('Welcome to ')
    );
    const simAuditEntries = allAuditLogs.filter((a) => String(a.action || '').startsWith('sim.'));
    const passed =
      (participantMsgs.length === 0 || researcherReplies.length > 0) &&
      simAuditEntries.length > 0;
    checks.push({
      id: 'chat_and_audit_flow',
      title: 'Tutkijan chat-vastaukset ja audit-loki',
      passed,
      detail: `Osallistujaviestejä: ${participantMsgs.length}, tutkijan vastauksia: ${researcherReplies.length}, audit-merkintöjä: ${simAuditEntries.length}.`,
    });
  }

  // 7. Invalid clinic code rejection
  {
    const passed = invalidClinicRejections.attempted === invalidClinicRejections.rejected;
    checks.push({
      id: 'invalid_clinic_code_rejected',
      title: 'Virheellisten klinikkakoodien hylkäys',
      passed,
      detail: `${invalidClinicRejections.rejected}/${invalidClinicRejections.attempted} virheellistä liittymisyritystä hylättiin oikein.`,
    });
  }

  // 8. Zero unexpected (non-chaos) HTTP errors
  {
    const passed = telemetrySummary.nonChaosErrors === 0;
    checks.push({
      id: 'no_unexpected_http_errors',
      title: 'Ei odottamattomia API-virheitä',
      passed,
      detail: passed
        ? `0 odottamatonta virhettä (${telemetrySummary.totalRequests} pyyntöä, ${telemetrySummary.chaosFaultsInjected} kaaoshäiriötä, ${telemetrySummary.retries} onnistunutta uudelleenyritystä).`
        : `Löytyi ${telemetrySummary.nonChaosErrors} odottamatonta HTTP-virhettä.`,
    });
  }

  // Aggregate cohort metrics for report
  const completedCount = schedules.filter((s) => s.status === 'completed').length;
  const expiredCount = schedules.filter((s) => s.status === 'expired').length;
  const pendingCount = schedules.filter((s) => s.status === 'pending').length;
  const complianceRate =
    schedules.length > 0 ? Number(((completedCount / schedules.length) * 100).toFixed(1)) : 0;

  return {
    passed: checks.every((c) => c.passed),
    checks,
    totals: {
      participants: cohort.length,
      withdrawn: cohort.filter((u) => u.withdrawn).length,
      schedules: schedules.length,
      completedSchedules: completedCount,
      expiredSchedules: expiredCount,
      pendingSchedules: pendingCount,
      complianceRatePct: complianceRate,
      responses: responses.length,
      eventLogs: cohort.reduce((s, u) => s + u.stats.eventLogsSubmitted, 0),
      safetyAlerts: safetyAlerts.length,
      chatMessages: chatMessages.length,
      surveysActive: surveysById.size,
    },
  };
}
