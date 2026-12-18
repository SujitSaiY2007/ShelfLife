// The ShelfLife HTTP API. Routes are added requirement by requirement (see requirements.md).
import { createServer, type Server } from 'node:http';
import { HttpError, send } from './http.js';

export interface AppOptions {
  /** Current time. Tests pass a fixed clock. */
  now?: () => Date;
}

export function createApp(options: AppOptions = {}): Server {
  const now = options.now ?? (() => new Date());
  void now;

  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true });
      throw new HttpError(404, 'Not found');
    } catch (err) {
      if (err instanceof HttpError) return send(res, err.status, { error: err.message });
      return send(res, 500, { error: 'Internal error' });
    }
  });
}
