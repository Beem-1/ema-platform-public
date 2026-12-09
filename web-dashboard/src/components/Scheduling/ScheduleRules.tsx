'use client';

import { useState } from 'react';
import { Plus, Pencil, Trash2, Clock, Calendar, Timer, Repeat, Send } from 'lucide-react';
import { supabase } from '@/utils/supabase';
import { logAudit } from '@/utils/audit';
import { describeRule, rulesForMode, type RulePhase, type ScheduleRule } from '@/utils/scheduling';
import { useFeedback } from '@/components/UI/FeedbackProvider';
import { InfoGuide } from '@/components/UI/InfoGuide';
import type { ScheduleMode } from '@/types/ema';
import { RuleForm } from './RuleForm';
import styles from './rules.module.css';

interface ScheduleRulesProps {
  studyId: string;
  surveyId: string;
  scheduleMode: ScheduleMode;
  anchorLabel: string;
  /** This survey's automatic schedules. */
  rules: ScheduleRule[];
  onChange: (rules: ScheduleRule[]) => void;
  /** The single-send form, which lives outside this component. */
  sendOpen: boolean;
  onSendOpenChange: (open: boolean) => void;
}

/** The automatic schedules of one survey: list, add, edit and delete. */
export function ScheduleRules({ studyId, surveyId, scheduleMode, anchorLabel, rules, onChange, sendOpen, onSendOpenChange }: ScheduleRulesProps) {
  const { toast, confirm } = useFeedback();
  const [showForm, setShowForm] = useState(false);
  const [editingRule, setEditingRule] = useState<ScheduleRule | null>(null);

  const eventTitle = anchorLabel.trim() || 'Event';

  const closeForm = () => {
    setShowForm(false);
    setEditingRule(null);
  };

  const handleDeleteRule = async (rule: ScheduleRule) => {
    const { count, error: countErr } = await supabase
      .from('responses')
      .select('*', { count: 'exact', head: true })
      .eq('survey_id', rule.survey_id);
    if (countErr) {
      toast(`Could not check responses: ${countErr.message}`, 'error');
      return;
    }
    if (count && count > 0) {
      toast('Cannot delete schedule: responses already exist for this survey.', 'error');
      return;
    }

    const ok = await confirm({
      title: 'Delete this schedule?',
      description: 'New participants no longer get this automatically. Sends already queued stay in the list.',
      confirmLabel: 'Delete schedule',
      danger: true,
    });
    if (!ok) return;

    const { error: delErr } = await supabase.from('study_protocols').delete().eq('id', rule.id);
    if (delErr) {
      toast(`Failed to delete schedule: ${delErr.message}`, 'error');
      return;
    }
    onChange(rules.filter((r) => r.id !== rule.id));
    if (editingRule?.id === rule.id) closeForm();
    void logAudit(studyId, 'Schedule rule deleted');
    toast('Schedule deleted.', 'success');
  };

  const handleSaved = (saved: ScheduleRule) => {
    onChange([...rules.filter((r) => r.id !== saved.id), saved].sort((a, b) => a.offset_days - b.offset_days));
    closeForm();
  };

  const renderRuleCard = (rule: ScheduleRule) => {
    const raw = describeRule(rule, eventTitle);
    const text = { when: raw.when, repeat: raw.repeat, time: raw.time, expiry: raw.expiry ? raw.expiry : null };
    return (
      <li key={rule.id} className={styles.ruleCard}>
        <div className={styles.ruleHeader}>
          <h3 className={styles.ruleSurvey}>{text.repeat}</h3>
          <div className={styles.ruleActions}>
            <button type="button" className={styles.editBtn} onClick={() => (setEditingRule(rule), setShowForm(true))} aria-label={`Edit schedule: ${text.repeat}`} title="Edit schedule">
              <Pencil size={16} />
            </button>
            <button type="button" className={styles.iconBtn} onClick={() => handleDeleteRule(rule)} aria-label={`Delete schedule: ${text.repeat}`} title="Delete schedule">
              <Trash2 size={16} />
            </button>
          </div>
        </div>
        <div className={styles.ruleDetails}>
          <span className={styles.detailTag}><Calendar size={14} />{text.when}</span>
          <span className={styles.detailTag}><Clock size={14} />{text.time}</span>
          {text.expiry && <span className={styles.detailTag}><Timer size={13} />{text.expiry}</span>}
        </div>
      </li>
    );
  };

  const toggleForm = () => {
    if (showForm) return closeForm();
    onSendOpenChange(false);
    setShowForm(true);
  };

  const toggleSend = () => {
    if (!sendOpen) closeForm();
    onSendOpenChange(!sendOpen);
  };

  const phases: { phase: RulePhase; title: string | null }[] =
    scheduleMode === 'anchor_event'
      ? [
          { phase: 'pre_intervention', title: `Before ${eventTitle}` },
          { phase: 'post_intervention', title: `After ${eventTitle}` },
        ]
      : [{ phase: 'enrollment', title: null }];
  const visible = rulesForMode(rules, scheduleMode);
  // Nothing scheduled yet: offer the two ways to reach people as an explained choice.
  const choosing = scheduleMode !== 'manual' && visible.length === 0;
  const unused = scheduleMode === 'manual' ? 0 : rules.length - visible.length;

  return (
    <div className={styles.stack}>
      {scheduleMode === 'manual' ? (
        <p className={styles.note}>
          This study sends prompts only by hand, so there are no automatic schedules. Change this under Studies, your study, Schedule.
        </p>
      ) : choosing ? (
        <div className={styles.choices} role="group" aria-label="How should this survey reach people?">
          <button type="button" className={styles.choice} onClick={toggleForm} aria-expanded={showForm}>
            <Repeat size={20} aria-hidden="true" />
            <strong>Send automatically</strong>
            <span>
              {scheduleMode === 'anchor_event'
                ? `Set when it goes out before or after ${eventTitle}. It then happens by itself.`
                : 'Everyone who joins gets it on the schedule you set, for example every day.'}
            </span>
            <span className={styles.choiceAction}>{showForm ? 'Close' : 'Set up schedule'}</span>
          </button>
          <button type="button" className={styles.choice} onClick={toggleSend} aria-expanded={sendOpen}>
            <Send size={20} aria-hidden="true" />
            <strong>Send now</strong>
            <span>Send it once to people already in the study, right away or at a time you pick.</span>
            <span className={styles.choiceAction}>{sendOpen ? 'Close' : 'Send once'}</span>
          </button>
        </div>
      ) : (
        phases.map(({ phase, title }) => {
          const list = visible.filter((r) => r.phase === phase);
          if (list.length === 0) return null;
          return (
            <section key={phase} className={styles.stack}>
              {title && <h3 className={styles.phaseTitle}>{title}</h3>}
              <ul className={styles.rulesList}>{list.map(renderRuleCard)}</ul>
            </section>
          );
        })
      )}

      {unused > 0 && (
        <p className={styles.note}>
          {(unused === 1 ? '1 schedule was made for another way of starting the study and is not in use.' : `${unused} schedules were made for another way of starting the study and are not in use.`)}
        </p>
      )}

      {!choosing && (
        <div className={styles.toolbar}>
          {scheduleMode !== 'manual' && (
            <button type="button" className="btn btn-primary" onClick={toggleForm} aria-expanded={showForm}>
              <Plus size={16} />
              <span>{showForm ? 'Close' : 'Add schedule'}</span>
            </button>
          )}
          <button type="button" className={`btn ${scheduleMode === 'manual' ? 'btn-primary' : ''}`} onClick={toggleSend} aria-expanded={sendOpen}>
            <Send size={16} />
            <span>{sendOpen ? 'Close' : 'Send once'}</span>
          </button>
        </div>
      )}

      {showForm && scheduleMode !== 'manual' && (
        <RuleForm
          key={editingRule?.id ?? 'new'}
          studyId={studyId}
          surveyId={surveyId}
          scheduleMode={scheduleMode}
          eventTitle={eventTitle}
          rule={editingRule}
          onSaved={handleSaved}
          onClose={closeForm}
        />
      )}

      {scheduleMode !== 'manual' && (
        <InfoGuide
            storageKey="study_timing_rules"
            title="How automatic schedules work"
            summary="A schedule sends this survey to every participant automatically. Everyone who joins the study gets the same schedule."
            examples={[
              {
                label: 'Fixed Morning Diary',
                text: 'Send "Morning Sleep Log" at 07:30 every day for 14 days, expiring after 3 hours.',
              },
              {
                label: 'Several times a day (3–6×)',
                text: 'Send "Momentary Mood Check-in" 4× per day at random times between 09:00 and 21:00 with at least 90 minutes between prompts, expiring after 45–60 minutes.',
              },
              {
                label: 'Why Expiry Matters',
                text: 'Closing a survey after 60–90 minutes ensures you capture genuine in-the-moment experiences rather than retrospective guesses at bedtime.',
              },
            ]}
        />
      )}
    </div>
  );
}