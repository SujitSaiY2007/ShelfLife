import { expect, test } from 'vitest';
import { HOME, startApp } from './helpers.js';

test('the health check answers 200 to GET only', async () => {
  const api = await startApp();
  expect(await api.request('GET', '/health')).toEqual({ status: 200, body: { ok: true }, type: 'application/json' });
  expect(await api.request('POST', '/health', { key: HOME })).toMatchObject({ status: 404, body: { error: 'Not found' } });
});

test('unknown routes and methods answer 404 "Not found"', async () => {
  const api = await startApp();
  for (const [method, path] of [
    ['GET', '/nope'],
    ['PUT', '/items'],
    ['DELETE', '/items'],
    ['POST', '/items/1'],
    ['PUT', '/items/1'],
    ['GET', '/x/items/1'],
    ['GET', '/items/1/extra'],
  ]) {
    expect(await api.request(method, path, { key: HOME }), `${method} ${path}`).toMatchObject({ status: 404, body: { error: 'Not found' } });
  }
});

test('a body that is not JSON answers 400, and a crash answers 500', async () => {
  const api = await startApp();
  expect(await api.request('POST', '/items', { key: HOME, raw: '{oops' })).toMatchObject({ status: 400, body: { error: 'Body must be JSON' } });
  expect(await api.request('POST', '/items', { key: HOME, raw: '' })).toMatchObject({ status: 400, body: { error: 'Body must be JSON' } });
  expect(await api.request('POST', '/items', { key: HOME, raw: 'null' })).toMatchObject({ status: 500, body: { error: 'Internal error' } });
});
