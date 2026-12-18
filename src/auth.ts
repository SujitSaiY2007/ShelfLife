// API keys. Each key opens exactly one pantry (REQ-1).
import { HttpError } from './http.js';

/** Parses "key:pantry,key2:pantry2" into a key → pantry map. */
export function parseKeys(spec: string | undefined): Map<string, string> {
  const keys = new Map<string, string>();
  for (const pair of (spec ?? '').split(',')) {
    const [key, pantry] = pair.split(':').map((s) => s.trim());
    if (key && pantry) keys.set(key, pantry);
  }
  return keys;
}

export function pantryFor(keys: Map<string, string>, header: string | string[] | undefined): string {
  const key = Array.isArray(header) ? header[0] : header;
  const pantry = keys.get(key as string); // a missing header is undefined, which no key matches
  if (pantry === undefined) throw new HttpError(401, 'Missing or unknown API key');
  return pantry;
}
