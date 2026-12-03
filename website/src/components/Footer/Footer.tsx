'use client';

import React from 'react';
import Link from 'next/link';
import BrandMark from '@/components/BrandMark/BrandMark';
import { siteConfig } from '@/config/site';
import { useLocale } from '@/i18n/LocaleContext';
import styles from './Footer.module.css';

export default function Footer() {
  const { t } = useLocale();

  return (
    <footer className={`${styles.footer} no-print`}>
      <div className="container">
        <div className={`bento-card ${styles.card}`}>
          <div className={styles.grid}>
            <div className={styles.brandCol}>
              <div className={styles.brandRow}>
                <BrandMark size={28} />
                <span className={styles.brandName}>{siteConfig.brandName}</span>
              </div>
              <p className={styles.tagline}>{t.footer.tagline}</p>
              <a href={`mailto:${siteConfig.contactEmail}`} className="code-chip">
                {siteConfig.contactEmail}
              </a>
            </div>

            <div className={styles.linkCol}>
              <h4>{t.footer.productHeading}</h4>
              <Link href="/#product">{t.footer.links.overview}</Link>
              <Link href="/#whitelabel">{t.footer.links.whitelabel}</Link>
              <Link href="/#pricing">{t.footer.links.pricing}</Link>
            </div>

            <div className={styles.linkCol}>
              <h4>{t.footer.procurementHeading}</h4>
              <Link href="/security">{t.footer.links.security}</Link>
              <Link href="/order">{t.footer.links.order}</Link>
            </div>

            <div className={styles.linkCol}>
              <h4>{t.footer.openSourceHeading}</h4>
              <a href={siteConfig.githubUrl} target="_blank" rel="noreferrer">
                {t.footer.links.github}
              </a>
              <span className={styles.metaText}>{t.footer.links.license}</span>
            </div>
          </div>

          <div className={styles.bottom}>
            <span>
              © {siteConfig.copyrightYear} {siteConfig.copyrightHolder}. {t.footer.rights}
            </span>
            <span className={styles.monoNote}>
              GDPR-Safe · Self-Hosted Red Hat Typography · Zero Trackers
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
