// Checks a posted item before it is stored (REQ-2.2 to REQ-2.5).
import { dayNumber, today } from './dates.js';
import { HttpError } from './http.js';
import type { NewItem } from './pantry.js';

export const MAX_NAME = 60;
export const MAX_QUANTITY = 99;
export const MAX_DAYS_AHEAD = 1095;

export function validateItem(body: unknown, now: Date): NewItem {
  const input = (body ?? {}) as Record<string, unknown>;
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (name.length < 1 || name.length > MAX_NAME) throw new HttpError(400, `Name must be 1 to ${MAX_NAME} characters`);

  const quantity = input.quantity;
  if (!Number.isInteger(quantity) || (quantity as number) < 1 || (quantity as number) > MAX_QUANTITY) {
    throw new HttpError(400, `Quantity must be a whole number from 1 to ${MAX_QUANTITY}`);
  }

  const day = dayNumber(input.expiresOn);
  if (day === undefined) throw new HttpError(400, 'Expiry date must be a real date (YYYY-MM-DD)');
  if (day - today(now) > MAX_DAYS_AHEAD) throw new HttpError(400, 'Expiry date is too far ahead');

  return { name, quantity: quantity as number, expiresOn: input.expiresOn as string };
}
