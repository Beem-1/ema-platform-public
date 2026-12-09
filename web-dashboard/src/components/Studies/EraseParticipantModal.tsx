'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { supabase } from '@/utils/supabase';
import { Modal, useFeedback } from '@/components/UI/FeedbackProvider';

/**
 * GDPR erasure on request: the participant's row, answers, schedules and chat.
 * Owners only, and only by typing the participant's code; the database checks both.
 */
export function EraseParticipantModal({
  participant,
  onClose,
  onErased,
}: {
  participant: { id: string; access_code: string } | null;
  onClose: () => void;
  onErased: () => void;
}) {
  const { toast } = useFeedback();
  const [typed, setTyped] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const close = () => {
    setTyped('');
    setReason('');
    onClose();
  };

  const erase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!participant) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc('erase_participant', {
        p_participant_id: participant.id,
        p_access_code: typed,
        p_reason: reason,
      });
      if (error) {
        toast(error.message, 'error');
        return;
      }
      toast(`Erased the participant and ${data} answers.`, 'success');
      close();
      onErased();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={participant !== null}
      onClose={close}
      title="Erase participant data"
      subtitle={participant ? `Permanently deletes ${participant.access_code}: answers, schedules and messages. This cannot be undone.` : undefined}
    >
      <form onSubmit={erase}>
        <label style={{ display: 'block', marginBottom: 'var(--space-4)' }}>
          <span style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 600, marginBottom: 'var(--space-1)' }}>
            Type the participant code to confirm
          </span>
          <input className="ema-input" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={participant?.access_code} autoFocus />
        </label>
        <label style={{ display: 'block', marginBottom: 'var(--space-4)' }}>
          <span style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 600, marginBottom: 'var(--space-1)' }}>
            Reason for the erasure log (optional, no personal details)
          </span>
          <input className="ema-input" value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
          <button type="button" className="btn" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy || !typed.trim()}>
            <Trash2 size={15} aria-hidden="true" />
            <span>{busy ? 'Erasing...' : 'Erase all data'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
