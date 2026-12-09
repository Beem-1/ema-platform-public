/**
 * Extracts a clinic join code (e.g. ABC-1234) or anonymous participant ID
 * (e.g. ABCDE-FGHJK) out of a full pasted SMS or email message.
 */
export function extractStudyCode(raw: string): string {
  const text = String(raw || '').trim();
  if (!text) return '';
  const match = text.match(/\b([A-Za-z]{2,14}-\d{2,8}|P-[A-Za-z0-9]{4,10}|[A-Za-z0-9]{3,10}-[A-Za-z0-9]{3,10})\b/);
  if (match) return match[1].toUpperCase();
  return text.replace(/\s+/g, '').toUpperCase();
}

export function isPlausibleCode(code: string): boolean {
  const c = code.trim().toUpperCase();
  return c.length >= 5 && /^[A-Z0-9-]{5,28}$/.test(c);
}
