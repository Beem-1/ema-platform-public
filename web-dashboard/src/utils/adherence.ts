import type { ParticipantRow, ResponseRow, ScheduleRow } from '@/types/ema';

export interface AdherenceInfo {
  completed: number;
  due: number;
  missed: number;
  rate: number | null;
  lastResponseAt: string | null;
  inactive48h: boolean;
  atRisk: boolean;
}

/** Per-participant adherence, last activity and dropout flags, as of `now`. */
export function computeAdherence(
  participants: ParticipantRow[],
  schedules: Pick<ScheduleRow, 'participant_id' | 'status' | 'trigger_time' | 'expires_at'>[],
  responses: Pick<ResponseRow, 'participant_id' | 'created_at'>[],
  now: number
): Map<string, AdherenceInfo> {
  const schedByP = new Map<string, typeof schedules>();
  for (const s of schedules) {
    const arr = schedByP.get(s.participant_id);
    if (arr) arr.push(s);
    else schedByP.set(s.participant_id, [s]);
  }
  const latestRespByP = new Map<string, string>();
  for (const r of responses) {
    const prev = latestRespByP.get(r.participant_id);
    if (!prev || new Date(r.created_at).getTime() > new Date(prev).getTime()) {
      latestRespByP.set(r.participant_id, r.created_at);
    }
  }

  const map = new Map<string, AdherenceInfo>();
  for (const p of participants) {
    let completed = 0;
    let missed = 0;
    let due = 0;
    for (const s of schedByP.get(p.id) || []) {
      if (s.status === 'cancelled') continue;
      const isDue = s.status === 'completed' || s.status === 'missed' || new Date(s.trigger_time).getTime() <= now;
      if (!isDue) continue;
      due++;
      if (s.status === 'completed') completed++;
      else if (s.status === 'missed' || (s.expires_at && new Date(s.expires_at).getTime() < now)) missed++;
    }

    const rate = due > 0 ? Math.round((completed / due) * 100) : null;
    const lastResponseAt = latestRespByP.get(p.id) || null;
    const hoursSinceLast = (now - new Date(lastResponseAt ?? p.created_at).getTime()) / 3600_000;
    const inactive48h = !p.is_test && p.status !== 'completed' && p.status !== 'archived' && hoursSinceLast >= 48;
    // Withdrawn, finished or archived participants must never get reminders.
    const ongoing = p.status !== 'withdrawn' && p.status !== 'completed' && p.status !== 'archived';
    const atRisk = !p.is_test && ongoing && (missed >= 2 || inactive48h || (due >= 2 && rate !== null && rate < 50));
    map.set(p.id, { completed, due, missed, rate, lastResponseAt, inactive48h, atRisk });
  }
  return map;
}
