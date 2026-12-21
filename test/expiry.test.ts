import { expect, test } from 'vitest';
import { HOME, NEIGHBOUR, TODAY, startApp, type Client } from './helpers.js';

// Today is 2026-12-18 in the tests.
const day = (offset: number) => new Date(Date.parse(`${TODAY}T00:00:00Z`) + offset * 86_400_000).toISOString().slice(0, 10);

async function add(api: Client, name: string, offset: number, key = HOME) {
  const res = await api.request('POST', '/items', { key, body: { name, quantity: 1, expiresOn: day(offset) } });
  expect(res.status).toBe(201);
  return res.body as { id: string; status: string };
}

const statusOfOffset = async (offset: number) => {
  const api = await startApp();
  const item = await add(api, 'Milk', offset);
  expect((await api.request('GET', `/items/${item.id}`, { key: HOME })).body.status).toBe(item.status);
  return item.status;
};

test('REQ-3.1 an item that expired before today is "expired"', async () => {
  expect(await statusOfOffset(-1)).toBe('expired');
  expect(await statusOfOffset(-400)).toBe('expired');
  expect(await statusOfOffset(0)).not.toBe('expired');
});

test('REQ-3.2 an item that expires today or within 3 days is "expiring"', async () => {
  expect(await statusOfOffset(0)).toBe('expiring');
  expect(await statusOfOffset(1)).toBe('expiring');
  expect(await statusOfOffset(3)).toBe('expiring');
  expect(await statusOfOffset(-1)).not.toBe('expiring');
  expect(await statusOfOffset(4)).not.toBe('expiring');
});

test('REQ-3.3 an item that expires more than 3 days ahead is "fresh"', async () => {
  expect(await statusOfOffset(4)).toBe('fresh');
  expect(await statusOfOffset(300)).toBe('fresh');
  expect(await statusOfOffset(3)).not.toBe('fresh');
});

test('REQ-3.4 the expiring list shows today to `days` ahead, soonest first', async () => {
  const api = await startApp();
  const later = await add(api, 'Later', 5);
  const today = await add(api, 'Today', 0);
  await add(api, 'Past', -1);
  await add(api, 'Far', 6);
  const soon = await add(api, 'Soon', 2);
  const neighbours = await add(api, 'Neighbours', 1, NEIGHBOUR);
  const names = async (query: string) => (await api.request('GET', `/items/expiring${query}`, { key: HOME })).body.map((i: { name: string }) => i.name);
  expect(await names('?days=5')).toEqual(['Today', 'Soon', 'Later']);
  expect(await names('?days=0')).toEqual(['Today']);
  expect(await names('?days=1')).toEqual(['Today']);
  expect(await names('?days=30')).toEqual(['Today', 'Soon', 'Later', 'Far']);
  expect(await names('')).toEqual(['Today', 'Soon']); // days defaults to 3
  expect([today.id, soon.id, later.id, neighbours.id].length).toBe(4);
  const tied = await startApp();
  const second = await add(tied, 'Second', 1);
  const first = await add(tied, 'First', 1);
  const body = (await tied.request('GET', '/items/expiring?days=1', { key: HOME })).body;
  expect(body.map((i: { id: string }) => i.id)).toEqual([second.id, first.id]);
  expect(body[0]).toMatchObject({ name: 'Second', status: 'expiring' });
});

test('REQ-3.5 `days` outside 0 to 30 or not a whole number answers 400', async () => {
  const api = await startApp();
  await add(api, 'Milk', 1);
  for (const days of ['-1', '31', '1.5', 'abc', '', '1e1', '+2', '0x2']) {
    expect(await api.request('GET', `/items/expiring?days=${days}`, { key: HOME }), days).toMatchObject({
      status: 400,
      body: { error: 'days must be a whole number from 0 to 30' },
    });
  }
  expect((await api.request('GET', '/items/expiring?days=30', { key: HOME })).status).toBe(200);
  expect((await api.request('GET', '/items/expiring?days=0', { key: HOME })).status).toBe(200);
});

test('REQ-3.4 REQ-3.5 the expiring list answers only GET /items/expiring', async () => {
  const api = await startApp();
  await add(api, 'Milk', 1);
  for (const [method, path] of [
    ['POST', '/items/expiring?days=5'],
    ['PUT', '/items/expiring?days=5'],
    ['DELETE', '/items/expiring?days=5'],
    ['PUT', '/items?days=5'],
    ['GET', '/items/expiring/more?days=5'],
    ['GET', '/expiring?days=5'],
  ]) {
    expect(await api.request(method, path, { key: HOME }), `${method} ${path}`).toMatchObject({ status: 404 });
  }
});
