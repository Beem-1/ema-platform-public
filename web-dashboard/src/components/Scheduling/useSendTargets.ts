'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/utils/supabase';
import { fetchAll } from '@/utils/fetchAll';
import type { ParticipantRow, SurveyRow } from '@/types/ema';

/** Active surveys and all participants of a study: what a prompt can be built from. */
export function useSendTargets(studyId: string | null | undefined) {
  const [data, setData] = useState<{ studyId: string; surveys: SurveyRow[]; participants: ParticipantRow[] | null } | null>(null);
  const [failedFor, setFailedFor] = useState<string | null>(null);

  useEffect(() => {
    if (!studyId) return;
    let cancelled = false;
    async function load(id: string) {
      try {
        const [surveys, participants] = await Promise.all([
          fetchAll<SurveyRow>((from, to) =>
            supabase.from('surveys').select('*').eq('is_active', true).eq('study_id', id).order('created_at', { ascending: false }).order('id').range(from, to) as unknown as PromiseLike<{ data: SurveyRow[] | null; error: { message: string } | null }>
          ),
          fetchAll<ParticipantRow>((from, to) =>
            supabase.from('participants').select('*').eq('study_id', id).order('created_at', { ascending: false }).order('id').range(from, to) as unknown as PromiseLike<{ data: ParticipantRow[] | null; error: { message: string } | null }>
          ),
        ]);
        if (!cancelled) {
          setFailedFor(null);
          setData({ studyId: id, surveys, participants });
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) setFailedFor(id);
      }
    }
    void load(studyId);
    return () => {
      cancelled = true;
    };
  }, [studyId]);

  const current = data && data.studyId === studyId ? data : null;
  // A failed read is not "no participants": `loaded` stays false and `failed` says why.
  return {
    surveys: current?.surveys ?? [],
    participants: current?.participants ?? [],
    loaded: Boolean(current),
    failed: Boolean(studyId) && failedFor === studyId && !current,
  };
}
