'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { supabase } from '@/utils/supabase';
import { logAudit } from '@/utils/audit';
import { isSchedulable } from '@/utils/scheduling';
import { useFeedback } from '@/components/UI/FeedbackProvider';
import type { ParticipantRow } from '@/types/ema';
import styles from './NextStep.module.css';

interface ApplyScheduleProps {
  studyId: string;
  participants: ParticipantRow[];
  /** Schedules were changed during this visit. */
  changed: boolean;
  onApplied: () => void;
}

/**
 * Automatic schedules reach only people who join afterwards. This rebuilds the schedule of those
 * already in the study, with the same database function that runs when someone joins.
 * Enrollment studies only: for other modes the function would clear the queue and add nothing.
 */
export function ApplySchedule({ studyId, participants, changed, onApplied }: ApplyScheduleProps) {
  const { toast, confirm } = useFeedback();
  const [progress, setProgress] = useState<string | null>(null);
  const joined = participants.filter(isSchedulable);
  if (joined.length === 0) return null;
  const people = (joined.length === 1 ? `${joined.length} participant` : `${joined.length} participants`);

  const apply = async () => {
    const ok = await confirm({
      title: `Rebuild the schedule for ${people}?`,
      description:
        'This applies the whole study schedule, not only this survey. All their waiting sends are removed, including ones you sent by hand. Day counting starts again from today, so one-time surveys such as a baseline can be sent again. Answers are kept.',
      confirmLabel: 'Rebuild schedule',
      danger: true,
    });
    if (!ok) return;

    let failed = 0;
    for (const [index, participant] of joined.entries()) {
      setProgress(`${index + 1} / ${joined.length}`);
      const { error } = await supabase.rpc('schedule_from_enrollment', { p_participant_id: participant.id });
      if (error) failed += 1;
    }
    setProgress(null);
    const done = joined.length - failed;
    void logAudit(studyId, 'Schedule applied to joined participants', `${done} updated, ${failed} failed`);
    toast(
      failed ? `Updated ${done}, failed for ${failed}. Try again for the rest.` : `Schedule updated for ${people}.`,
      failed ? 'error' : 'success'
    );
    onApplied();
  };

  return (
    <aside className={styles.bar} aria-label="Participants who already joined">
      <div className={styles.text}>
        <strong>
          {changed
            ? (joined.length === 1 ? `${joined.length} participant joined earlier and still has the old schedule` : `${joined.length} participants joined earlier and still have the old schedule`)
            : 'Changed the schedule after people joined?'}
        </strong>
        <span>New participants get changes automatically. Those already in the study need them applied.</span>
      </div>
      <button type="button" className={`btn ${changed ? 'btn-primary' : ''}`} onClick={apply} disabled={progress !== null}>
        <RefreshCw size={15} aria-hidden="true" />
        <span>{progress ? `Applying ${progress}` : 'Apply study schedule to joined participants'}</span>
      </button>
    </aside>
  );
}
