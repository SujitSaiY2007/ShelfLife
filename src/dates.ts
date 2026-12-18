// Calendar dates as YYYY-MM-DD strings, in UTC.

const DAY_MS = 86_400_000;

/** Day number (days since 1970-01-01) of a real YYYY-MM-DD date, or undefined. */
export function dayNumber(text: unknown): number | undefined {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return undefined;
  const ms = Date.parse(`${text}T00:00:00Z`);
  // Date.parse rolls 2026-02-30 over to March, so check the date round-trips.
  if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== text) return undefined;
  return ms / DAY_MS;
}

/** Today's day number in UTC. */
export function today(now: Date): number {
  return Math.floor(now.getTime() / DAY_MS);
}
