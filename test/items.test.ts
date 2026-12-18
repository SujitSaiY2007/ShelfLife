import { expect, test } from 'vitest';
import { HOME, startApp } from './helpers.js';

const milk = { name: 'Milk', quantity: 2, expiresOn: '2026-12-24' };

test('REQ-2.1 a valid item is stored and answered with 201 and a new id', async () => {
  const api = await startApp();
  const first = await api.request('POST', '/items', { key: HOME, body: milk });
  expect(first.status).toBe(201);
  expect(first.body).toMatchObject(milk);
  const second = await api.request('POST', '/items', { key: HOME, body: { ...milk, name: 'Bread' } });
  expect(Number(second.body.id)).toBeGreaterThan(Number(first.body.id));
  expect(Number(first.body.id)).toBeGreaterThan(0);
  expect((await api.request('GET', `/items/${first.body.id}`, { key: HOME })).body).toEqual(first.body);
});

test('REQ-2.7 a deleted item answers 204 and is no longer listed', async () => {
  const api = await startApp();
  const milkItem = await api.request('POST', '/items', { key: HOME, body: milk });
  const bread = await api.request('POST', '/items', { key: HOME, body: { ...milk, name: 'Bread' } });
  expect(await api.request('DELETE', `/items/${milkItem.body.id}`, { key: HOME })).toMatchObject({ status: 204, body: undefined });
  expect((await api.request('GET', '/items', { key: HOME })).body).toEqual([bread.body]);
  expect((await api.request('GET', `/items/${milkItem.body.id}`, { key: HOME })).body).toEqual({ error: 'Item not found' });
  expect((await api.request('DELETE', '/items/abc', { key: HOME })).body).toEqual({ error: 'Item not found' });
});
