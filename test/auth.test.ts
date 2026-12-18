import { expect, test } from 'vitest';
import { parseKeys } from '../src/auth.js';
import { HOME, NEIGHBOUR, startApp } from './helpers.js';

const milk = { name: 'Milk', quantity: 2, expiresOn: '2026-12-24' };

test('REQ-1.1 a request with no key or an unknown key gets 401 and changes nothing', async () => {
  const api = await startApp();
  expect(await api.request('POST', '/items', { body: milk })).toMatchObject({ status: 401, body: { error: 'Missing or unknown API key' } });
  expect((await api.request('POST', '/items', { key: 'stolen-key', body: milk })).status).toBe(401);
  expect((await api.request('GET', '/items', { key: 'stolen-key' })).status).toBe(401);
  expect((await api.request('GET', '/items', { key: HOME })).body).toEqual([]);
});

test('REQ-1.1 only well-formed key:pantry pairs become keys', () => {
  expect(parseKeys(' a : home , broken, :nopantry, nokey: ,b:shop')).toEqual(new Map([['a', 'home'], ['b', 'shop']]));
  expect(parseKeys(undefined)).toEqual(new Map());
});

test('REQ-1.2 a valid key only sees and changes its own pantry', async () => {
  const api = await startApp();
  const mine = await api.request('POST', '/items', { key: HOME, body: milk });
  await api.request('POST', '/items', { key: NEIGHBOUR, body: { ...milk, name: 'Eggs' } });
  const home = await api.request('GET', '/items', { key: HOME });
  expect(home.body).toEqual([mine.body]);
  const neighbour = await api.request('GET', '/items', { key: NEIGHBOUR });
  expect(neighbour.body.map((i: { name: string }) => i.name)).toEqual(['Eggs']);
});

test("REQ-1.3 another pantry's item id answers 404", async () => {
  const api = await startApp();
  const mine = await api.request('POST', '/items', { key: HOME, body: milk });
  const id = mine.body.id;
  expect(await api.request('GET', `/items/${id}`, { key: NEIGHBOUR })).toMatchObject({ status: 404, body: { error: 'Item not found' } });
  expect((await api.request('DELETE', `/items/${id}`, { key: NEIGHBOUR })).status).toBe(404);
  expect((await api.request('GET', `/items/${id}`, { key: HOME })).status).toBe(200);
});
