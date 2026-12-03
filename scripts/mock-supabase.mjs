#!/usr/bin/env node
/**
 * Local in-memory mock Supabase server for EMA Hub (Universal Self-Serve Edition).
 * Listens on http://127.0.0.1:54321.
 */

import http from 'node:http';
import crypto from 'node:crypto';

const PORT = Number(process.env.MOCK_SUPABASE_PORT || 54321);
const HOST = process.env.MOCK_SUPABASE_HOST || '127.0.0.1';
const MOCK_FAULT_RATE = Number(process.env.MOCK_FAULT_RATE || 0);

const uuid = () => crypto.randomUUID();
const nowIso = () => new Date().toISOString();
const hoursAgo = (h) => new Date(Date.now() - h * 3600_000).toISOString();
const hoursFromNow = (h) => new Date(Date.now() + h * 3600_000).toISOString();

// --- Universal Domain-Neutral Seed Data ---

const STUDY_ID = '10000000-0000-0000-0000-000000000001';
const SURVEY_DAILY_ID = '20000000-0000-0000-0000-000000000001';
const SURVEY_SLEEP_ID = '20000000-0000-0000-0000-000000000002';
const SURVEY_EVENT_ID = '20000000-0000-0000-0000-000000000003';
const RESEARCHER_USER_ID = '30000000-0000-0000-0000-000000000001';
const PARTICIPANT_1_ID = '40000000-0000-0000-0000-000000000001';
const PARTICIPANT_2_ID = '40000000-0000-0000-0000-000000000002';

const Q_MOOD_ID = '50000000-0000-0000-0000-000000000001';
const Q_ENERGY_ID = '50000000-0000-0000-0000-000000000002';
const Q_STRESS_ID = '50000000-0000-0000-0000-000000000003';
const Q_STRESS_NOTE_ID = '50000000-0000-0000-0000-000000000004';

const db = {
  studies: [
    {
      id: STUDY_ID,
      name: 'Daily Wellbeing & Sleep Study',
      institution_name: 'University Research Centre',
      plan_tier: 'research_group',
      retention_delete_at: '2028-06-30',
      clinic_code: 'EXAMPLE-2027',
      schedule_mode: 'enrollment',
      anchor_label: null,
      consent_version: 'v1.0',
      theme: {
        preset: 'botanical-sage',
        brandName: 'EMA Hub',
        orgName: 'University Research Centre',
        primaryColor: '#46632E',
        accentColor: '#8BA66B',
      },
      safety_config: {
        mode: 'clinical_alert',
        crisisTitle_en: 'Immediate Support Available',
        crisisBody_en:
          'You reported a high distress level. If you feel overwhelmed or unsafe, please reach out for immediate confidential support.',
        crisisTitle_fi: 'Välitöntä tukea on saatavilla',
        crisisBody_fi:
          'Ilmoitit korkean kuormitustason. Jos tunnet olosi ylikuormittuneeksi tai turvattomaksi, ota rohkeasti yhteyttä kriisiapuun.',
        crisisPhone: '09 2525 0111 (MIELI Kriisipuhelin) / 112',
        cooldownHours: 12,
      },
      created_at: hoursAgo(240),
      participant_texts: {
        en: {
          consent_title: 'Daily Wellbeing & Sleep Study\nInformed Consent',
          consent_body:
            'This is an example informed consent notice for a longitudinal EMA research study. Replace it in the dashboard (Protocols → your study → Consent & GDPR Texts) with your institution\'s ethics-approved text describing the study purpose, duration, voluntary participation, right to withdraw at any time, and investigator contact details.\n\nBy pressing "I accept" below, I confirm that I have read the study information and privacy notice and consent to participate.',
          privacy_button: 'Read the GDPR privacy notice',
          accept_button: 'I accept',
          cancel_button: 'Cancel',
          privacy_title: 'Privacy Notice (GDPR)',
          privacy_body:
            'Replace this notice with your institution\'s data protection statement: controller identity, DPO contact, legal basis, de-identified storage under anonymous participant codes, retention period, and participant rights.',
        },
        fi: {
          consent_title: 'Arjen hyvinvointi- ja uniseurantatutkimus\nTietoon perustuva suostumus',
          consent_body:
            'Tämä on esimerkki pitkittäisen EMA-päiväkirjatutkimuksen suostumustekstistä. Korvaa se hallintapaneelissa tutkimuksesi hyväksytyllä tiedotteella.\n\nPainamalla "Hyväksyn" vahvistan lukeneeni tiedotteen ja tietosuojailmoituksen sekä haluavani osallistua.',
          privacy_button: 'Lue tietosuojailmoitus',
          accept_button: 'Hyväksyn',
          cancel_button: 'Peruuta',
          privacy_title: 'Tietosuojailmoitus',
          privacy_body:
            'Korvaa tämä teksti organisaatiosi tietosuojailmoituksella: rekisterinpitäjä, yhteyshenkilö, käsittelyn oikeusperuste, anonyymi tunnistekoodi, säilytysaika ja tutkittavan oikeudet.',
        },
      },
    },
  ],

  surveys: [
    {
      id: SURVEY_DAILY_ID,
      study_id: STUDY_ID,
      title: 'Daily Momentary Check-in',
      description: 'Quick check-in on your mood, energy, and stress right now.',
      trigger_type: 'scheduled',
      event_label: null,
      is_active: true,
      translations: {
        fi: {
          title: 'Päivän vireys- ja mielialakysely',
          description: 'Nopea kysely tämänhetkisestä mielialasta, vireydestä ja kuormituksesta.',
        },
      },
      created_at: hoursAgo(200),
    },
    {
      id: SURVEY_SLEEP_ID,
      study_id: STUDY_ID,
      title: 'Morning Sleep & Recovery Log',
      description: 'Short morning diary on sleep duration and restfulness.',
      trigger_type: 'scheduled',
      event_label: null,
      is_active: true,
      translations: {
        fi: {
          title: 'Aamuinen uni- ja palautumispäiväkirja',
          description: 'Lyhyt aamukysely unen kestosta ja palautumisesta.',
        },
      },
      created_at: hoursAgo(199),
    },
    {
      id: SURVEY_EVENT_ID,
      study_id: STUDY_ID,
      title: 'Log Momentary Note',
      description: 'Record a notable event, context, or observation whenever it occurs.',
      trigger_type: 'event',
      event_label: 'Log Momentary Note',
      is_active: true,
      translations: {
        fi: {
          title: 'Kirjaa oma havainto',
          description: 'Tallenna merkittävä arjen tilanne tai havainto silloin kun se tapahtuu.',
          event_label: 'Kirjaa oma havainto',
        },
      },
      created_at: hoursAgo(198),
    },
  ],

  questions: [
    {
      id: Q_MOOD_ID,
      survey_id: SURVEY_DAILY_ID,
      question_type: 'slider',
      text: 'How positive is your mood right now?',
      options: { min: 0, max: 100, minLabel: 'Very low', maxLabel: 'Very positive' },
      order_index: 0,
      translations: {
        fi: {
          text: 'Kuinka hyvä mielialasi on juuri nyt?',
          options: { min: 0, max: 100, minLabel: 'Erittäin matala', maxLabel: 'Erittäin hyvä' },
        },
      },
      created_at: hoursAgo(200),
    },
    {
      id: Q_ENERGY_ID,
      survey_id: SURVEY_DAILY_ID,
      question_type: 'slider',
      text: 'How energetic and focused do you feel?',
      options: { min: 0, max: 100, minLabel: 'Exhausted', maxLabel: 'Fully alert' },
      order_index: 1,
      translations: {
        fi: {
          text: 'Kuinka virkeäksi ja keskittyneeksi tunnet olosi?',
          options: { min: 0, max: 100, minLabel: 'Uupunut', maxLabel: 'Täysin virkeä' },
        },
      },
      created_at: hoursAgo(200),
    },
    {
      id: Q_STRESS_ID,
      survey_id: SURVEY_DAILY_ID,
      question_type: 'likert',
      text: 'Right now, I feel stressed or overloaded.',
      options: {
        scale: 5,
        minLabel: 'Strongly disagree',
        maxLabel: 'Strongly agree',
        safety_threshold: { operator: 'gte', value: 5 },
      },
      order_index: 2,
      translations: {
        fi: {
          text: 'Tunnen itseni juuri nyt kuormittuneeksi tai stressaantuneeksi.',
          options: { scale: 5, minLabel: 'Täysin eri mieltä', maxLabel: 'Täysin samaa mieltä' },
        },
      },
      created_at: hoursAgo(200),
    },
    {
      id: Q_STRESS_NOTE_ID,
      survey_id: SURVEY_DAILY_ID,
      question_type: 'open_text',
      text: 'You rated your stress {{q3}}/5. What is contributing most to it right now?',
      options: {
        is_optional: true,
        show_if: { question_order: 2, operator: 'gte', value: 4 },
      },
      order_index: 3,
      translations: {
        fi: {
          text: 'Arvioit stressitasoksesi {{q3}}/5. Mikä kuormittaa sinua tällä hetkellä eniten?',
        },
      },
      created_at: hoursAgo(200),
    },
    {
      id: '50000000-0000-0000-0000-000000000101',
      survey_id: SURVEY_SLEEP_ID,
      question_type: 'number',
      text: 'Approximately how many hours did you sleep last night?',
      options: { min: 0, max: 16, unit: 'h' },
      order_index: 0,
      translations: {
        fi: {
          text: 'Kuinka monta tuntia nukuit suurin piirtein viime yönä?',
          options: { min: 0, max: 16, unit: 'h' },
        },
      },
      created_at: hoursAgo(199),
    },
    {
      id: '50000000-0000-0000-0000-000000000102',
      survey_id: SURVEY_SLEEP_ID,
      question_type: 'rating',
      text: 'How restorative was your sleep overall?',
      options: { scale: 5, minLabel: 'Poor', maxLabel: 'Restorative' },
      order_index: 1,
      translations: {
        fi: {
          text: 'Kuinka palauttavaa unesi oli kokonaisuutena?',
          options: { scale: 5, minLabel: 'Heikko', maxLabel: 'Erittäin palauttava' },
        },
      },
      created_at: hoursAgo(199),
    },
    {
      id: '50000000-0000-0000-0000-000000000103',
      survey_id: SURVEY_SLEEP_ID,
      question_type: 'multiple_choice',
      text: 'Did you wake up during the night?',
      options: { choices: ['No awakenings', 'Once briefly', 'Several times'], allowMultiple: false },
      order_index: 2,
      translations: {
        fi: {
          text: 'Heräilitkö yön aikana?',
          options: { choices: ['En heräillyt', 'Kerran lyhyesti', 'Useita kertoja'], allowMultiple: false },
        },
      },
      created_at: hoursAgo(199),
    },
    {
      id: '50000000-0000-0000-0000-000000000201',
      survey_id: SURVEY_EVENT_ID,
      question_type: 'multiple_choice',
      text: 'Where are you right now?',
      options: {
        choices: ['Home', 'Work / Campus', 'Commuting / Outdoors', 'Social setting'],
        allowMultiple: false,
      },
      order_index: 0,
      translations: {
        fi: {
          text: 'Missä olet tällä hetkellä?',
          options: {
            choices: ['Kotona', 'Töissä / Kampuksella', 'Matkalla / Ulkona', 'Sosiaalisessa tilanteessa'],
            allowMultiple: false,
          },
        },
      },
      created_at: hoursAgo(198),
    },
    {
      id: '50000000-0000-0000-0000-000000000202',
      survey_id: SURVEY_EVENT_ID,
      question_type: 'open_text',
      text: 'Briefly describe what happened or what you noticed:',
      options: { is_optional: false },
      order_index: 1,
      translations: {
        fi: { text: 'Kuvaile lyhyesti tilannetta tai havaintoasi:' },
      },
      created_at: hoursAgo(198),
    },
  ],

  study_protocols: [
    {
      id: uuid(),
      study_id: STUDY_ID,
      survey_id: SURVEY_SLEEP_ID,
      phase: 'enrollment',
      offset_days: 0,
      time_of_day: '07:00',
      window_start: null,
      window_end: null,
      recurrence: 'daily',
      recurrence_end_offset_days: 14,
      prompts_per_day: 1,
      min_gap_minutes: null,
      expiry_minutes: 180,
      created_at: hoursAgo(190),
    },
    {
      id: uuid(),
      study_id: STUDY_ID,
      survey_id: SURVEY_DAILY_ID,
      phase: 'enrollment',
      offset_days: 0,
      time_of_day: null,
      window_start: '09:00',
      window_end: '20:00',
      recurrence: 'daily',
      recurrence_end_offset_days: 14,
      prompts_per_day: 3,
      min_gap_minutes: 120,
      expiry_minutes: 120,
      created_at: hoursAgo(190),
    },
  ],

  participants: [
    {
      id: PARTICIPANT_1_ID,
      study_id: STUDY_ID,
      access_code: 'DEMO-1001',
      status: 'active',
      auth_id: null,
      language: 'en',
      timezone: 'Europe/Helsinki',
      consent_version: 'v1.0',
      consented_at: hoursAgo(96),
      is_test: false,
      estimated_session_date: null,
      actual_session_date: null,
      push_token: null,
      web_push_subscription: null,
      created_at: hoursAgo(96),
    },
    {
      id: PARTICIPANT_2_ID,
      study_id: STUDY_ID,
      access_code: 'DEMO-1002',
      status: 'active',
      auth_id: null,
      language: 'fi',
      timezone: 'Europe/Helsinki',
      consent_version: 'v1.0',
      consented_at: hoursAgo(48),
      is_test: true,
      estimated_session_date: null,
      actual_session_date: null,
      push_token: null,
      web_push_subscription: null,
      created_at: hoursAgo(48),
    },
  ],

  schedules: [
    {
      id: '60000000-0000-0000-0000-000000000001',
      participant_id: PARTICIPANT_1_ID,
      survey_id: SURVEY_DAILY_ID,
      trigger_time: hoursAgo(48),
      status: 'completed',
      expiry_minutes: 90,
      expires_at: hoursAgo(46.5),
      created_at: hoursAgo(72),
    },
    {
      id: '60000000-0000-0000-0000-000000000005',
      participant_id: PARTICIPANT_1_ID,
      survey_id: SURVEY_DAILY_ID,
      trigger_time: hoursAgo(24),
      status: 'completed',
      expiry_minutes: 90,
      expires_at: hoursAgo(22.5),
      created_at: hoursAgo(48),
    },
    {
      id: '60000000-0000-0000-0000-000000000002',
      participant_id: PARTICIPANT_1_ID,
      survey_id: SURVEY_DAILY_ID,
      trigger_time: hoursAgo(0.3),
      status: 'pending',
      expiry_minutes: 90,
      expires_at: hoursFromNow(1.2),
      created_at: hoursAgo(12),
    },
    {
      id: '60000000-0000-0000-0000-000000000003',
      participant_id: PARTICIPANT_1_ID,
      survey_id: SURVEY_SLEEP_ID,
      trigger_time: hoursAgo(0.5),
      status: 'pending',
      expiry_minutes: 180,
      expires_at: hoursFromNow(2.5),
      created_at: hoursAgo(12),
    },
    {
      id: '60000000-0000-0000-0000-000000000004',
      participant_id: PARTICIPANT_2_ID,
      survey_id: SURVEY_DAILY_ID,
      trigger_time: hoursFromNow(3),
      status: 'pending',
      expiry_minutes: 90,
      expires_at: hoursFromNow(4.5),
      created_at: hoursAgo(12),
    },
  ],

  responses: [
    {
      id: uuid(),
      participant_id: PARTICIPANT_1_ID,
      survey_id: SURVEY_DAILY_ID,
      question_id: Q_MOOD_ID,
      schedule_id: '60000000-0000-0000-0000-000000000001',
      answer_value: { value: 64 },
      created_at: hoursAgo(47.8),
    },
    {
      id: uuid(),
      participant_id: PARTICIPANT_1_ID,
      survey_id: SURVEY_DAILY_ID,
      question_id: Q_ENERGY_ID,
      schedule_id: '60000000-0000-0000-0000-000000000001',
      answer_value: { value: 58 },
      created_at: hoursAgo(47.8),
    },
    {
      id: uuid(),
      participant_id: PARTICIPANT_1_ID,
      survey_id: SURVEY_DAILY_ID,
      question_id: Q_STRESS_ID,
      schedule_id: '60000000-0000-0000-0000-000000000001',
      answer_value: { value: 3 },
      created_at: hoursAgo(47.8),
    },
    {
      id: uuid(),
      participant_id: PARTICIPANT_1_ID,
      survey_id: SURVEY_DAILY_ID,
      question_id: Q_MOOD_ID,
      schedule_id: '60000000-0000-0000-0000-000000000005',
      answer_value: { value: 78 },
      created_at: hoursAgo(23.7),
    },
    {
      id: uuid(),
      participant_id: PARTICIPANT_1_ID,
      survey_id: SURVEY_DAILY_ID,
      question_id: Q_ENERGY_ID,
      schedule_id: '60000000-0000-0000-0000-000000000005',
      answer_value: { value: 74 },
      created_at: hoursAgo(23.7),
    },
    {
      id: uuid(),
      participant_id: PARTICIPANT_1_ID,
      survey_id: SURVEY_DAILY_ID,
      question_id: Q_STRESS_ID,
      schedule_id: '60000000-0000-0000-0000-000000000005',
      answer_value: { value: 2 },
      created_at: hoursAgo(23.7),
    },
  ],

  audit_log: [
    {
      id: uuid(),
      study_id: STUDY_ID,
      actor_email: 'researcher@example.com',
      action: 'study.published',
      detail: 'Consent v1.0 & 3x/day ESM protocol activated',
      created_at: hoursAgo(180),
    },
  ],
  safety_alerts: [],
  chat_messages: [
    {
      id: uuid(),
      participant_id: PARTICIPANT_1_ID,
      sender_type: 'researcher',
      text: 'Welcome to the Daily Wellbeing & Sleep Study! Message the research team here anytime.',
      is_read: false,
      created_at: hoursAgo(6),
    },
  ],

  study_researchers: [
    {
      study_id: STUDY_ID,
      user_id: RESEARCHER_USER_ID,
      email: 'researcher@example.com',
      role: 'owner',
      created_at: hoursAgo(240),
    },
  ],
};

const users = new Map([
  [
    RESEARCHER_USER_ID,
    {
      id: RESEARCHER_USER_ID,
      aud: 'authenticated',
      role: 'authenticated',
      email: 'researcher@example.com',
      is_anonymous: false,
      created_at: hoursAgo(240),
      updated_at: hoursAgo(240),
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: {},
    },
  ],
]);

function base64url(obj) {
  return Buffer.from(JSON.stringify(obj))
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function makeSession(user) {
  const now = Math.floor(Date.now() / 1000);
  const expires_in = 86400 * 30;
  const expires_at = now + expires_in;
  const access_token = `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url({
    sub: user.id,
    email: user.email || '',
    role: 'authenticated',
    aud: 'authenticated',
    is_anonymous: Boolean(user.is_anonymous),
    iat: now,
    exp: expires_at,
  })}.demo-signature`;

  return {
    access_token,
    token_type: 'bearer',
    expires_in,
    expires_at,
    refresh_token: `demo-refresh-${user.id}`,
    user,
  };
}

function getUserFromAuthHeader(req) {
  const auth = req.headers.authorization || '';
  const token = auth.replace(/^Bearer\s+/i, '').trim();
  const parts = token.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      if (payload.sub && users.has(payload.sub)) return users.get(payload.sub);
      if (payload.sub) {
        return {
          id: payload.sub,
          aud: 'authenticated',
          role: 'authenticated',
          email: payload.email || '',
          is_anonymous: Boolean(payload.is_anonymous),
          app_metadata: {},
          user_metadata: {},
          created_at: nowIso(),
        };
      }
    } catch {
      // fall through
    }
  }
  return users.get(RESEARCHER_USER_ID);
}

const RELATIONS = {
  schedules: {
    surveys: { fk: 'survey_id', target: 'surveys', pk: 'id' },
    participants: { fk: 'participant_id', target: 'participants', pk: 'id' },
  },
  responses: {
    surveys: { fk: 'survey_id', target: 'surveys', pk: 'id' },
    questions: { fk: 'question_id', target: 'questions', pk: 'id' },
    participants: { fk: 'participant_id', target: 'participants', pk: 'id' },
  },
  study_protocols: {
    surveys: { fk: 'survey_id', target: 'surveys', pk: 'id' },
    studies: { fk: 'study_id', target: 'studies', pk: 'id' },
  },
  participants: {
    studies: { fk: 'study_id', target: 'studies', pk: 'id' },
  },
  surveys: {
    studies: { fk: 'study_id', target: 'studies', pk: 'id' },
  },
  chat_messages: {
    participants: { fk: 'participant_id', target: 'participants', pk: 'id' },
  },
  safety_alerts: {
    participants: { fk: 'participant_id', target: 'participants', pk: 'id' },
    surveys: { fk: 'survey_id', target: 'surveys', pk: 'id' },
    questions: { fk: 'question_id', target: 'questions', pk: 'id' },
  },
};

const REVERSE_RELATIONS = {
  surveys: {
    questions: { target: 'questions', fk: 'survey_id', pk: 'id' },
    responses: { target: 'responses', fk: 'survey_id', pk: 'id' },
    schedules: { target: 'schedules', fk: 'survey_id', pk: 'id' },
  },
  studies: {
    surveys: { target: 'surveys', fk: 'study_id', pk: 'id' },
    participants: { target: 'participants', fk: 'study_id', pk: 'id' },
  },
};

function matchesFilter(val, expr) {
  if (expr.startsWith('eq.')) {
    const target = expr.slice(3);
    if (typeof val === 'boolean') return String(val) === target;
    return String(val ?? '') === target;
  }
  if (expr.startsWith('neq.')) return String(val ?? '') !== expr.slice(4);
  if (expr.startsWith('gt.')) {
    if (val == null) return false;
    const target = expr.slice(3);
    if (typeof val === 'number' && !Number.isNaN(Number(target))) return val > Number(target);
    return String(val) > target;
  }
  if (expr.startsWith('gte.')) {
    if (val == null) return false;
    const target = expr.slice(4);
    if (typeof val === 'number' && !Number.isNaN(Number(target))) return val >= Number(target);
    return String(val) >= target;
  }
  if (expr.startsWith('lt.')) {
    if (val == null) return false;
    const target = expr.slice(3);
    if (typeof val === 'number' && !Number.isNaN(Number(target))) return val < Number(target);
    return String(val) < target;
  }
  if (expr.startsWith('lte.')) {
    if (val == null) return false;
    const target = expr.slice(4);
    if (typeof val === 'number' && !Number.isNaN(Number(target))) return val <= Number(target);
    return String(val) <= target;
  }
  if (expr.startsWith('is.')) {
    const target = expr.slice(3).toLowerCase();
    if (target === 'null') return val === null || val === undefined;
    if (target === 'true') return val === true;
    if (target === 'false') return val === false;
  }
  if (expr.startsWith('in.(') && expr.endsWith(')')) {
    const list = expr
      .slice(4, -1)
      .split(',')
      .map((s) => s.replace(/^"(.*)"$/, '$1').trim())
      .filter(Boolean);
    return list.includes(String(val ?? ''));
  }
  if (expr.startsWith('ilike.')) {
    const pattern = expr.slice(6).replace(/\*/g, '%');
    const regex = new RegExp(
      '^' + pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*') + '$',
      'i'
    );
    return regex.test(String(val ?? ''));
  }
  return true;
}

function applyFilters(rows, searchParams) {
  let result = [...rows];
  for (const [key, value] of searchParams.entries()) {
    if (['select', 'order', 'limit', 'offset', 'on_conflict'].includes(key)) continue;
    result = result.filter((row) => matchesFilter(row[key], value));
  }
  return result;
}

function applyOrder(rows, orderParam) {
  if (!orderParam) return rows;
  const specs = orderParam.split(',').map((part) => {
    const [col, dir] = part.trim().split('.');
    return { col, desc: dir === 'desc' };
  });
  return [...rows].sort((a, b) => {
    for (const { col, desc } of specs) {
      const av = a[col];
      const bv = b[col];
      if (av === bv) continue;
      if (av == null) return desc ? -1 : 1;
      if (bv == null) return desc ? 1 : -1;
      const cmp = av < bv ? -1 : 1;
      return desc ? -cmp : cmp;
    }
    return 0;
  });
}

function projectRow(table, row, selectParam) {
  const out = { ...row };
  if (!selectParam) return out;

  const relRegex = /(?:([a-zA-Z0-9_]+):)?([a-zA-Z0-9_]+)\(([^)]*)\)/g;
  let match;
  const tableRels = RELATIONS[table] || {};
  const reverseRels = REVERSE_RELATIONS[table] || {};
  while ((match = relRegex.exec(selectParam)) !== null) {
    const alias = match[1] || match[2];
    const relName = match[2];
    const inner = match[3].trim();
    const relConfig = tableRels[relName];
    if (relConfig && db[relConfig.target]) {
      const found = db[relConfig.target].find((r) => r[relConfig.pk] === row[relConfig.fk]) || null;
      out[alias] = found ? { ...found } : null;
      continue;
    }
    const revConfig = reverseRels[relName];
    if (revConfig && db[revConfig.target]) {
      const matched = db[revConfig.target].filter((r) => r[revConfig.fk] === row[revConfig.pk]);
      if (inner === 'count') {
        out[alias] = [{ count: matched.length }];
      } else {
        out[alias] = matched.map((r) => ({ ...r }));
      }
    }
  }
  return out;
}

function queueStudySchedulesForParticipant(participantId, phase) {
  const p = db.participants.find((x) => x.id === participantId);
  if (!p) return;
  const rules = db.study_protocols.filter((r) => r.study_id === p.study_id && r.phase === phase);
  for (const r of rules) {
    const expiryMins = r.expiry_minutes || 90;
    const count = Math.max(1, Math.min(8, Number(r.prompts_per_day) || 1));
    const gapHrs = (Number(r.min_gap_minutes) || 90) / 60;
    for (let i = 0; i < count; i++) {
      const triggerIso = i === 0 ? hoursAgo(0.15) : hoursFromNow(i * gapHrs);
      const expiresIso = hoursFromNow((i === 0 ? 0 : i * gapHrs) + expiryMins / 60);
      db.schedules.push({
        id: uuid(),
        participant_id: p.id,
        survey_id: r.survey_id,
        trigger_time: triggerIso,
        status: 'pending',
        recurrence: r.recurrence || 'none',
        expiry_minutes: expiryMins,
        expires_at: expiresIso,
        created_at: nowIso(),
      });
    }
  }
}

function handleRpc(name, body, user) {
  switch (name) {
    case 'study_join_info': {
      const code = String(body.p_code || '').trim().toUpperCase();
      const found = db.studies.filter((s) => s.clinic_code.toUpperCase() === code);
      return found.map((s) => ({
        id: s.id,
        name: s.name,
        institution_name: s.institution_name || null,
        clinic_code: s.clinic_code,
        schedule_mode: s.schedule_mode || 'enrollment',
        anchor_label: s.anchor_label || null,
        consent_version: s.consent_version || 'v1.0',
        theme: s.theme || {},
        safety_config: s.safety_config || { mode: 'anonymous_popup' },
        participant_texts: s.participant_texts || {},
      }));
    }

    case 'link_anonymous_participant': {
      const code = String(body.p_access_code || '').trim().toUpperCase();
      const p = db.participants.find(
        (x) => x.access_code.toUpperCase() === code && x.status === 'active'
      );
      if (!p) return null;
      p.auth_id = body.p_auth_id || user?.id || uuid();
      return { participant_id: p.id, language: p.language || 'en' };
    }

    case 'register_anonymous_participant': {
      const clinicCode = String(body.clinic_code || '').trim().toUpperCase();
      const study = db.studies.find((s) => s.clinic_code.toUpperCase() === clinicCode);
      if (!study) {
        const err = new Error('Invalid clinic code');
        err.statusCode = 400;
        throw err;
      }
      const suffix = Math.floor(1000 + Math.random() * 9000);
      const access_code = `DEMO-${suffix}`;
      const participant = {
        id: uuid(),
        study_id: study.id,
        access_code,
        status: 'active',
        auth_id: body.p_auth_id || user?.id || uuid(),
        language: body.p_language || 'en',
        timezone: body.p_timezone || 'Europe/Helsinki',
        consent_version: study.consent_version || 'v1.0',
        consented_at: nowIso(),
        is_test: true,
        estimated_session_date: null,
        actual_session_date: null,
        push_token: null,
        web_push_subscription: null,
        created_at: nowIso(),
      };
      db.participants.unshift(participant);
      db.chat_messages.push({
        id: uuid(),
        participant_id: participant.id,
        sender_type: 'researcher',
        text: `Welcome to ${study.name}! Feel free to message us anytime.`,
        is_read: false,
        created_at: nowIso(),
      });
      return {
        participant_id: participant.id,
        participant_code: access_code,
        study_id: study.id,
        schedule_mode: study.schedule_mode || 'enrollment',
      };
    }

    case 'schedule_from_enrollment': {
      queueStudySchedulesForParticipant(body.p_participant_id, 'enrollment');
      return { ok: true };
    }

    case 'schedule_pre_intervention': {
      const p = db.participants.find((x) => x.id === body.p_participant_id);
      if (p) {
        p.estimated_session_date = body.p_estimated_date;
        queueStudySchedulesForParticipant(p.id, 'pre_intervention');
      }
      return { ok: true };
    }

    case 'schedule_post_intervention': {
      const p = db.participants.find((x) => x.id === body.p_participant_id);
      if (p) {
        p.actual_session_date = nowIso().slice(0, 10);
        queueStudySchedulesForParticipant(p.id, 'post_intervention');
      }
      return { ok: true };
    }

    case 'set_web_push_subscription':
      return { ok: true };

    case 'create_study': {
      const study = {
        id: uuid(),
        name: body.p_name || 'New Study',
        clinic_code: String(body.p_clinic_code || 'STUDY-2027').trim().toUpperCase(),
        schedule_mode: body.p_schedule_mode || 'enrollment',
        anchor_label: body.p_anchor_label || null,
        participant_texts: {},
        created_at: nowIso(),
      };
      db.studies.unshift(study);
      db.study_researchers.push({
        study_id: study.id,
        user_id: user?.id || RESEARCHER_USER_ID,
        email: user?.email || 'researcher@example.com',
        role: 'owner',
        created_at: nowIso(),
      });
      return [study];
    }

    case 'study_team': {
      const studyId = body.p_study_id;
      return db.study_researchers
        .filter((m) => m.study_id === studyId)
        .map((m) => ({
          user_id: m.user_id,
          email: m.email,
          role: m.role,
          added_at: m.added_at || m.created_at,
        }));
    }

    case 'add_study_member': {
      db.study_researchers.push({
        study_id: body.p_study_id,
        user_id: uuid(),
        email: body.p_email || 'colleague@example.com',
        role: body.p_role || 'researcher',
        created_at: nowIso(),
      });
      return { ok: true };
    }

    case 'log_audit_event': {
      db.audit_log.unshift({
        id: uuid(),
        study_id: body.p_study_id,
        actor_email: user?.email || 'researcher@example.com',
        action: body.p_action || 'event',
        detail: body.p_detail || null,
        created_at: nowIso(),
      });
      return { ok: true };
    }

    default:
      return { ok: true };
  }
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        resolve({});
      }
    });
  });
}

function sendJson(res, status, data, extraHeaders = {}) {
  const payload = data === undefined ? '' : JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, HEAD, OPTIONS',
    'Access-Control-Expose-Headers': 'Content-Range',
    ...extraHeaders,
  });
  res.end(payload);
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, HEAD, OPTIONS',
      'Access-Control-Expose-Headers': 'Content-Range',
    });
    return res.end();
  }

  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  const pathname = url.pathname;

  if (pathname === '/health') {
    return sendJson(res, 200, { ok: true, uptime: process.uptime() });
  }

  const simFault = req.headers['x-sim-fault'];
  if (
    simFault === '503' ||
    (MOCK_FAULT_RATE > 0 &&
      pathname.startsWith('/rest/v1/') &&
      Math.random() < MOCK_FAULT_RATE)
  ) {
    return sendJson(res, 503, {
      code: 'SIM_TRANSIENT_ERROR',
      message: 'Simulated transient network/database failure',
    });
  }

  const body = ['POST', 'PATCH', 'PUT'].includes(req.method) ? await readBody(req) : {};

  if (pathname === '/auth/v1/token') {
    const grantType = url.searchParams.get('grant_type');
    if (grantType === 'password') {
      const email = (body.email || 'researcher@example.com').trim().toLowerCase();
      let user = Array.from(users.values()).find((u) => u.email === email);
      if (!user) {
        user = {
          id: RESEARCHER_USER_ID,
          aud: 'authenticated',
          role: 'authenticated',
          email,
          is_anonymous: false,
          created_at: nowIso(),
          updated_at: nowIso(),
          app_metadata: { provider: 'email', providers: ['email'] },
          user_metadata: {},
        };
        users.set(user.id, user);
      }
      return sendJson(res, 200, makeSession(user));
    }
    if (grantType === 'refresh_token') {
      return sendJson(res, 200, makeSession(users.get(RESEARCHER_USER_ID)));
    }
    const anonUser = {
      id: uuid(),
      aud: 'authenticated',
      role: 'authenticated',
      email: '',
      is_anonymous: true,
      created_at: nowIso(),
      updated_at: nowIso(),
      app_metadata: { provider: 'anonymous', providers: ['anonymous'] },
      user_metadata: {},
    };
    users.set(anonUser.id, anonUser);
    return sendJson(res, 200, makeSession(anonUser));
  }

  if (pathname === '/auth/v1/signup') {
    const isAnonymous = !body.email;
    const id = isAnonymous ? uuid() : RESEARCHER_USER_ID;
    const user = {
      id,
      aud: 'authenticated',
      role: 'authenticated',
      email: isAnonymous ? '' : body.email.trim().toLowerCase(),
      is_anonymous: isAnonymous,
      created_at: nowIso(),
      updated_at: nowIso(),
      app_metadata: isAnonymous
        ? { provider: 'anonymous', providers: ['anonymous'] }
        : { provider: 'email', providers: ['email'] },
      user_metadata: body.data || {},
    };
    users.set(user.id, user);
    return sendJson(res, 200, makeSession(user));
  }

  if (pathname === '/auth/v1/user') {
    return sendJson(res, 200, getUserFromAuthHeader(req));
  }

  if (pathname === '/auth/v1/logout') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*' });
    return res.end();
  }

  if (pathname.startsWith('/functions/v1/')) {
    return sendJson(res, 200, { ok: true, sent: 0, demo: true });
  }

  if (pathname.startsWith('/rest/v1/rpc/')) {
    const rpcName = pathname.slice('/rest/v1/rpc/'.length);
    const user = getUserFromAuthHeader(req);
    const result = handleRpc(rpcName, body, user);
    return sendJson(res, 200, result);
  }

  if (pathname.startsWith('/rest/v1/')) {
    const table = pathname.slice('/rest/v1/'.length);
    if (!db[table]) {
      return sendJson(res, 404, { message: `Table '${table}' not found in mock server` });
    }

    const accept = req.headers.accept || '';
    const wantsSingle = accept.includes('application/vnd.pgrst.object+json');
    const selectParam = url.searchParams.get('select') || '*';

    if (req.method === 'GET' || req.method === 'HEAD') {
      let rows = applyFilters(db[table], url.searchParams);
      rows = applyOrder(rows, url.searchParams.get('order'));
      const total = rows.length;

      const rangeHeader = req.headers.range;
      let rangeStart = 0;
      if (rangeHeader) {
        const [startStr, endStr] = rangeHeader.split('-');
        const start = Number(startStr) || 0;
        const end = endStr ? Number(endStr) : total - 1;
        rangeStart = start;
        rows = rows.slice(start, end + 1);
      } else {
        const offset = Number(url.searchParams.get('offset') || 0);
        const limit = url.searchParams.get('limit')
          ? Number(url.searchParams.get('limit'))
          : undefined;
        rangeStart = offset;
        rows = limit !== undefined ? rows.slice(offset, offset + limit) : rows.slice(offset);
      }

      const contentRange =
        total === 0
          ? '*/0'
          : `${rangeStart}-${Math.max(rangeStart, rangeStart + rows.length - 1)}/${total}`;

      if (req.method === 'HEAD') {
        res.writeHead(200, {
          'Content-Range': contentRange,
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Expose-Headers': 'Content-Range',
        });
        return res.end();
      }

      const projected = rows.map((r) => projectRow(table, r, selectParam));

      if (wantsSingle) {
        if (projected.length === 0) {
          return sendJson(res, 406, { code: 'PGRST116', message: 'The result contains 0 rows' });
        }
        return sendJson(res, 200, projected[0], { 'Content-Range': contentRange });
      }

      return sendJson(res, 200, projected, { 'Content-Range': contentRange });
    }

    if (req.method === 'POST') {
      const items = Array.isArray(body) ? body : [body];
      const prefer = String(req.headers.prefer || '');
      const onConflictParam = url.searchParams.get('on_conflict') || '';
      const conflictCols = onConflictParam
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const isUpsert =
        prefer.includes('resolution=merge-duplicates') ||
        prefer.includes('resolution=ignore-duplicates');
      const ignoreDuplicates = prefer.includes('resolution=ignore-duplicates');

      const inserted = items.map((item) => {
        if (isUpsert && conflictCols.length > 0) {
          const allColsPresent = conflictCols.every(
            (col) => item[col] !== null && item[col] !== undefined
          );
          if (allColsPresent) {
            const existing = db[table].find((row) =>
              conflictCols.every((col) => row[col] === item[col])
            );
            if (existing) {
              if (!ignoreDuplicates) {
                Object.assign(existing, item, { id: existing.id });
              }
              return projectRow(table, existing, selectParam);
            }
          }
        }

        const row = {
          id: item.id || uuid(),
          created_at: item.created_at || nowIso(),
          ...item,
        };
        if (table === 'surveys' && row.is_active === undefined) row.is_active = true;
        if (table === 'schedules') {
          if (row.status === undefined) row.status = 'pending';
          if (row.expiry_minutes && !row.expires_at && row.trigger_time) {
            row.expires_at = new Date(
              new Date(row.trigger_time).getTime() + Number(row.expiry_minutes) * 60_000
            ).toISOString();
          }
        }
        if (table === 'participants' && row.status === undefined) row.status = 'active';
        if (table === 'chat_messages' && row.is_read === undefined) row.is_read = false;
        db[table].push(row);
        return projectRow(table, row, selectParam);
      });
      return sendJson(res, 201, wantsSingle ? inserted[0] : inserted);
    }

    if (req.method === 'PATCH') {
      const matched = applyFilters(db[table], url.searchParams);
      const updated = matched.map((row) => {
        Object.assign(row, body);
        return projectRow(table, row, selectParam);
      });
      return sendJson(res, 200, wantsSingle ? updated[0] || null : updated);
    }

    if (req.method === 'DELETE') {
      const matched = applyFilters(db[table], url.searchParams);
      const matchedSet = new Set(matched);
      db[table] = db[table].filter((r) => !matchedSet.has(r));
      const deleted = matched.map((r) => projectRow(table, r, selectParam));
      return sendJson(res, 200, wantsSingle ? deleted[0] || null : deleted);
    }
  }

  return sendJson(res, 404, {
    message: `Unhandled mock Supabase route: ${req.method} ${pathname}`,
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Mock Supabase server listening on http://${HOST}:${PORT}`);
});
