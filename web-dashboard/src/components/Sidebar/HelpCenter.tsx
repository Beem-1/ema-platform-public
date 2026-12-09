'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Info,
  Rocket,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { PopoverClose } from '@/components/UI/Popover';
import { usePageHelp } from '@/components/UI/PageHelpContext';
import { helpTopics } from './helpTopics';
import styles from './HelpCenter.module.css';

const PAGE_TOPIC = 'this-page';
const LAUNCH_TOPIC = 'launch';

export default function HelpCenter({ pathname, onClose }: { pathname: string | null; onClose: () => void }) {
  const { guide, launchpad } = usePageHelp();
  const reduceMotion = useReducedMotion();
  const [selected, setSelected] = useState<string | null>(null);
  const lastSelected = useRef<string | null>(null);

  const topic = helpTopics.find((t) => t.id === selected);
  const currentTopicId = helpTopics.find((t) =>
    t.href === '/' ? false : pathname?.startsWith(t.href)
  )?.id;

  const title =
    topic?.title ??
    (selected === PAGE_TOPIC ? 'About this page' : selected === LAUNCH_TOPIC ? 'Launch checklist' : 'Help');

  const open = (id: string) => {
    lastSelected.current = id;
    setSelected(id);
  };

  // Detail pages come in from the right and leave the same way.
  const slide = (from: number) =>
    reduceMotion
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
      : { initial: { opacity: 0, x: from }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: from } };
  const transition = { type: 'spring' as const, bounce: 0, duration: 0.3 };

  const row = (id: string, rowTitle: string, summary: string, Icon: typeof Info, badge?: string) => (
    <li key={id}>
      <button
        type="button"
        className={styles.row}
        onClick={() => open(id)}
        ref={(el) => {
          // Coming back, return keyboard focus to the topic that was open.
          if (el && lastSelected.current === id) el.focus({ preventScroll: true });
        }}
      >
        <span className={styles.rowIcon} aria-hidden="true">
          <Icon size={16} />
        </span>
        <span className={styles.rowText}>
          <span className={styles.rowTitle}>
            {rowTitle}
            {badge && <span className={styles.badge}>{badge}</span>}
          </span>
          <span className={styles.rowSummary}>{summary}</span>
        </span>
        <ChevronRight size={15} className={styles.rowChevron} aria-hidden="true" />
      </button>
    </li>
  );

  return (
    <div className={styles.body}>
      <div className={styles.header}>
        {selected ? (
          <button
            type="button"
            className={styles.iconButton}
            onClick={() => setSelected(null)}
            aria-label="Back to all topics"
            autoFocus
          >
            <ChevronLeft size={17} />
          </button>
        ) : (
          <HelpCircle size={17} className={styles.headerIcon} aria-hidden="true" />
        )}
        <h2 className={styles.title}>{title}</h2>
        <PopoverClose className={styles.iconButton} aria-label="Close help">
          <X size={15} />
        </PopoverClose>
      </div>

      <div className={styles.viewport}>
        <AnimatePresence initial={false}>
          {!selected ? (
            <motion.div key="list" className={styles.view} {...slide(-24)} transition={transition}>
              {(guide || launchpad) && (
                <ul className={styles.group}>
                  {guide && row(PAGE_TOPIC, 'About this page', guide.title, Info)}
                  {launchpad &&
                    row(
                      LAUNCH_TOPIC,
                      'Launch checklist',
                      `${launchpad.readyCount} of ${launchpad.totalCount} steps done`,
                      Rocket
                    )}
                </ul>
              )}
              <h3 className={styles.sectionLabel}>Choose a topic</h3>
              <ul className={styles.group}>
                {helpTopics.map((t) =>
                  row(t.id, t.title, t.summary, t.icon, t.id === currentTopicId ? 'This page' : undefined)
                )}
              </ul>
              <p className={styles.footnote}>
                Press{' '}<kbd>⌘K</kbd>{' '}to jump to any page.
              </p>
            </motion.div>
          ) : (
            <motion.div key={selected} className={styles.view} {...slide(24)} transition={transition}>
              {topic && (
                <>
                  <p className={styles.lead}>{topic.summary}.</p>
                  <ol className={styles.steps}>
                    {topic.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  {topic.tip && (
                    <div className={styles.tip}>
                      <Sparkles size={14} aria-hidden="true" />
                      <span>{topic.tip}</span>
                    </div>
                  )}
                  <Link href={topic.href} onClick={onClose} className="btn btn-primary">
                    {topic.linkLabel}
                  </Link>
                </>
              )}

              {selected === PAGE_TOPIC && guide && (
                <>
                  <h3 className={styles.pageHeading}>{guide.title}</h3>
                  <p className={styles.lead}>{guide.summary}</p>
                  {guide.examples?.map((ex) => (
                    <div key={ex.label} className={styles.example}>
                      <strong>{ex.label}</strong>
                      <span>{ex.text}</span>
                    </div>
                  ))}
                  {guide.tip && (
                    <div className={styles.tip}>
                      <Sparkles size={14} aria-hidden="true" />
                      <span>{guide.tip}</span>
                    </div>
                  )}
                </>
              )}

              {selected === LAUNCH_TOPIC && launchpad && (
                <>
                  <ul className={styles.group}>
                    {launchpad.steps.map((item) => (
                      <li key={item.step}>
                        <Link href={item.href} onClick={onClose} className={styles.row}>
                          <span className={styles.rowIcon} aria-hidden="true">
                            {item.done ? <CheckCircle2 size={16} /> : item.step}
                          </span>
                          <span className={styles.rowText}>
                            <span className={styles.rowTitle}>
                              {item.title}
                              {item.done && <span className="sr-only">{' '}(done)</span>}
                            </span>
                            <span className={styles.rowSummary}>{item.desc}</span>
                          </span>
                          <ArrowUpRight size={14} className={styles.rowChevron} aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {launchpad.onTestParticipant && (
                    <button
                      type="button"
                      className="btn"
                      disabled={launchpad.launchingTest}
                      onClick={() => {
                        launchpad.onTestParticipant?.();
                        onClose();
                      }}
                    >
                      <Smartphone size={14} aria-hidden="true" />
                      <span>{launchpad.launchingTest ? 'Opening...' : 'Try as participant'}</span>
                    </button>
                  )}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
