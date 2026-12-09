export interface ConversationMessage {
  participant_id: string;
  sender_type: string;
  text?: string;
  content?: string;
  is_read?: boolean;
  created_at: string;
}

export interface Conversation<P> {
  participant: P;
  preview: string;
  lastAt: string | null;
  unread: number;
}

/** One row per participant: waiting for a reply first, then by latest activity. */
export function summarizeConversations<P extends { id: string }>(
  participants: P[],
  messages: ConversationMessage[]
): Conversation<P>[] {
  const rows = participants.map((participant) => {
    let last: ConversationMessage | null = null;
    let unread = 0;
    for (const m of messages) {
      if (m.participant_id !== participant.id) continue;
      if (!last || Date.parse(m.created_at) > Date.parse(last.created_at)) last = m;
      if (m.sender_type === 'participant' && m.is_read === false) unread++;
    }
    const body = last ? last.text || last.content || '' : '';
    return {
      participant,
      preview: last?.sender_type === 'researcher' ? `You: ${body}` : body,
      lastAt: last?.created_at ?? null,
      unread,
    };
  });
  const time = (value: string | null) => (value ? Date.parse(value) : 0);
  return rows.sort((a, b) => Number(b.unread > 0) - Number(a.unread > 0) || time(b.lastAt) - time(a.lastAt));
}
