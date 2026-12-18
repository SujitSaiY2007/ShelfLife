// The ShelfLife HTTP API. Routes are added requirement by requirement (see requirements.md).
import { createServer, type Server } from 'node:http';
import { pantryFor, parseKeys } from './auth.js';
import { HttpError, readJson, send } from './http.js';
import { PantryStore } from './pantry.js';
import { expiringWithin, parseDays, statusOf } from './expiry.js';
import type { Item } from './pantry.js';
import { validateItem } from './validate.js';

export interface AppOptions {
  /** Current time. Tests pass a fixed clock. */
  now?: () => Date;
  /** API keys as "key:pantry" pairs, comma-separated. Defaults to SHELFLIFE_KEYS. */
  keys?: string;
}

export function createApp(options: AppOptions = {}): Server {
  const now = options.now ?? (() => new Date());
  const keys = parseKeys(options.keys ?? process.env.SHELFLIFE_KEYS);
  const store = new PantryStore();
  const withStatus = (item: Item) => ({ ...item, status: statusOf(item, now()) });

  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      const path = url.pathname;
      if (req.method === 'GET' && path === '/health') return send(res, 200, { ok: true });

      const pantry = pantryFor(keys, req.headers['x-api-key']);
      if (path === '/items' && req.method === 'POST') {
        return send(res, 201, withStatus(store.add(pantry, validateItem(await readJson(req), now()))));
      }
      if (path === '/items' && req.method === 'GET') return send(res, 200, store.list(pantry).map(withStatus));
      if (path === '/items/expiring' && req.method === 'GET') {
        const days = parseDays(url.searchParams.get('days') ?? '3');
        if (days === undefined) throw new HttpError(400, 'days must be a whole number from 0 to 30');
        return send(res, 200, expiringWithin(store.list(pantry), days, now()).map(withStatus));
      }

      const use = /^\/items\/([^/]+)\/use$/.exec(path);
      if (use && req.method === 'POST') {
        const body = (await readJson(req)) as { amount?: unknown } | null;
        const left = store.use(pantry, use[1], body?.amount);
        return left ? send(res, 200, withStatus(left)) : send(res, 204);
      }

      const match = /^\/items\/([^/]+)$/.exec(path);
      if (match && req.method === 'GET') return send(res, 200, withStatus(store.get(pantry, match[1])));
      if (match && req.method === 'DELETE') {
        store.remove(pantry, match[1]);
        return send(res, 204);
      }
      throw new HttpError(404, 'Not found');
    } catch (err) {
      if (err instanceof HttpError) return send(res, err.status, { error: err.message });
      return send(res, 500, { error: 'Internal error' });
    }
  });
}
