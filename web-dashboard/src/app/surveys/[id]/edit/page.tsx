'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase } from '@/utils/supabase';
import SurveyComposer, {
  BuilderQuestion,
  mapDbQuestionToBuilder,
} from '@/components/SurveyComposer/SurveyComposer';

export default function EditSurveyPage() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [studyId, setStudyId] = useState<string | null>(null);
  const [initialData, setInitialData] = useState<{
    title_en: string;
    title_fi: string;
    desc_en: string;
    desc_fi: string;
    triggerType: 'scheduled' | 'event';
    eventLabel_en: string;
    eventLabel_fi: string;
    questions: BuilderQuestion[];
  } | null>(null);

  useEffect(() => {
    async function load() {
      if (!id) {
        setLoading(false);
        return;
      }
      const { data: s, error: sError } = await supabase.from('surveys').select('*').eq('id', id).maybeSingle();
      const { data: qs, error: qError } = await supabase
        .from('questions')
        .select('*')
        .eq('survey_id', id)
        .order('order_index', { ascending: true });

      // Opening the editor without the real questions would let a publish
      // replace the survey with an empty one.
      if (sError || qError) {
        setLoadError('Could not load the survey. Check your connection and reload the page.');
      } else if (s && !s.is_active) {
        // Publishing from an old version would leave two active versions.
        setLoadError('This is an archived version. Open the latest version of the survey to edit it.');
      } else if (s) {
        setStudyId(s.study_id);
        setInitialData({
          title_en: s.title || '',
          title_fi: s.translations?.fi?.title || '',
          desc_en: s.description || '',
          desc_fi: s.translations?.fi?.description || '',
          triggerType: (s.trigger_type as 'scheduled' | 'event') || 'scheduled',
          eventLabel_en: s.event_label || '',
          eventLabel_fi: s.translations?.fi?.event_label || '',
          questions: (qs || []).map(mapDbQuestionToBuilder),
        });
      }
      setLoading(false);
    }
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="bento-card" style={{ padding: 'var(--space-12)', textAlign: 'center', color: 'var(--foreground-muted)' }}>
        Loading survey studio...
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="bento-card" role="alert" style={{ padding: 'var(--space-12)', textAlign: 'center', color: 'var(--foreground-muted)' }}>
        {loadError}
      </div>
    );
  }

  if (!initialData) {
    return (
      <div className="bento-card" style={{ padding: 'var(--space-12)', textAlign: 'center', color: 'var(--foreground-muted)' }}>
        Survey not found or you do not have access to edit it.
      </div>
    );
  }

  return (
    <SurveyComposer
      mode="edit"
      studyId={studyId}
      existingSurveyId={String(id)}
      initialData={initialData}
    />
  );
}
