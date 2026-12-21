// How close an item is to going off (REQ-3).
import { dayNumber, today } from './dates.js';
import type { Item, Status } from './pantry.js';

export const EXPIRING_DAYS = 3;
export const MAX_WINDOW_DAYS = 30;

/** Whole days from today until the item expires. Negative once it has expired. */
export function daysLeft(item: Item, now: Date): number {
  return (dayNumber(item.expiresOn) as number) - today(now);
}

export function statusOf(item: Item, now: Date): Status {
  const left = daysLeft(item, now);
  if (left < 0) return 'expired';
  if (left <= EXPIRING_DAYS) return 'expiring';
  return 'fresh';
}

/** Items expiring from today to `days` ahead, soonest first. Expired items are not listed. */
export function expiringWithin(items: Item[], days: number, now: Date): Item[] {
  return items
    .filter((item) => {
      const left = daysLeft(item, now);
      return left >= 0 && left <= days;
    })
    .sort((a, b) => daysLeft(a, now) - daysLeft(b, now)); // stable: items on the same day stay in the order they were added
}

/** The `days` query value, or undefined when it is not a whole number from 0 to 30. */
export function parseDays(text: string): number | undefined {
  if (!/^\d+$/.test(text)) return undefined;
  const days = Number(text);
  return days <= MAX_WINDOW_DAYS ? days : undefined;
}
