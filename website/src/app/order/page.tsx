'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Printer,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { PRICING_PLANS } from '@/config/pricing';
import { useLocale } from '@/i18n/LocaleContext';
import styles from './order.module.css';

type OrderPlanKey = 'cloud' | 'institutional' | 'pilot';

function OrderFormContent() {
  const { locale, t } = useLocale();
  const searchParams = useSearchParams();

  const initialPlan = (): OrderPlanKey => {
    const p = searchParams.get('plan');
    if (p === 'institutional' || p === 'pilot' || p === 'cloud') return p;
    return 'cloud';
  };

  const initialDuration = (): string => {
    const b = searchParams.get('billing');
    if (b === 'monthly') return '6m';
    return '12m';
  };

  const [plan, setPlan] = useState<OrderPlanKey>(initialPlan);
  const [durationId, setDurationId] = useState<string>(initialDuration);
  const [participantsIdx, setParticipantsIdx] = useState<number>(1);
  const [whiteLabel, setWhiteLabel] = useState<boolean>(
    initialPlan() === 'institutional'
  );
  const [paymentMethod, setPaymentMethod] = useState<string>('einvoice');

  const [organization, setOrganization] = useState('');
  const [businessId, setBusinessId] = useState('');
  const [poReference, setPoReference] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const cloudPlan = PRICING_PLANS.find((p) => p.id === 'cloud');
  const selectedDuration =
    t.orderPage.durations.find((d) => d.id === durationId) ||
    t.orderPage.durations[1];
  const selectedParticipants =
    t.orderPage.participantsOptions[participantsIdx] ||
    t.orderPage.participantsOptions[0];
  const selectedPayment =
    t.orderPage.paymentMethods.find((m) => m.id === paymentMethod) ||
    t.orderPage.paymentMethods[0];

  const estimateText = useMemo(() => {
    if (plan === 'pilot') {
      return locale === 'fi' ? '0 € (esittely / pilottisuunnittelu)' : '€0 (live demo / pilot scoping)';
    }
    if (plan === 'institutional' || whiteLabel || participantsIdx >= 2) {
      return t.orderPage.summaryQuoteText;
    }
    if (!cloudPlan || cloudPlan.monthlyPriceEur === null || cloudPlan.annualPriceEur === null) {
      return t.orderPage.summaryQuoteText;
    }
    const monthlyRate =
      selectedDuration.months >= 12
        ? cloudPlan.annualPriceEur
        : cloudPlan.monthlyPriceEur;
    const total = monthlyRate * selectedDuration.months;
    const unit = locale === 'fi' ? 'kk' : 'mo';
    return `${total.toLocaleString(locale === 'fi' ? 'fi-FI' : 'en-US')} € (${monthlyRate} € / ${unit} × ${selectedDuration.months} ${unit})`;
  }, [
    plan,
    whiteLabel,
    participantsIdx,
    cloudPlan,
    selectedDuration,
    locale,
    t.orderPage.summaryQuoteText,
  ]);

  const handlePlanChange = (next: OrderPlanKey) => {
    setPlan(next);
    if (next === 'institutional') {
      setWhiteLabel(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (
      !organization.trim() ||
      !contactName.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())
    ) {
      setErrorMsg(t.orderPage.errorRequired);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan,
          duration: selectedDuration.label,
          participants: selectedParticipants,
          whiteLabel,
          paymentMethod: selectedPayment.label,
          organization: organization.trim(),
          businessId: businessId.trim(),
          poReference: poReference.trim(),
          contactName: contactName.trim(),
          contactEmail: contactEmail.trim(),
          notes: notes.trim(),
          locale,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; referenceId?: string; error?: string };
      if (!res.ok || !data.ok || !data.referenceId) {
        setErrorMsg(data.error || t.orderPage.errorRequired);
      } else {
        setSubmittedRef(data.referenceId);
      }
    } catch {
      setErrorMsg(
        locale === 'fi'
          ? 'Lähetys epäonnistui verkkovirheen vuoksi. Yritä uudelleen.'
          : 'Submission failed due to a network error. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopySummary = async () => {
    const lines = [
      `EMA Hub — ${t.orderPage.summaryTitle}`,
      submittedRef ? `${t.orderPage.successRef}: ${submittedRef}` : '',
      `${t.orderPage.summaryPlan}: ${t.orderPage.planOptions[plan].title}`,
      `${t.orderPage.summaryDuration}: ${selectedDuration.label}`,
      `${t.orderPage.summaryScope}: ${selectedParticipants}${whiteLabel ? ' + White-Label' : ''}`,
      `${t.orderPage.summaryBilling}: ${selectedPayment.label}`,
      `${t.orderPage.summaryEstimate}: ${estimateText}`,
      organization ? `Organization: ${organization}` : '',
      businessId ? `Business ID: ${businessId}` : '',
      poReference ? `PO / Cost Center: ${poReference}` : '',
      contactName ? `Contact: ${contactName} (${contactEmail})` : '',
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section className={styles.section}>
      <div className="container">
        <div className={styles.header}>
          <span className="eyebrow">
            <FileText size={13} />
            {t.orderPage.eyebrow}
          </span>
          <h1 className={styles.title}>{t.orderPage.title}</h1>
          <p className={styles.subtitle}>{t.orderPage.subtitle}</p>
        </div>

        <div className={styles.layout}>
          {/* Left Column: Configurator & Form (or Confirmation) */}
          <div className={`bento-card ${styles.formCard} no-print`}>
            {submittedRef ? (
              <div className={styles.successBox}>
                <div className={styles.successIcon}>
                  <CheckCircle2 size={32} />
                </div>
                <h2>{t.orderPage.successTitle}</h2>
                <p>{t.orderPage.successBody}</p>
                <div className={styles.refRow}>
                  <span>{t.orderPage.successRef}:</span>
                  <span className="code-chip">{submittedRef}</span>
                </div>
                <div className={styles.successActions}>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="btn btn-primary"
                  >
                    <Printer size={16} />
                    {t.orderPage.printSummary}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="btn"
                  >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    {copied ? t.orderPage.copied : t.orderPage.copySummary}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmittedRef(null)}
                    className="btn"
                  >
                    {t.orderPage.newInquiry}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className={styles.form}>
                {/* Step 1: Plan */}
                <div className={styles.group}>
                  <h2 className={styles.groupTitle}>{t.orderPage.step1}</h2>
                  <div className={styles.planGrid}>
                    {(['cloud', 'institutional', 'pilot'] as OrderPlanKey[]).map(
                      (key) => {
                        const opt = t.orderPage.planOptions[key];
                        const active = plan === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => handlePlanChange(key)}
                            className={`${styles.choiceCard} ${
                              active ? styles.choiceCardActive : ''
                            }`}
                          >
                            <span className={styles.choiceTitle}>{opt.title}</span>
                            <span className={styles.choiceDesc}>{opt.desc}</span>
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Step 2: Scope */}
                <div className={styles.group}>
                  <h2 className={styles.groupTitle}>{t.orderPage.step2}</h2>
                  <div className={styles.twoCol}>
                    <div className={styles.field}>
                      <label htmlFor="duration-select">
                        {t.orderPage.durationLabel}
                      </label>
                      <select
                        id="duration-select"
                        value={durationId}
                        onChange={(e) => setDurationId(e.target.value)}
                        className="ema-select"
                      >
                        {t.orderPage.durations.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className={styles.field}>
                      <label htmlFor="participants-select">
                        {t.orderPage.participantsLabel}
                      </label>
                      <select
                        id="participants-select"
                        value={participantsIdx}
                        onChange={(e) => setParticipantsIdx(Number(e.target.value))}
                        className="ema-select"
                      >
                        {t.orderPage.participantsOptions.map((opt, i) => (
                          <option key={i} value={i}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <label className={styles.checkboxRow}>
                    <input
                      type="checkbox"
                      checked={whiteLabel}
                      onChange={(e) => setWhiteLabel(e.target.checked)}
                    />
                    <span>{t.orderPage.whiteLabelToggle}</span>
                  </label>
                </div>

                {/* Step 3: Purchasing / Billing */}
                <div className={styles.group}>
                  <h2 className={styles.groupTitle}>{t.orderPage.step3}</h2>
                  <div className={styles.methodRow}>
                    {t.orderPage.paymentMethods.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`${styles.methodPill} ${
                          paymentMethod === m.id ? styles.methodPillActive : ''
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <div className={styles.twoCol}>
                    <div className={styles.field}>
                      <label htmlFor="org-input">{t.orderPage.fields.organization}</label>
                      <input
                        id="org-input"
                        type="text"
                        required
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder={t.orderPage.fields.organizationPh}
                        className="ema-input"
                      />
                    </div>
                    <div className={styles.field}>
                      <label htmlFor="biz-input">{t.orderPage.fields.businessId}</label>
                      <input
                        id="biz-input"
                        type="text"
                        value={businessId}
                        onChange={(e) => setBusinessId(e.target.value)}
                        placeholder={t.orderPage.fields.businessIdPh}
                        className="ema-input"
                      />
                    </div>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="po-input">{t.orderPage.fields.poReference}</label>
                    <input
                      id="po-input"
                      type="text"
                      value={poReference}
                      onChange={(e) => setPoReference(e.target.value)}
                      placeholder={t.orderPage.fields.poReferencePh}
                      className="ema-input"
                    />
                  </div>
                </div>

                {/* Step 4: Contact */}
                <div className={styles.group}>
                  <h2 className={styles.groupTitle}>{t.orderPage.step4}</h2>
                  <div className={styles.twoCol}>
                    <div className={styles.field}>
                      <label htmlFor="name-input">{t.orderPage.fields.contactName}</label>
                      <input
                        id="name-input"
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder={t.orderPage.fields.contactNamePh}
                        className="ema-input"
                      />
                    </div>
                    <div className={styles.field}>
                      <label htmlFor="email-input">{t.orderPage.fields.contactEmail}</label>
                      <input
                        id="email-input"
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder={t.orderPage.fields.contactEmailPh}
                        className="ema-input"
                      />
                    </div>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="notes-input">{t.orderPage.fields.notes}</label>
                    <textarea
                      id="notes-input"
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={t.orderPage.fields.notesPh}
                      className="ema-textarea"
                    />
                  </div>
                </div>

                {errorMsg && <div className={styles.errorBanner}>{errorMsg}</div>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary btn-lg"
                >
                  <Send size={16} />
                  {submitting ? t.orderPage.submitting : t.orderPage.submitBtn}
                </button>
              </form>
            )}
          </div>

          {/* Right Column: Live Printable Procurement Summary */}
          <aside className={`bento-card ${styles.summaryCard}`}>
            <div className={styles.summaryTop}>
              <div className={styles.summaryHeader}>
                <h2>{t.orderPage.summaryTitle}</h2>
                {submittedRef && <span className="code-chip">{submittedRef}</span>}
              </div>
              <p className={styles.summarySub}>{t.orderPage.summarySubtitle}</p>
            </div>

            <div className={styles.summaryList}>
              <div className={styles.summaryRow}>
                <span>{t.orderPage.summaryPlan}</span>
                <strong>{t.orderPage.planOptions[plan].title}</strong>
              </div>
              <div className={styles.summaryRow}>
                <span>{t.orderPage.summaryDuration}</span>
                <strong>{selectedDuration.label}</strong>
              </div>
              <div className={styles.summaryRow}>
                <span>{t.orderPage.summaryScope}</span>
                <strong>
                  {selectedParticipants}
                  {whiteLabel ? ' + White-Label' : ''}
                </strong>
              </div>
              <div className={styles.summaryRow}>
                <span>{t.orderPage.summaryBilling}</span>
                <strong>{selectedPayment.label}</strong>
              </div>
              {organization.trim() && (
                <div className={styles.summaryRow}>
                  <span>Org</span>
                  <strong>
                    {organization.trim()}
                    {businessId.trim() ? ` (${businessId.trim()})` : ''}
                  </strong>
                </div>
              )}
            </div>

            <div className={styles.estimateBox}>
              <span>{t.orderPage.summaryEstimate}</span>
              <strong className="tabular-nums">{estimateText}</strong>
            </div>

            <div className={styles.includedBox}>
              <div className={styles.includedTitle}>
                <ShieldCheck size={15} />
                {t.orderPage.summaryIncluded}
              </div>
              <ul>
                {t.orderPage.summaryBullets.map((b, i) => (
                  <li key={i}>
                    <Check size={14} className={styles.smallCheck} />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className={`${styles.summaryFooterActions} no-print`}>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn"
                style={{ width: '100%' }}
              >
                <Printer size={15} />
                {t.orderPage.printSummary}
              </button>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

export default function OrderPage() {
  return (
    <Suspense fallback={<div className="container" style={{ padding: '4rem 1.5rem' }}>Loading...</div>}>
      <OrderFormContent />
    </Suspense>
  );
}
