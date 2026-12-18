import { expect, test } from 'vitest';
import { startApp } from './helpers.js';

test('the health check answers 200', async () => {
  const api = await startApp();
  expect(await api.request('GET', '/health')).toEqual({ status: 200, body: { ok: true } });
  expect((await api.request('GET', '/nope', { key: 'home-key' })).status).toBe(404);
});
