'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { describePipedText } from '@/utils/readableText';
import { formatDateTime } from '@/utils/format';
import { groupSubmissions } from '@/utils/participation';
import styles from './SubmissionList.module.css';

export interface AnswerRow {
  id: string;
  created_at: string;
  participant_id: string;
  question_id: string;
  schedule_id?: string | null;
  answer_value: unknown;
  paradata?: Record<string, unknown> | null;
  participants?: { access_code?: string } | null;
  questions?: { text?: string } | null;
}

interface SubmissionListProps {
  rows: AnswerRow[];
  /** Question ids in the survey's order. */
  questionOrder: string[];
  emptyText: string;
}

function readAnswer(row: AnswerRow) {
  const wrapped = typeof row.answer_value === 'object' && row.answer_value !== null ? (row.answer_value as { value?: unknown }) : null;
  const value = wrapped ? wrapped.value ?? JSON.stringify(row.answer_value) : row.answer_value;
  return { value: String(value) };
}

/** One line per filled-in survey; open it to read the answers. */
export function SubmissionList({ rows, questionOrder, emptyText }: SubmissionListProps) {
  // Submissions the researcher has opened.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const submissions = groupSubmissions(rows);

  if (submissions.length === 0) return <p className={`bento-card ${styles.empty}`}>{emptyText}</p>;

  return (
    <section className={`bento-card ${styles.card}`} aria-label="Answers">
      <h2 className={styles.title}>
        Answers{' '}<span>{(submissions.length === 1 ? `${submissions.length} submission` : `${submissions.length} submissions`)}</span>
      </h2>
      <ul className={styles.list}>
        {submissions.map((submission) => {
          const answers = [...submission.items]
            .sort((a, b) => questionOrder.indexOf(a.question_id) - questionOrder.indexOf(b.question_id))
            .map((row) => ({ row, ...readAnswer(row) }));
          const open = toggled[submission.key] ?? false;
          const panel = `answers-${submission.items[0].id}`;
          return (
            <li key={submission.key}>
              <button
                type="button"
                className={styles.head}
                aria-expanded={open}
                aria-controls={panel}
                onClick={() => setToggled((t) => ({ ...t, [submission.key]: !open }))}
              >
                <span className="code-chip">{submission.items[0].participants?.access_code || 'Unknown'}</span>
                <span className={styles.time}>{formatDateTime(submission.createdAt)}</span>
                <span className={styles.count}>{(answers.length === 1 ? `${answers.length} answer` : `${answers.length} answers`)}</span>
                <ChevronDown size={16} aria-hidden="true" className={open ? styles.up : undefined} />
              </button>
              {open && (
                <dl id={panel} className={styles.answers}>
                  {answers.map((a) => (
                    <div key={a.row.id} className={styles.answer}>
                      <dt>{describePipedText(a.row.questions?.text || 'Question')}</dt>
                      <dd>
                        <span className="code-chip">{a.value}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
