/**
 * Formats concise console output and writes persistent Markdown + JSON reports
 * to scripts/sim-reports/latest.{md,json}.
 */

import fs from 'node:fs';
import path from 'node:path';

export function buildPersonaBreakdown(cohort) {
  const map = new Map();
  for (const u of cohort) {
    if (!map.has(u.persona)) {
      map.set(u.persona, {
        persona: u.persona,
        label: u.personaLabel,
        users: 0,
        completed: 0,
        expired: 0,
        skipped: 0,
        eventLogs: 0,
        offlineFlushes: 0,
        duplicateRetries: 0,
        safetyAlerts: 0,
        chatSent: 0,
        withdrawn: 0,
      });
    }
    const row = map.get(u.persona);
    row.users++;
    row.completed += u.stats.promptsCompleted;
    row.expired += u.stats.promptsExpired;
    row.skipped += u.stats.promptsSkipped;
    row.eventLogs += u.stats.eventLogsSubmitted;
    row.offlineFlushes += u.stats.offlineBatchesFlushed;
    row.duplicateRetries += u.stats.duplicateRetries;
    row.safetyAlerts += u.stats.safetyAlertsTriggered;
    row.chatSent += u.stats.chatMessagesSent;
    if (u.withdrawn) row.withdrawn++;
  }
  return Array.from(map.values());
}

export function renderMarkdownReport(report) {
  const { meta, telemetry, verification, personaBreakdown, ux } = report;
  const severityIcon = { high: '🔴 Korkea', medium: '🟡 Keskitaso', low: '🔵 Matala' };
  const lines = [
    `# EMA Hub — Käyttäjäsimulaation raportti`,
    '',
    `- **Aika**: ${meta.finishedAt}`,
    `- **Profiili**: \`${meta.profile}\` (${meta.users} käyttäjää, ${meta.days} virtuaalipäivää, seed \`${meta.seed}\`)`,
    `- **Tila**: ${meta.chaos ? 'Chaos-tila (häiriöinjektio päällä)' : 'Normaali'}`,
    `- **Kohde**: \`${meta.targetUrl}\``,
    `- **Kesto**: **${meta.durationMs} ms**`,
    `- **Tulos**: ${verification.passed ? 'PASS (kaikki tarkistukset läpäisty)' : 'FAIL (tarkistuksissa virheitä)'}`,
    '',
    '## Yhteenveto',
    '',
    `| Mittari | Arvo |`,
    `| --- | ---: |`,
    `| Osallistujat (keskeyttäneet) | ${verification.totals.participants} (${verification.totals.withdrawn}) |`,
    `| Aikataulut yhteensä | ${verification.totals.schedules} |`,
    `| Suoritetut / Vanhentuneet / Avoimet | ${verification.totals.completedSchedules} / ${verification.totals.expiredSchedules} / ${verification.totals.pendingSchedules} |`,
    `| Kokonais-compliance | ${verification.totals.complianceRatePct} % |`,
    `| Tallennetut vastaukset | ${verification.totals.responses} |`,
    `| Tapahtumapohjaiset kirjaukset | ${verification.totals.eventLogs} |`,
    `| Kliiniset turvahälytykset | ${verification.totals.safetyAlerts} |`,
    `| Chat-viestit | ${verification.totals.chatMessages} |`,
    `| API-pyynnöt (p50 / p95 / max) | ${telemetry.totalRequests} (${telemetry.latencyMs.p50} / ${telemetry.latencyMs.p95} / ${telemetry.latencyMs.max} ms) |`,
    `| Kaaoshäiriöt / Uudelleenyritykset | ${telemetry.chaosFaultsInjected} / ${telemetry.retries} |`,
    '',
    ...(ux
      ? [
          '## UX- ja kitkaraportti',
          '',
          `| Osa-alue | Arvosana |`,
          `| --- | ---: |`,
          `| Osallistujakokemus | **${ux.scores.participant} / 100** |`,
          `| Tutkijakokemus | **${ux.scores.researcher} / 100** |`,
          `| Tekninen luotettavuus | **${ux.scores.reliability} / 100** |`,
          '',
          '### Havaitut kitkakohdat',
          '',
          ...(ux.findings.length === 0
            ? ['- Ei merkittäviä kitkakohtia havaittu.']
            : ux.findings.map(
                (f) =>
                  `- **${severityIcon[f.severity] || f.severity} — ${f.title}** (*${f.audience}*): ${f.metric}. **Suositus:** ${f.recommendation}`
              )),
          '',
          '### Simuloitu käyttäjäpalaute persoonittain',
          '',
          ...ux.personaFeedback.map(
            (pf) => `- **${pf.label} (${pf.rating}/5 ★)**: ${pf.summary}`
          ),
          '',
        ]
      : []),
    '## Persoonakohtainen käyttäytyminen',
    '',
    '| Persoona | Käyttäjiä | Valmiit | Vanhentuneet | Tapahtumat | Offline-erät | Turvahälytykset | Chat |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...personaBreakdown.map(
      (p) =>
        `| ${p.label} (\`${p.persona}\`) | ${p.users} | ${p.completed} | ${p.expired} | ${p.eventLogs} | ${p.offlineFlushes} | ${p.safetyAlerts} | ${p.chatSent} |`
    ),
    '',
    '## Eheystarkistukset',
    '',
    ...verification.checks.map(
      (c) => `- [${c.passed ? 'x' : ' '}] **${c.title}**: ${c.detail}`
    ),
    '',
  ];
  return lines.join('\n');
}

export function printConsoleSummary(report) {
  const { meta, telemetry, verification, personaBreakdown, ux } = report;
  const statusTag = verification.passed ? 'PASS' : 'FAIL';
  console.log('');
  console.log(`=== EMA Hub Käyttäjäsimulaatio [${statusTag}] ===`);
  console.log(
    `Profiili: ${meta.profile} | Käyttäjät: ${meta.users} | Virtuaalipäivät: ${meta.days} | Seed: ${meta.seed} | Chaos: ${meta.chaos ? 'ON' : 'OFF'}`
  );
  console.log(
    `Kesto: ${meta.durationMs} ms | Pyynnöt: ${telemetry.totalRequests} | p50: ${telemetry.latencyMs.p50} ms | p95: ${telemetry.latencyMs.p95} ms`
  );
  console.log(
    `Compliance: ${verification.totals.complianceRatePct}% (${verification.totals.completedSchedules}/${verification.totals.schedules}) | Vastaukset: ${verification.totals.responses} | Hälytykset: ${verification.totals.safetyAlerts} | Chat: ${verification.totals.chatMessages}`
  );
  if (ux) {
    console.log('');
    console.log(
      `UX-arvosanat: Osallistujat ${ux.scores.participant}/100 | Tutkijat ${ux.scores.researcher}/100 | Luotettavuus ${ux.scores.reliability}/100`
    );
    if (ux.findings.length > 0) {
      console.log('Havaitut kitkakohdat:');
      for (const f of ux.findings) {
        console.log(`  - [${f.severity.toUpperCase()}] ${f.title} (${f.metric})`);
        console.log(`    → ${f.recommendation}`);
      }
    }
    console.log('Käyttäjäpalaute persoonittain:');
    for (const pf of ux.personaFeedback) {
      console.log(`  - ${pf.label} (${pf.rating}/5 ★): ${pf.summary}`);
    }
  }
  console.log('');
  console.log('Persoonat:');
  for (const p of personaBreakdown) {
    console.log(
      `  - ${p.label} (${p.users}): valmiit=${p.completed}, vanhentuneet=${p.expired}, tapahtumat=${p.eventLogs}, offline=${p.offlineFlushes}, hälytykset=${p.safetyAlerts}`
    );
  }
  console.log('');
  console.log('Tarkistukset:');
  for (const c of verification.checks) {
    console.log(`  [${c.passed ? 'OK' : 'FAIL'}] ${c.title} — ${c.detail}`);
  }
  console.log('');
}

export function writeReports(report, reportsDir) {
  fs.mkdirSync(reportsDir, { recursive: true });
  const jsonPath = path.join(reportsDir, 'latest.json');
  const mdPath = path.join(reportsDir, 'latest.md');
  fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  fs.writeFileSync(mdPath, renderMarkdownReport(report), 'utf8');
  return { jsonPath, mdPath };
}
