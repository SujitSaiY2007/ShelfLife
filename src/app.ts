// The ShelfLife HTTP API. Routes are added requirement by requirement (see requirements.md).
import { createServer, type Server } from 'node:http';
import { pantryFor, parseKeys } from './auth.js';
import { HttpError, readJson, send } from './http.js';
import { PantryStore } from './pantry.js';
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

  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      const path = url.pathname;
      if (req.method === 'GET' && path === '/health') return send(res, 200, { ok: true });

      const pantry = pantryFor(keys, req.headers['x-api-key']);
      if (path === '/items' && req.method === 'POST') {
        return send(res, 201, store.add(pantry, validateItem(await readJson(req), now())));
      }
      if (path === '/items' && req.method === 'GET') return send(res, 200, store.list(pantry));

      const match = /^\/items\/([^/]+)$/.exec(path);
      if (match && req.method === 'GET') return send(res, 200, store.get(pantry, match[1]));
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
