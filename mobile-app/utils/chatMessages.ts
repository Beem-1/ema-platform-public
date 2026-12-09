type Message = { id: string; created_at: string };

/** Adds refetched messages to the list on screen; returns the same array when nothing is new. */
export function mergeMessages<T extends Message>(current: T[], incoming: T[]): T[] {
  const known = new Set(current.map((m) => m.id));
  const added = incoming.filter((m) => !known.has(m.id));
  if (added.length === 0) return current;
  return [...current, ...added].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
}
