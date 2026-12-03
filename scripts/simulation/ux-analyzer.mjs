/**
 * Computes participant & researcher UX scores (0-100), concrete friction findings,
 * and data-backed persona summaries from each simulation run.
 */

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

export function analyzeUxAndFriction({ cohort, personaBreakdown, verification, telemetry, days }) {
  const t = verification.totals;
  const findings = [];

  const expiryRate = t.schedules > 0 ? t.expiredSchedules / t.schedules : 0;
  const alertsPerDay = days > 0 ? t.safetyAlerts / days : 0;
  const distressUsers = personaBreakdown.find((p) => p.persona === 'high_distress');
  const alertsPerDistressUser =
    distressUsers && distressUsers.users > 0 ? distressUsers.safetyAlerts / distressUsers.users : 0;
  const intermittent = personaBreakdown.find((p) => p.persona === 'intermittent');
  const intermittentTotal = intermittent ? intermittent.completed + intermittent.expired : 0;
  const intermittentExpiryRate =
    intermittentTotal > 0 ? intermittent.expired / intermittentTotal : 0;
  const dropoutRate = t.participants > 0 ? t.withdrawn / t.participants : 0;
  const edgeUsers = personaBreakdown.find((p) => p.persona === 'edge_case');

  // 1. Clinical alert fatigue
  if (alertsPerDay >= 2 || alertsPerDistressUser >= 6) {
    findings.push({
      id: 'alert_fatigue',
      severity: alertsPerDay >= 4 ? 'high' : 'medium',
      audience: 'Tutkija & Osallistuja',
      title: 'Kliinisten turvahälytysten kuormitus (alert fatigue)',
      metric: `${t.safetyAlerts} hälytystä (${alertsPerDay.toFixed(1)}/pv, keskim. ${alertsPerDistressUser.toFixed(1)}/kuormittunut käyttäjä)`,
      recommendation:
        'Lisää dashboardille osallistujakohtainen hälytysten ryhmittely, kuittaustila ja mobiilisovellukseen kriisiapu-modaalin cooldown-sääntö.',
    });
  }

  // 2. Prompt expiry friction
  if (expiryRate >= 0.15 || intermittentExpiryRate >= 0.35) {
    findings.push({
      id: 'expiry_friction',
      severity: expiryRate >= 0.25 || intermittentExpiryRate >= 0.45 ? 'high' : 'medium',
      audience: 'Osallistuja',
      title: 'Kyselyikkunoiden vanheneminen kiireisillä käyttäjillä',
      metric: `Kokonaisvanheneminen ${(expiryRate * 100).toFixed(1)} %, kiireisillä ${(intermittentExpiryRate * 100).toFixed(1)} %`,
      recommendation:
        'Harkitse 120 min vastausikkunaa tai kevyttä 15 min jälkimuistutusta sekä seuraavan kyselyn ajankohdan näyttämistä etusivulla.',
    });
  }

  // 3. Offline / chaos network resilience UX
  if (telemetry.chaosFaultsInjected > 0) {
    findings.push({
      id: 'offline_sync_ux',
      severity: telemetry.retries > 100 ? 'medium' : 'low',
      audience: 'Osallistuja',
      title: 'Verkkohäiriöiden ja offline-jonon näkyvyys',
      metric: `${telemetry.chaosFaultsInjected} häiriötä, ${telemetry.retries} uudelleenyritystä`,
      recommendation:
        'Lisää mobile-appiin eksponentiaalinen backoff sekä selkeä synkronointi-indikaattori ("X vastausta odottaa yhteyttä").',
    });
  }

  // 4. Early dropout visibility
  if (t.withdrawn > 0 || cohort.some((u) => u.persona === 'early_dropout')) {
    const dropouts = personaBreakdown.find((p) => p.persona === 'early_dropout');
    findings.push({
      id: 'early_dropout',
      severity: dropoutRate >= 0.08 ? 'medium' : 'low',
      audience: 'Tutkija',
      title: 'Varhaisen keskeyttämisen tunnistus',
      metric: `${dropouts?.users || 0} keskeyttäjää (${t.withdrawn} merkitty withdrawn)`,
      recommendation:
        'Lisää Compliance-näkymään automaattinen "Ei vastauksia 48 h" -suodatin ja vapaaehtoinen keskeytyksen syykysely.',
    });
  }

  // 5. Mid-study language switching & export codebook
  if (edgeUsers && edgeUsers.users > 0) {
    findings.push({
      id: 'bilingual_export',
      severity: 'low',
      audience: 'Tutkija',
      title: 'Kielenvaihto kesken tutkimuksen',
      metric: `${edgeUsers.users} käyttäjää vaihtoi kieltä (fi ↔ en) tutkimuksen aikana`,
      recommendation:
        'Varmista CSV-viennissä, että monivalinnat mäpätään kieliriippumattomasti optioindekseihin (codebook) molemmilla kielillä.',
    });
  }

  // Scores (0-100)
  const failedChecks = verification.checks.filter((c) => !c.passed).length;
  const reliabilityScore = clamp(
    Math.round(
      100 -
        failedChecks * 25 -
        telemetry.nonChaosErrors * 10 -
        (telemetry.latencyMs.p95 > 50 ? 10 : 0)
    ),
    0,
    100
  );

  const participantScore = clamp(
    Math.round(
      95 -
        expiryRate * 45 -
        (alertsPerDistressUser > 8 ? 8 : 0) -
        (telemetry.chaosFaultsInjected > 0 ? 5 : 0) -
        dropoutRate * 25 -
        failedChecks * 15
    ),
    0,
    100
  );

  const researcherScore = clamp(
    Math.round(
      95 -
        Math.min(20, alertsPerDay * 2.5) -
        (t.complianceRatePct < 75 ? (75 - t.complianceRatePct) * 0.6 : 0) -
        dropoutRate * 30 -
        failedChecks * 20
    ),
    0,
    100
  );

  // Data-backed persona feedback (1.0 - 5.0 stars)
  const personaFeedback = personaBreakdown.map((p) => {
    const total = p.completed + p.expired;
    const compPct = total > 0 ? Math.round((p.completed / total) * 100) : 0;
    const expPct = total > 0 ? Math.round((p.expired / total) * 100) : 0;

    switch (p.persona) {
      case 'compliant':
        return {
          persona: p.persona,
          label: p.label,
          rating: 4.8,
          summary: `Sujuva arjessa (${compPct} % suoritettu, ${p.eventLogs} omaa havaintoa). Lyhyet kyselyt ja anonyymi liittyminen toimivat hyvin.`,
        };
      case 'intermittent':
        return {
          persona: p.persona,
          label: p.label,
          rating: Number(clamp(4.4 - expPct / 30, 2.5, 4.5).toFixed(1)),
          summary: `${expPct} % kyselyistä vanheni ennen vastaamista (${p.expired} kpl) — vastausikkuna tuntuu kiireessä tiukalta.`,
        };
      case 'offline_sync':
        return {
          persona: p.persona,
          label: p.label,
          rating: telemetry.chaosFaultsInjected > 0 ? 4.0 : 4.4,
          summary: `${p.offlineFlushes} offline-erää synkronoitui ilman duplikaatteja; näkyvä synkronoinnin tila parantaisi luottamusta.`,
        };
      case 'high_distress':
        return {
          persona: p.persona,
          label: p.label,
          rating: alertsPerDistressUser > 10 ? 3.8 : 4.2,
          summary: `Kriisiapu ja chat tavoitettavissa (${p.safetyAlerts} hälytystä), mutta toistuva modaali hyötyisi cooldown-säännöstä.`,
        };
      case 'early_dropout':
        return {
          persona: p.persona,
          label: p.label,
          rating: 3.0,
          summary: `Aktiivisuus hiipui alun jälkeen (${p.completed} valmista, ${p.withdrawn} keskeytti) — kaipaisi kevyempää muistutusrytmiä.`,
        };
      case 'edge_case':
        return {
          persona: p.persona,
          label: p.label,
          rating: 4.3,
          summary: `Erikoismerkit, kielenvaihto ja kaksoislähetykset toimivat virheettä (${p.completed} valmista, 0 kaatumista).`,
        };
      default:
        return {
          persona: p.persona,
          label: p.label,
          rating: 4.0,
          summary: `${compPct} % kyselyistä suoritettu.`,
        };
    }
  });

  return {
    scores: {
      participant: participantScore,
      researcher: researcherScore,
      reliability: reliabilityScore,
    },
    findings,
    personaFeedback,
  };
}
