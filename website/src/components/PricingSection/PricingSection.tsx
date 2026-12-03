'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, ExternalLink, FileCheck2 } from 'lucide-react';
import { PRICING_PLANS } from '@/config/pricing';
import { siteConfig } from '@/config/site';
import { useLocale } from '@/i18n/LocaleContext';
import styles from './PricingSection.module.css';

export default function PricingSection() {
  const { locale, t } = useLocale();
  const [billing, setBilling] = useState<'annual' | 'monthly'>('annual');

  return (
    <section id="pricing" className={styles.section}>
      <div className="container">
        <div className={styles.header}>
          <span className="eyebrow">{t.pricing.eyebrow}</span>
          <h2 className={styles.title}>{t.pricing.title}</h2>
          <p className={styles.subtitle}>{t.pricing.subtitle}</p>

          <div className={styles.billingToggle} role="group" aria-label="Billing interval">
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={`${styles.toggleBtn} ${
                billing === 'monthly' ? styles.toggleBtnActive : ''
              }`}
            >
              {t.pricing.billingMonthly}
            </button>
            <button
              type="button"
              onClick={() => setBilling('annual')}
              className={`${styles.toggleBtn} ${
                billing === 'annual' ? styles.toggleBtnActive : ''
              }`}
            >
              {t.pricing.billingAnnual}
            </button>
          </div>
        </div>

        <div className={styles.grid}>
          {PRICING_PLANS.map((plan) => {
            const price =
              billing === 'annual' ? plan.annualPriceEur : plan.monthlyPriceEur;
            const isOpenSource = plan.id === 'opensource';

            return (
              <div
                key={plan.id}
                className={`bento-card ${styles.planCard} ${
                  plan.featured ? styles.featuredCard : ''
                }`}
              >
                <div className={styles.planTop}>
                  <span
                    className={`${styles.badge} ${
                      plan.featured ? styles.featuredBadge : ''
                    }`}
                  >
                    {plan.badge[locale]}
                  </span>
                  <h3 className={styles.planName}>{plan.name[locale]}</h3>
                  <p className={styles.planSub}>{plan.subtitle[locale]}</p>
                </div>

                <div className={styles.priceBlock}>
                  <div className={`${styles.priceValue} tabular-nums`}>
                    {price === null
                      ? t.pricing.customPrice
                      : price === 0
                        ? t.pricing.freePrice
                        : `${price} €`}
                  </div>
                  <div className={styles.priceNote}>{plan.priceNote[locale]}</div>
                </div>

                <ul className={styles.featureList}>
                  {plan.highlights[locale].map((item, idx) => (
                    <li key={idx}>
                      <Check size={16} className={styles.checkIcon} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className={styles.planAction}>
                  {isOpenSource ? (
                    <a
                      href={siteConfig.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={`btn ${styles.fullBtn}`}
                    >
                      {plan.ctaLabel[locale]}
                      <ExternalLink size={15} />
                    </a>
                  ) : (
                    <Link
                      href={`/order?plan=${plan.id}&billing=${billing}`}
                      className={`btn ${
                        plan.featured ? 'btn-primary' : 'btn-sage'
                      } ${styles.fullBtn}`}
                    >
                      {plan.ctaLabel[locale]}
                      <ArrowRight size={15} />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Institutional Procurement Banner */}
        <div className={`bento-card ${styles.procurementBanner}`}>
          <div className={styles.bannerIcon}>
            <FileCheck2 size={24} />
          </div>
          <div className={styles.bannerText}>
            <h3>{t.pricing.procurementBannerTitle}</h3>
            <p>{t.pricing.procurementBannerBody}</p>
          </div>
          <Link href="/security" className="btn">
            {t.pricing.procurementBannerCta}
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}
