'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, ShieldCheck, Smartphone, Sparkles } from 'lucide-react';
import { useLocale } from '@/i18n/LocaleContext';
import BrandMark from '@/components/BrandMark/BrandMark';
import styles from './ProductShowcase.module.css';

const BASE_SERIES = [18, 26, 22, 34, 31, 42, 38];

function buildSmoothPath(points: { x: number; y: number }[]) {
  if (points.length === 0) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cpx = (p0.x + p1.x) / 2;
    d += ` C ${cpx} ${p0.y}, ${cpx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export default function ProductShowcase() {
  const { t } = useLocale();
  const [sliderValue, setSliderValue] = useState(8);
  const [extraResponses, setExtraResponses] = useState(0);
  const [justSubmitted, setJustSubmitted] = useState(false);

  const series = useMemo(() => {
    const next = [...BASE_SERIES];
    next[next.length - 1] = next[next.length - 1] + extraResponses * 3;
    return next;
  }, [extraResponses]);

  const totalResponses = 211 + extraResponses;
  const adherencePct = Math.min(98, 89 + extraResponses);

  const splineCoords = useMemo(() => {
    const maxVal = Math.max(...series, 48);
    return series.map((val, idx) => ({
      x: 12 + idx * 46,
      y: 86 - Math.round((val / maxVal) * 62),
    }));
  }, [series]);

  const linePath = buildSmoothPath(splineCoords);
  const areaPath = `${linePath} L ${splineCoords[splineCoords.length - 1].x} 96 L ${splineCoords[0].x} 96 Z`;

  const handleSubmitDemo = () => {
    setExtraResponses((c) => c + 1);
    setJustSubmitted(true);
    window.setTimeout(() => setJustSubmitted(false), 2400);
  };

  // 28 dot-matrix adherence cells (7 days x 4 slots)
  const dots = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => {
      if (i >= 24 && extraResponses > 0) return 'filled';
      if (i % 9 === 5) return 'missed';
      if (i > 24) return 'pending';
      return 'filled';
    });
  }, [extraResponses]);

  return (
    <div className={styles.wrapper}>
      {/* Left/Back: Researcher Dashboard Bento Card */}
      <div className={styles.dashboardPanel}>
        <div className={styles.dashboardTopBar}>
          <div className={styles.windowDots} aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className={styles.dashboardBrand}>
            <BrandMark size={18} />
            <span>{t.showcase.dashboardLabel}</span>
          </div>
          <span className="code-chip">RLS · EU</span>
        </div>

        {/* Organic Sage Mesh Hero Card (mirrors web-dashboard/src/app/page.module.css) */}
        <div className={styles.heroSageCard}>
          <div className={styles.sageHeader}>
            <div>
              <div className={styles.studyMeta}>{t.showcase.studyName}</div>
              <div className={styles.metricRow}>
                <span className={`${styles.metricValue} tabular-nums`}>
                  {totalResponses}
                </span>
                <span className={styles.metricUnit}>{t.showcase.responsesUnit}</span>
              </div>
            </div>
            <div className={styles.floatingCohort}>
              <div className={styles.avatarRow} aria-hidden="true">
                <span className={styles.miniAvatar} style={{ background: '#46632E' }}>P1</span>
                <span className={styles.miniAvatar} style={{ background: '#6E8B4E', marginLeft: -6 }}>P2</span>
                <span className={styles.miniAvatarDark}>+22</span>
              </div>
              <span className={styles.cohortLabel}>{t.showcase.responsesTitle}</span>
            </div>
          </div>

          <svg
            viewBox="0 0 300 100"
            className={styles.splineSvg}
            role="img"
            aria-label={t.showcase.responsesTitle}
          >
            <defs>
              <linearGradient id="emaSplineFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <path d={areaPath} fill="url(#emaSplineFill)" />
            <path
              d={linePath}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {splineCoords.map((pt, i) => (
              <circle
                key={i}
                cx={pt.x}
                cy={pt.y}
                r={i === splineCoords.length - 1 ? 4.5 : 2.6}
                fill={i === splineCoords.length - 1 ? '#D45B3E' : '#FFFFFF'}
                stroke="#FFFFFF"
                strokeWidth={i === splineCoords.length - 1 ? 2 : 0}
              />
            ))}
          </svg>
        </div>

        {/* Protocol Adherence Dot-Matrix Mini Bento */}
        <div className={styles.adherenceBox}>
          <div className={styles.adherenceHeader}>
            <div>
              <div className={styles.adherenceTitle}>{t.showcase.adherenceTitle}</div>
              <div className={styles.adherenceSub}>{t.showcase.adherenceSub}</div>
            </div>
            <span className={`${styles.adherencePct} tabular-nums`}>{adherencePct}%</span>
          </div>
          <div className={styles.dotGrid} aria-hidden="true">
            {dots.map((state, idx) => (
              <span
                key={idx}
                className={`${styles.dot} ${
                  state === 'filled'
                    ? styles.dotFilled
                    : state === 'missed'
                      ? styles.dotMissed
                      : styles.dotPending
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Right/Front: Interactive Participant PWA Phone Frame */}
      <div className={styles.phoneFrame}>
        <div className={styles.phoneNotch} aria-hidden="true" />
        <div className={styles.phoneHeader}>
          <div className={styles.phoneBrand}>
            <Smartphone size={14} />
            <span>{t.showcase.pwaLabel}</span>
          </div>
          <span className={styles.anonBadge}>
            <ShieldCheck size={12} />
            0 PII
          </span>
        </div>

        <div className={styles.codeRow}>
          <span className="code-chip">{t.showcase.clinicCode}</span>
          <span className={styles.participantChip}>{t.showcase.participantCode}</span>
        </div>

        <div className={styles.questionCard}>
          <p className={styles.questionText}>{t.showcase.pwaQuestion}</p>
          <div className={styles.sliderValueRow}>
            <span className={`${styles.sliderBigValue} tabular-nums`}>{sliderValue}</span>
            <span className={styles.sliderMax}>/ 10</span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            value={sliderValue}
            onChange={(e) => setSliderValue(Number(e.target.value))}
            className={styles.rangeInput}
            aria-label={t.showcase.pwaQuestion}
          />
          <div className={styles.sliderLabels}>
            <span>{t.showcase.pwaLow}</span>
            <span>{t.showcase.pwaHigh}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSubmitDemo}
          className={`btn btn-primary ${styles.submitBtn}`}
        >
          {justSubmitted ? (
            <>
              <CheckCircle2 size={16} />
              {t.showcase.pwaSubmitted}
            </>
          ) : (
            <>
              <Sparkles size={15} />
              {t.showcase.pwaSubmit}
            </>
          )}
        </button>

        <p className={styles.demoHint}>{t.showcase.pwaHint}</p>
      </div>
    </div>
  );
}
