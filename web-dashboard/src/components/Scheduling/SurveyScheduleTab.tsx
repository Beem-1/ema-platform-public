'use client';

import { useState } from 'react';
import { ApplySchedule } from './ApplySchedule';
import { PromptComposer } from './PromptComposer';
import { PromptQueue } from './PromptQueue';
import { ScheduleRules } from './ScheduleRules';
import { rulesForMode, type ScheduleRule } from '@/utils/scheduling';
import type { ParticipantRow, StudySummary, SurveyRow } from '@/types/ema';
import styles from './rules.module.css';

interface SurveyScheduleTabProps {
  survey: SurveyRow;
  study: StudySummary;
  /** Every automatic schedule of the study. */
  rules: ScheduleRule[];
  onRulesChange: (rules: ScheduleRule[]) => void;
  surveys: SurveyRow[];
  participants: ParticipantRow[];
  /** Arrive with the single-send form already open. */
  startSending?: boolean;
  /** A single send was queued or sent. */
  onSent?: () => void;
}

/** Everything about when this survey reaches people: automatic schedules, single sends and the queue. */
export function SurveyScheduleTab({ survey, study, rules, onRulesChange, surveys, participants, onSent, startSending = false }: SurveyScheduleTabProps) {
  const [sendOpen, setSendOpen] = useState(startSending);
  const [changed, setChanged] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const mode = study.schedule_mode || 'enrollment';
  const own = rules.filter((r) => r.survey_id === survey.id);
  const reload = () => setRefreshKey((k) => k + 1);

  if (!survey.is_active) {
    return (
      <div className={styles.stack}>
        <p className={styles.note}>This survey is archived, so it cannot be scheduled. Its earlier sends are listed below.</p>
        <PromptQueue studyId={study.id} surveys={surveys} surveyId={survey.id} />
      </div>
    );
  }

  return (
    <div className={styles.stack}>
      <ScheduleRules
        studyId={study.id}
        surveyId={survey.id}
        scheduleMode={mode}
        anchorLabel={study.anchor_label || ''}
        rules={own}
        onChange={(next) => {
          setChanged(true);
          onRulesChange([...rules.filter((r) => r.survey_id !== survey.id), ...next]);
        }}
        sendOpen={sendOpen}
        onSendOpenChange={setSendOpen}
      />

      {sendOpen && (
        <PromptComposer
          surveys={surveys}
          participants={participants}
          fixedSurveyId={survey.id}
          onClose={() => setSendOpen(false)}
          onCreated={() => {
            setSendOpen(false);
            reload();
            onSent?.();
          }}
        />
      )}

      {mode === 'enrollment' && (changed || rulesForMode(rules, mode).length > 0) && (
        <ApplySchedule
          studyId={study.id}
          participants={participants}
          changed={changed}
          onApplied={() => {
            setChanged(false);
            reload();
          }}
        />
      )}

      <PromptQueue studyId={study.id} surveys={surveys} surveyId={survey.id} refreshKey={refreshKey} />
    </div>
  );
}
