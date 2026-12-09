// Turns stored codes and template tokens into text a researcher can read.
// No imports, so scripts/tests can load it.

const ACTION_LABELS: Record<string, string> = {
  'study.published': 'Study published',
  'participant.archived': 'Participant archived',
  'participant.reactivated': 'Participant reactivated',
  'schedule.updated': 'Scheduled send updated',
  'survey.test_on_me': 'Test survey sent to yourself',
};

/** Older entries are stored as codes ("study.published"), newer ones as sentences. */
export function describeAction(action: string): string {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action];
  if (!/^[a-z0-9_]+(\.[a-z0-9_]+)+$/.test(action)) return action;
  const words = action.replace(/[._]+/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The participant app replaces {{q3}} with the answer to question 3. */
export function describePipedText(text: string): string {
  return text.replace(/\{\{\s*q(\d+)\s*\}\}/gi, '[answer to Q$1]');
}

/** An answer as a number, or null when it is blank or not a number (Number(null) and Number('') are 0). */
export function numericAnswer(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}
