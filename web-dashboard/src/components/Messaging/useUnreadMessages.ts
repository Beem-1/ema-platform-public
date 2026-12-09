'use client';

import { useEffect, useId, useState } from 'react';
import { usePathname } from 'next/navigation';
import { supabase } from '@/utils/supabase';

const CHANGED_EVENT = 'ema:unread-changed';
// Realtime delivers new messages at once; polling covers a dropped or unavailable socket.
const POLL_MS = 5000;

/** Call after messages are marked as read, so every badge updates immediately. */
export function notifyUnreadChanged() {
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

/** Unread participant messages in one study. `count` is null until the first answer arrives. */
export function useUnreadMessages(studyId: string | null) {
  const pathname = usePathname();
  const instanceId = useId();
  const [state, setState] = useState<{ studyId: string | null; count: number | null; error: boolean }>({
    studyId: null,
    count: null,
    error: false,
  });

  useEffect(() => {
    if (!studyId) return;
    let cancelled = false;

    async function refresh() {
      const { count, error } = await supabase
        .from('chat_messages')
        .select('id, participants!inner(study_id)', { count: 'exact', head: true })
        .eq('participants.study_id', studyId)
        .eq('sender_type', 'participant')
        .eq('is_read', false);
      if (cancelled) return;
      setState((prev) => ({
        studyId,
        count: error ? (prev.studyId === studyId ? prev.count : null) : count ?? 0,
        error: Boolean(error),
      }));
    }

    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };

    refresh();
    const timer = setInterval(refreshIfVisible, POLL_MS);
    window.addEventListener(CHANGED_EVENT, refresh);
    document.addEventListener('visibilitychange', refreshIfVisible);
    // Each caller needs its own channel name, or they would share and remove one another's.
    const channel = supabase
      .channel(`unread_${studyId}_${instanceId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_messages', filter: 'sender_type=eq.participant' },
        () => refresh()
      )
      .subscribe();

    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener(CHANGED_EVENT, refresh);
      document.removeEventListener('visibilitychange', refreshIfVisible);
      supabase.removeChannel(channel);
    };
  }, [studyId, pathname, instanceId]);

  const current = studyId !== null && state.studyId === studyId;
  return { count: current ? state.count : null, error: current && state.error };
}
