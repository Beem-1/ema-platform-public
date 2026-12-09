'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/utils/supabase';
import { studyPath, type PathState } from '@/utils/nextStep';
import { isSchedulable, rulesForMode, timedFirst, type RulePhase } from '@/utils/scheduling';
import type { ScheduleMode } from '@/types/ema';

export interface StudyPathOptions {
  studyId: string | undefined;
  scheduleMode: ScheduleMode | undefined;
  /** The survey being looked at: the steps then point at it. */
  surveyId?: string;
  /** Change it to read the study's progress again. */
  refreshKey?: string | number;
}

const NOTHING = '00000000-0000-0000-0000-000000000000';

export function useStudyPath({ studyId, scheduleMode, surveyId, refreshKey }: StudyPathOptions) {
  const [loaded, setLoaded] = useState<(Omit<PathState, 'scheduleMode' | 'scheduledSurveyIds'> & { rules: { survey_id: string; phase: RulePhase }[] }) | null>(null);

  useEffect(() => {
    if (!studyId) return;
    let cancelled = false;
    async function load(id: string) {
      const [surveysRes, rulesRes, peopleRes] = await Promise.all([
        supabase.from('surveys').select('id, is_active, trigger_type').eq('study_id', id).order('created_at'),
        supabase.from('study_protocols').select('survey_id, phase').eq('study_id', id),
        supabase.from('participants').select('id, status').eq('study_id', id),
      ]);
      const surveys = (surveysRes.data || []) as { id: string; is_active?: boolean; trigger_type?: string | null }[];
      const allIds = surveys.length > 0 ? surveys.map((s) => s.id) : [NOTHING];
      const [sends, answers] = await Promise.all([
        supabase.from('schedules').select('id', { count: 'exact', head: true }).in('survey_id', allIds),
        supabase.from('responses').select('id', { count: 'exact', head: true }).in('survey_id', allIds),
      ]);
      // Without the study's rows the steps would claim nothing has been done.
      if (cancelled || surveysRes.error || rulesRes.error || peopleRes.error) return;
      const active = timedFirst(surveys.filter((s) => s.is_active)).map((s) => s.id);
      setLoaded({
        studyId: id,
        surveyIds: surveyId && active.includes(surveyId) ? [surveyId, ...active.filter((s) => s !== surveyId)] : active,
        rules: (rulesRes.data || []) as { survey_id: string; phase: RulePhase }[],
        participantCount: ((peopleRes.data || []) as { status?: string | null }[]).filter(isSchedulable).length,
        sendCount: sends.count ?? 0,
        answerCount: answers.count ?? 0,
      });
    }
    load(studyId);
    return () => {
      cancelled = true;
    };
  }, [studyId, surveyId, refreshKey]);

  if (!loaded || loaded.studyId !== studyId) return null;
  const mode = scheduleMode || 'enrollment';
  const { rules, ...progress } = loaded;
  // On a survey's own page "scheduled" means that survey, not some other one.
  const scheduledSurveyIds = rulesForMode(rules, mode)
    .map((r) => r.survey_id)
    .filter((id) => !surveyId || id === surveyId);
  return studyPath({ ...progress, scheduleMode: mode, scheduledSurveyIds });
}
