'use client';

import React, { useState } from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { BRAND_PRESETS, type BrandPresetId } from '@/config/site';
import { useLocale } from '@/i18n/LocaleContext';
import BrandMark from '@/components/BrandMark/BrandMark';
import styles from './ThemePreviewer.module.css';

export default function ThemePreviewer() {
  const { locale, t } = useLocale();
  const [presetId, setPresetId] = useState<BrandPresetId>('botanical-sage');
  const [customOrg, setCustomOrg] = useState('');

  const active =
    BRAND_PRESETS.find((p) => p.id === presetId) || BRAND_PRESETS[0];

  const displayOrg =
    customOrg.trim() ||
    (locale === 'fi' ? active.exampleOrgFi : active.exampleOrgEn);

  return (
    <section id="whitelabel" className={styles.section}>
      <div className="container">
        <div className={styles.header}>
          <span className="eyebrow">
            <Sparkles size={13} />
            {t.whitelabel.eyebrow}
          </span>
          <h2 className={styles.title}>{t.whitelabel.title}</h2>
          <p className={styles.subtitle}>{t.whitelabel.subtitle}</p>
        </div>

        <div className={`bento-card ${styles.card}`}>
          <div className={styles.controls}>
            <div className={styles.controlBlock}>
              <span className={styles.controlLabel}>
                {t.whitelabel.themeLabel}
              </span>
              <div className={styles.presetRow}>
                {BRAND_PRESETS.map((preset) => {
                  const selected = preset.id === active.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setPresetId(preset.id)}
                      className={`${styles.presetBtn} ${
                        selected ? styles.presetBtnActive : ''
                      }`}
                    >
                      <span
                        className={styles.swatch}
                        style={{ background: preset.accent }}
                        aria-hidden="true"
                      />
                      <span>{preset.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.controlBlock}>
              <label htmlFor="whitelabel-org-input" className={styles.controlLabel}>
                {t.whitelabel.orgInputLabel}
              </label>
              <input
                id="whitelabel-org-input"
                type="text"
                value={customOrg}
                onChange={(e) => setCustomOrg(e.target.value)}
                placeholder={t.whitelabel.orgPlaceholder}
                className="ema-input"
                maxLength={64}
              />
            </div>
          </div>

          {/* Live Branded Preview Stage */}
          <div
            className={styles.stage}
            style={{ backgroundColor: active.canvas, color: active.ink }}
          >
            {/* Branded Dashboard Preview */}
            <div className={styles.miniDashboard}>
              <div className={styles.miniTopbar}>
                <div className={styles.miniBrand}>
                  <BrandMark size={22} color={active.ink} accentColor={active.accent} />
                  <div>
                    <div className={styles.miniOrgName}>{displayOrg}</div>
                    <div className={styles.miniSub}>{t.whitelabel.previewDashboard}</div>
                  </div>
                </div>
                <span
                  className={styles.miniBadge}
                  style={{
                    backgroundColor: active.tint,
                    color: active.accentDeep,
                  }}
                >
                  {active.id}
                </span>
              </div>

              <div
                className={styles.miniHeroBanner}
                style={{
                  background: `linear-gradient(135deg, ${active.heroStart} 0%, ${active.heroEnd} 100%)`,
                }}
              >
                <div className={styles.miniHeroKicker}>{t.whitelabel.previewBadge}</div>
                <div className={styles.miniHeroStats}>
                  <div>
                    <strong className="tabular-nums">92%</strong>
                    <span>Adherence</span>
                  </div>
                  <div>
                    <strong className="tabular-nums">148</strong>
                    <span>Participants</span>
                  </div>
                  <div>
                    <strong className="tabular-nums">FI / EN</strong>
                    <span>Locales</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Branded Participant PWA Preview */}
            <div className={styles.miniPhone}>
              <div className={styles.miniPhoneTop}>
                <BrandMark size={20} color={active.ink} accentColor={active.accent} />
                <span className={styles.miniPhoneTitle}>{displayOrg}</span>
              </div>
              <div className={styles.miniPhoneCard}>
                <div
                  className={styles.miniAnonPill}
                  style={{ backgroundColor: active.tint, color: active.accentDeep }}
                >
                  <ShieldCheck size={12} />
                  {t.whitelabel.previewParticipant}
                </div>
                <div className={styles.miniGreeting}>{t.whitelabel.previewGreeting}</div>
                <div
                  className={styles.miniCtaPill}
                  style={{ backgroundColor: active.ink, color: '#FFFFFF' }}
                >
                  {t.whitelabel.previewCta}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
