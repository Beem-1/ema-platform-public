'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Printer, ShieldCheck } from 'lucide-react';
import { useLocale } from '@/i18n/LocaleContext';
import styles from './security.module.css';

export default function SecurityPage() {
  const { t } = useLocale();

  return (
    <section className={styles.section}>
      <div className="container">
        <div className={styles.header}>
          <span className="eyebrow">
            <ShieldCheck size={13} />
            {t.securityPage.eyebrow}
          </span>
          <h1 className={styles.title}>{t.securityPage.title}</h1>
          <p className={styles.subtitle}>{t.securityPage.subtitle}</p>

          <div className={`${styles.actions} no-print`}>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn btn-primary"
            >
              <Printer size={16} />
              {t.securityPage.printBtn}
            </button>
            <Link href="/order" className="btn">
              {t.securityPage.orderBtn}
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>

        <div className={styles.pillarGrid}>
          {t.securityPage.pillars.map((pillar, idx) => (
            <div key={idx} className={`bento-card ${styles.pillarCard}`}>
              <span className="code-chip">{pillar.badge}</span>
              <h2 className={styles.pillarTitle}>{pillar.title}</h2>
              <p className={styles.pillarBody}>{pillar.body}</p>
            </div>
          ))}
        </div>

        <div className={`bento-card ${styles.archCard}`}>
          <h2 className={styles.archTitle}>{t.securityPage.archTitle}</h2>
          <div className={styles.archTable}>
            {t.securityPage.archRows.map((row, idx) => (
              <div key={idx} className={styles.archRow}>
                <div className={styles.archLabel}>{row.label}</div>
                <div className={styles.archValue}>{row.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
