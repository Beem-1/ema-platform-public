'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLocale } from '@/i18n/LocaleContext';
import styles from './FaqSection.module.css';

export default function FaqSection() {
  const { t } = useLocale();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className={styles.section}>
      <div className="container">
        <div className={styles.header}>
          <span className="eyebrow">{t.faq.eyebrow}</span>
          <h2 className={styles.title}>{t.faq.title}</h2>
        </div>

        <div className={styles.list}>
          {t.faq.items.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={idx} className={`bento-card ${styles.item}`}>
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className={styles.trigger}
                  aria-expanded={isOpen}
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    size={18}
                    className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ''}`}
                  />
                </button>
                {isOpen && <div className={styles.answer}>{item.a}</div>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
