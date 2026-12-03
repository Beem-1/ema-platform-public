/**
 * Deterministic PRNG, user personas, and EMA survey logic for user simulation.
 * Mirrors conditional branching (show_if), piping ({{qN}}), and safety_threshold
 * behavior from mobile-app/app/(app)/survey/[id].tsx.
 */

export function createRng(seed = 42) {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

export function randInt(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export const PERSONA_DEFINITIONS = [
  {
    type: 'compliant',
    label: 'Tunnollinen vastaaja',
    weight: 0.30,
    responseRate: 0.93,
    eventRate: 0.35,
    chatRate: 0.2,
    offlineBatch: false,
    distressBias: false,
    dropoutDay: null,
    edgeCase: false,
  },
  {
    type: 'intermittent',
    label: 'Kiireinen / unohtelias',
    weight: 0.25,
    responseRate: 0.52,
    eventRate: 0.08,
    chatRate: 0.1,
    offlineBatch: false,
    distressBias: false,
    dropoutDay: null,
    edgeCase: false,
  },
  {
    type: 'offline_sync',
    label: 'Offline-matkustaja',
    weight: 0.15,
    responseRate: 0.80,
    eventRate: 0.15,
    chatRate: 0.15,
    offlineBatch: true,
    distressBias: false,
    dropoutDay: null,
    edgeCase: false,
  },
  {
    type: 'high_distress',
    label: 'Korkean kuormituksen käyttäjä',
    weight: 0.10,
    responseRate: 0.85,
    eventRate: 0.25,
    chatRate: 0.90,
    offlineBatch: false,
    distressBias: true,
    dropoutDay: null,
    edgeCase: false,
  },
  {
    type: 'early_dropout',
    label: 'Keskeyttäjä',
    weight: 0.10,
    responseRate: 0.80,
    eventRate: 0.05,
    chatRate: 0.3,
    offlineBatch: false,
    distressBias: false,
    dropoutDay: 2,
    edgeCase: false,
  },
  {
    type: 'edge_case',
    label: 'Reunatapauskäyttäjä',
    weight: 0.10,
    responseRate: 0.78,
    eventRate: 0.30,
    chatRate: 0.4,
    offlineBatch: false,
    distressBias: false,
    dropoutDay: null,
    edgeCase: true,
  },
];

/**
 * Generates a balanced cohort of virtual participants matching persona weights.
 */
export function buildCohort(count, rng) {
  const cohort = [];
  // Guarantee at least 1 of each persona when count >= 6
  const guaranteed = count >= PERSONA_DEFINITIONS.length ? PERSONA_DEFINITIONS : [];
  for (let i = 0; i < guaranteed.length; i++) {
    cohort.push(makeVirtualUser(i + 1, guaranteed[i], rng));
  }
  while (cohort.length < count) {
    const r = rng();
    let acc = 0;
    let chosen = PERSONA_DEFINITIONS[0];
    for (const p of PERSONA_DEFINITIONS) {
      acc += p.weight;
      if (r <= acc) {
        chosen = p;
        break;
      }
    }
    cohort.push(makeVirtualUser(cohort.length + 1, chosen, rng));
  }
  return cohort;
}

function makeVirtualUser(index, persona, rng) {
  const language = rng() < 0.55 ? 'fi' : 'en';
  const timezone = pick(rng, ['Europe/Helsinki', 'Europe/Stockholm', 'UTC']);
  return {
    simIndex: index,
    persona: persona.type,
    personaLabel: persona.label,
    config: persona,
    language,
    timezone,
    participantId: null,
    participantCode: null,
    studyId: null,
    withdrawn: false,
    offlineQueue: [],
    stats: {
      promptsSeen: 0,
      promptsCompleted: 0,
      promptsExpired: 0,
      promptsSkipped: 0,
      eventLogsSubmitted: 0,
      offlineBatchesFlushed: 0,
      duplicateRetries: 0,
      safetyAlertsTriggered: 0,
      chatMessagesSent: 0,
      invalidClinicAttempts: 0,
    },
  };
}

export function evalCondition(rule, allQuestions, answers) {
  const depQ = allQuestions[rule.question_order];
  if (!depQ) return true;
  const actual = answers[depQ.id];
  if (actual === null || actual === undefined || actual === '') return false;

  const actualNum = Number(actual);
  const targetNum = Number(rule.value);

  switch (rule.operator) {
    case 'eq':
      return String(actual).toLowerCase() === String(rule.value).toLowerCase();
    case 'neq':
      return String(actual).toLowerCase() !== String(rule.value).toLowerCase();
    case 'gt':
      return !isNaN(actualNum) && !isNaN(targetNum) && actualNum > targetNum;
    case 'lt':
      return !isNaN(actualNum) && !isNaN(targetNum) && actualNum < targetNum;
    case 'gte':
      return !isNaN(actualNum) && !isNaN(targetNum) && actualNum >= targetNum;
    case 'lte':
      return !isNaN(actualNum) && !isNaN(targetNum) && actualNum <= targetNum;
    default:
      return true;
  }
}

export function checkShowIf(showIf, allQuestions, answers) {
  if (!showIf) return true;
  if (Array.isArray(showIf.all)) {
    return showIf.all.every((r) => evalCondition(r, allQuestions, answers));
  }
  if (Array.isArray(showIf.any)) {
    return showIf.any.some((r) => evalCondition(r, allQuestions, answers));
  }
  return evalCondition(showIf, allQuestions, answers);
}

export function resolvePiping(text, allQuestions, answers) {
  if (!text || !text.includes('{{')) return text;
  return text.replace(/\{\{\s*q(\d+)\s*\}\}/gi, (_match, numStr) => {
    const idx = Number(numStr) - 1;
    const q = allQuestions[idx];
    if (!q) return '';
    const val = answers[q.id];
    if (val === null || val === undefined || val === '') return '—';
    return Array.isArray(val) ? val.join(', ') : String(val);
  });
}

export function checkSafetyThreshold(threshold, value) {
  if (!threshold || value === null || value === undefined || value === '') return false;
  const num = Number(value);
  const target = Number(threshold.value);
  if (isNaN(num) || isNaN(target)) return false;
  const op = threshold.operator || 'gte';
  if (op === 'gt') return num > target;
  if (op === 'lte') return num <= target;
  if (op === 'lt') return num < target;
  if (op === 'eq') return num === target;
  return num >= target;
}

const SAMPLE_TEXTS = {
  fi: {
    normal: [
      'Työpäivä sujui rauhallisesti ja ehdin ulkoilla.',
      'Hieman kiirettä iltapäivällä, mutta yleisfiilis ok.',
      'Hyvä keskittyminen aamupäivällä, kahvitauko auttoi.',
      'Kevyt väsymys, muuten tasainen päivä.',
    ],
    distress: [
      'Todella kova kuormitus töissä ja uni jäi lyhyeksi.',
      'Ahdistaa ja tuntuu etten ehdi palautua ollenkaan.',
      'Ylikuormittunut olo, tarvitsen tukea tilanteen purkamiseen.',
    ],
    edge: [
      'Pitkä erikoismerkkitesti: äöåÄÖÅ — "lainausmerkit", pilkkuja, puolipiste; ja emojeita 🌿🔥💡 ' +
        'x'.repeat(180),
      'Rivi 1\nRivi 2\tSarkain & <script>alert(1)</script> (CSV- ja XSS-turvallisuustesti)',
    ],
  },
  en: {
    normal: [
      'Steady day overall, managed to take a short walk.',
      'A bit busy after lunch but feeling mostly fine.',
      'Good focus this morning after decent rest.',
      'Mild afternoon fatigue, otherwise calm.',
    ],
    distress: [
      'Feeling overwhelmed with deadlines and poor sleep.',
      'Very high stress right now, struggling to cope.',
      'Exhausted and anxious, would appreciate a check-in.',
    ],
    edge: [
      'Unicode & CSV edge test: "quoted, value"; newline\nemoji 🚀✨🧠 ' + 'a'.repeat(180),
      'Line1\nLine2; <img src=x onerror=alert(1)> — safe plain text check',
    ],
  },
};

export function getLocalizedOptions(question, language) {
  const base = question.options || {};
  const translated = question.translations?.[language]?.options || {};
  return { ...base, ...translated };
}

/**
 * Generates realistic answers for a survey's ordered questions,
 * honoring show_if branching, safety_threshold, and localization.
 */
export function generateSurveyAnswers(user, questions, rng) {
  const ordered = [...questions].sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
  const answers = {};
  const visibleQuestions = [];
  const safetyTriggers = [];

  for (const q of ordered) {
    const isVisible = checkShowIf(q.options?.show_if, ordered, answers);
    if (!isVisible) continue;
    visibleQuestions.push(q);

    const opts = getLocalizedOptions(q, user.language);
    const isOptional = Boolean(q.options?.is_optional);

    // Edge-case users sometimes leave optional fields empty
    if (isOptional && user.config.edgeCase && rng() < 0.5) {
      continue;
    }

    let value;
    switch (q.question_type) {
      case 'slider': {
        const min = Number(opts.min ?? 0);
        const max = Number(opts.max ?? 100);
        if (user.config.distressBias) {
          value = randInt(rng, min, Math.max(min, Math.round(min + (max - min) * 0.35)));
        } else {
          value = randInt(rng, Math.round(min + (max - min) * 0.35), max);
        }
        break;
      }
      case 'likert':
      case 'rating': {
        const scale = Number(opts.scale ?? 5);
        if (user.config.distressBias && q.options?.safety_threshold) {
          // High-distress persona hits threshold ~65% of the time
          value = rng() < 0.65 ? Number(q.options.safety_threshold.value) : Math.max(1, scale - 1);
        } else if (user.config.distressBias) {
          value = randInt(rng, 1, Math.max(1, Math.ceil(scale / 2)));
        } else {
          value = randInt(rng, 1, Math.max(1, scale - 1));
        }
        break;
      }
      case 'number': {
        const min = Number(opts.min ?? 0);
        const max = Number(opts.max ?? 16);
        const low = user.config.distressBias ? Math.max(min, 3) : Math.max(min, 6);
        const high = user.config.distressBias ? Math.min(max, 6) : Math.min(max, 9);
        value = Number((low + rng() * Math.max(0.5, high - low)).toFixed(1));
        break;
      }
      case 'multiple_choice': {
        const choices = Array.isArray(opts.choices) && opts.choices.length > 0 ? opts.choices : ['Option A'];
        if (opts.allowMultiple) {
          const k = randInt(rng, 1, Math.min(2, choices.length));
          value = choices.slice(0, k);
        } else {
          value = pick(rng, choices);
        }
        break;
      }
      case 'open_text':
      default: {
        const pool = SAMPLE_TEXTS[user.language] || SAMPLE_TEXTS.en;
        if (user.config.edgeCase) {
          value = pick(rng, pool.edge);
        } else if (user.config.distressBias) {
          value = pick(rng, pool.distress);
        } else {
          value = pick(rng, pool.normal);
        }
        break;
      }
    }

    answers[q.id] = value;

    if (checkSafetyThreshold(q.options?.safety_threshold, value)) {
      safetyTriggers.push({
        question: q,
        value,
        threshold: q.options.safety_threshold,
      });
    }
  }

  return { ordered, visibleQuestions, answers, safetyTriggers };
}

export const CHAT_SAMPLES = {
  fi: {
    normal: [
      'Hei! Kyselyt toimivat hyvin, kiitos.',
      'Voinko vaihtaa iltakyselyn aikaa hieman myöhemmäksi?',
      'Kiitos muistutuksista, unipäiväkirja on helppo täyttää.',
    ],
    distress: [
      'Hei tutkijatiimi, minulla on ollut todella raskas viikko ja stressi on tapissa.',
      'Sain kriisiapu-ilmoituksen kyselystä, haluaisin jutella lyhyesti.',
    ],
    researcherReply: [
      'Kiitos viestistäsi! Olemme täällä tukena — muistathan myös kriisipuhelimen 09 2525 0111.',
      'Kiitos palautteesta! Kyselyaikataulut pysyvät joustavina, vastaa oman jaksamisesi mukaan.',
    ],
  },
  en: {
    normal: [
      'Hi! The daily check-ins are quick and easy to use.',
      'Quick question: is it okay if I miss one evening prompt while traveling?',
    ],
    distress: [
      'Hi team, I triggered the high stress alert and wanted to let you know I am having a rough day.',
      'Feeling quite overwhelmed today, thank you for the support resources.',
    ],
    researcherReply: [
      'Thank you for reaching out. Please take care of yourself and use the support line anytime.',
      'Thanks for letting us know! Missing an occasional prompt is completely fine.',
    ],
  },
};
