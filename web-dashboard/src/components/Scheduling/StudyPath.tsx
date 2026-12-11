'use client';

import { type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import type { NextStepInfo, PathStep } from '@/utils/nextStep';
import { useStudyPath, type StudyPathOptions } from './useStudyPath';
import styles from './StudyPath.module.css';

interface StudyPathViewProps {
  path: { steps: PathStep[]; next: NextStepInfo } | null;
  /** The page being viewed: no button that leads right back to it. */
  currentHref?: string;
  /** Leave out the "Next" line where the page already says it. */
  stepsOnly?: boolean;
  /** Replaces the "Next" line; return null to keep the default one. */
  renderNext?: (next: NextStepInfo) => ReactNode;
  /** Hide the card on phones once every step is done, so the page's own content comes first. */
  hideOnPhoneWhenDone?: boolean;
}

const CURRENT: Record<NextStepInfo['key'], PathStep['key']> = {
  survey: 'survey',
  schedule: 'schedule',
  invite: 'participants',
  send: 'send',
  follow: 'answers',
};

export function StudyPathView({ path, currentHref, stepsOnly, renderNext, hideOnPhoneWhenDone }: StudyPathViewProps) {
  if (!path) return <div className={`${styles.card} ${stepsOnly ? styles.loadingShort : styles.loading}`} aria-hidden="true" />;
  const { steps, next } = path;

  return (
    <nav
      className={`${styles.card} ${hideOnPhoneWhenDone && steps.every((s) => s.done) ? styles.doneOnPhone : ''}`}
      aria-label="Study steps"
    >
      <ol className={styles.steps}>
        {steps.map((step, index) => (
          <li key={step.key}>
            <Link href={step.href} className={styles.step} aria-current={step.key === CURRENT[next.key] ? 'step' : undefined}>
              <span className={`${styles.mark} ${step.done ? styles.done : ''}`} aria-hidden="true">
                {step.done ? <Check size={14} /> : index + 1}
              </span>
              <span className={styles.label}>
                {step.label}
                {step.done && <span className="sr-only">{' '}(done)</span>}
              </span>
            </Link>
          </li>
        ))}
      </ol>
      {!stepsOnly &&
        (renderNext?.(next) || (
          <div className={styles.next}>
            <div className={styles.text}>
              <strong>{`Next: ${next.title}`}</strong>
              <span>{next.detail}</span>
            </div>
            {next.href !== currentHref && (
              <Link href={next.href} className="btn btn-primary">
                <span>{next.cta}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            )}
          </div>
        ))}
    </nav>
  );
}

/** The study's four steps and what to do next, the same on every page of the researcher's path. */
export function StudyPath({ studyId, scheduleMode, surveyId, refreshKey, ...view }: StudyPathOptions & Omit<StudyPathViewProps, 'path'>) {
  const path = useStudyPath({ studyId, scheduleMode, surveyId, refreshKey });
  return <StudyPathView path={path} {...view} />;
}
