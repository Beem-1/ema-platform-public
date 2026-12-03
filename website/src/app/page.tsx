'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  Database,
  ExternalLink,
  FileSpreadsheet,
  FlaskConical,
  Languages,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { siteConfig } from '@/config/site';
import { useLocale } from '@/i18n/LocaleContext';
import ProductShowcase from '@/components/ProductShowcase/ProductShowcase';
import ProtocolTimeline from '@/components/ProtocolTimeline/ProtocolTimeline';
import ThemePreviewer from '@/components/ThemePreviewer/ThemePreviewer';
import PricingSection from '@/components/PricingSection/PricingSection';
import FaqSection from '@/components/FaqSection/FaqSection';
import styles from './page.module.css';

const FEATURE_ICONS = [
  ShieldCheck,
  Lock,
  BellRing,
  Languages,
  FileSpreadsheet,
  FlaskConical,
];

export default function HomePage() {
  const { t } = useLocale();

  return (
    <>
      {/* Hero Section */}
      <section className={styles.heroSection}>
        <div className="container">
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <span className="eyebrow">
                <Database size={13} />
                {t.hero.eyebrow}
              </span>
              <h1 className={styles.heroTitle}>{t.hero.title}</h1>
              <p className={styles.heroSubtitle}>{t.hero.subtitle}</p>

              <div className={styles.heroActions}>
                <Link href="/order" className="btn btn-primary btn-lg">
                  {t.hero.primaryCta}
                  <ArrowRight size={17} />
                </Link>
                <a href="#pricing" className="btn btn-lg">
                  {t.hero.secondaryCta}
                </a>
                <a
                  href={siteConfig.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.githubLink}
                >
                  {t.hero.githubCta}
                  <ExternalLink size={14} />
                </a>
              </div>

              <div className={styles.trustGrid}>
                {t.hero.trustChips.map((chip, idx) => (
                  <div key={idx} className={styles.trustItem}>
                    <CheckCircle2 size={15} className={styles.trustIcon} />
                    <span>{chip}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Live Product Preview */}
          <div id="product" className={styles.showcaseContainer}>
            <ProductShowcase />
          </div>
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section className={styles.workflowSection}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <span className="eyebrow">{t.workflow.eyebrow}</span>
            <h2 className={styles.sectionTitle}>{t.workflow.title}</h2>
            <p className={styles.sectionSubtitle}>{t.workflow.subtitle}</p>
          </div>

          <div className={styles.stepGrid}>
            {t.workflow.steps.map((step) => (
              <div key={step.num} className={`bento-card ${styles.stepCard}`}>
                <div className={styles.stepTop}>
                  <span className={styles.stepNum}>{step.num}</span>
                  <span className="code-chip">{step.chip}</span>
                </div>
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepBody}>{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Event-Relative Protocol Timeline */}
      <ProtocolTimeline />

      {/* Interactive White-Label Theme Previewer */}
      <ThemePreviewer />

      {/* Feature Bento Grid */}
      <section className={styles.featuresSection}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <span className="eyebrow">{t.features.eyebrow}</span>
            <h2 className={styles.sectionTitle}>{t.features.title}</h2>
          </div>

          <div className={styles.featuresGrid}>
            {t.features.items.map((item, idx) => {
              const Icon = FEATURE_ICONS[idx % FEATURE_ICONS.length];
              return (
                <div key={idx} className={`bento-card ${styles.featureCard}`}>
                  <div className={styles.featureTop}>
                    <span className={styles.featureIconWrap}>
                      <Icon size={19} />
                    </span>
                    <span className="code-chip">{item.meta}</span>
                  </div>
                  <h3 className={styles.featureTitle}>{item.title}</h3>
                  <p className={styles.featureBody}>{item.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing & Licensing */}
      <PricingSection />

      {/* FAQ */}
      <FaqSection />
    </>
  );
}
