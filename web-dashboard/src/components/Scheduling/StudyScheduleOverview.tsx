'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { describeRule, rulesForMode, type ScheduleRule } from '@/utils/scheduling';
import type { ScheduleMode, SurveyRow } from '@/types/ema';
import styles from './rules.module.css';

interface StudyScheduleOverviewProps {
  surveys: SurveyRow[];
  rules: ScheduleRule[];
  scheduleMode: ScheduleMode;
  anchorLabel: string;
}

/** Which survey goes out when, across the study. Editing happens on each survey. */
export function StudyScheduleOverview({ surveys, rules, scheduleMode, anchorLabel }: StudyScheduleOverviewProps) {
  if (surveys.length === 0) {
    return <div className={styles.emptyState}>No surveys yet. Schedules are set up inside each survey.</div>;
  }
  const eventName = anchorLabel.trim() || 'Event';
  return (
    <ul className={styles.rulesList}>
      {surveys.map((survey) => {
        const own = rulesForMode(rules, scheduleMode).filter((r) => r.survey_id === survey.id);
        return (
          <li key={survey.id} className={`${styles.ruleCard} ${styles.overviewRow}`}>
            <div className={styles.overviewText}>
              <h3 className={styles.ruleSurvey}>{survey.title}</h3>
              {own.length === 0 ? (
                <p className={styles.note}>{scheduleMode === 'manual' ? 'Sent by hand' : 'No schedule yet'}</p>
              ) : (
                own.map((rule) => {
                  const raw = describeRule(rule, eventName);
                  const text = { when: raw.when, repeat: raw.repeat, time: raw.time };
                  return (
                    <p key={rule.id} className={styles.note}>
                      {text.when}: {text.repeat}, {text.time.charAt(0).toLowerCase() + text.time.slice(1)}
                    </p>
                  );
                })
              )}
            </div>
            <Link href={`/surveys/${survey.id}?tab=schedule`} className="btn" aria-label={`Open schedule of ${survey.title}`}>
              <span>{scheduleMode === 'manual' ? 'Send' : own.length === 0 ? 'Set schedule' : 'Edit schedule'}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
