// Starts the app on a free port and gives each test a small fetch client.
import type { AddressInfo } from 'node:net';
import { afterEach } from 'vitest';
import { createApp, type AppOptions } from '../src/app.js';

const servers: { close: () => void }[] = [];
afterEach(() => {
  while (servers.length) servers.pop()!.close();
});

export interface Client {
  request(method: string, path: string, options?: { key?: string; body?: unknown; raw?: string }): Promise<{ status: number; body: any; type: string | null }>;
}

/** Tests run on a fixed day, so expiry dates are stable. */
export const TODAY = '2026-12-18';
export const HOME = 'home-key';
export const NEIGHBOUR = 'neighbour-key';
export const KEYS = `${HOME}:home,${NEIGHBOUR}:neighbour`;

export async function startApp(options: AppOptions = {}): Promise<Client> {
  const server = createApp({ keys: KEYS, now: () => new Date(`${TODAY}T15:30:00Z`), ...options });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  servers.push(server);
  const { port } = server.address() as AddressInfo;
  return {
    async request(method, path, { key, body, raw }: { key?: string; body?: unknown; raw?: string } = {}) {
      const headers: Record<string, string> = {};
      if (key !== undefined) headers['x-api-key'] = key;
      if (body !== undefined) headers['content-type'] = 'application/json';
      const res = await fetch(`http://127.0.0.1:${port}${path}`, {
        method,
        headers,
        body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
      });
      const text = await res.text();
      return { status: res.status, body: text ? JSON.parse(text) : undefined, type: res.headers.get('content-type') };
    },
  };
}
