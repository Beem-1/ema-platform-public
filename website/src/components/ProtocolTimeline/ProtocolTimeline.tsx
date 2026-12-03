'use client';

import React from 'react';
import { CalendarClock } from 'lucide-react';
import { useLocale } from '@/i18n/LocaleContext';
import styles from './ProtocolTimeline.module.css';

export default function ProtocolTimeline() {
  const { t } = useLocale();

  return (
    <section className={styles.section}>
      <div className="container">
        <div className={styles.header}>
          <span className="eyebrow">
            <CalendarClock size={13} />
            {t.timeline.eyebrow}
          </span>
          <h2 className={styles.title}>{t.timeline.title}</h2>
          <p className={styles.subtitle}>{t.timeline.subtitle}</p>
        </div>

        <div className={styles.grid}>
          {t.timeline.nodes.map((node, idx) => {
            const isAnchor = 'anchor' in node && node.anchor;
            return (
              <div
                key={idx}
                className={`bento-card ${styles.nodeCard} ${
                  isAnchor ? styles.anchorCard : ''
                }`}
              >
                <div className={styles.topRow}>
                  <span
                    className={`${styles.dayChip} ${
                      isAnchor ? styles.anchorDayChip : ''
                    }`}
                  >
                    {node.day}
                  </span>
                  <span className={styles.tag}>{node.tag}</span>
                </div>
                <h3 className={styles.nodeTitle}>{node.title}</h3>
                <p className={styles.nodeDetail}>{node.detail}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
