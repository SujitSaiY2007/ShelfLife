import { expect, test } from 'vitest';
import { HOME, startApp } from './helpers.js';

async function setup(quantity = 5) {
  const api = await startApp();
  const item = (await api.request('POST', '/items', { key: HOME, body: { name: 'Eggs', quantity, expiresOn: '2026-12-24' } })).body;
  const use = (amount: unknown) => api.request('POST', `/items/${item.id}/use`, { key: HOME, body: { amount } });
  const quantityNow = async () => (await api.request('GET', `/items/${item.id}`, { key: HOME })).body.quantity;
  return { api, item, use, quantityNow };
}

test('REQ-4.1 using some of an item lowers its quantity by that amount', async () => {
  const { use, quantityNow } = await setup(5);
  expect(await use(2)).toMatchObject({ status: 200, body: { name: 'Eggs', quantity: 3 } });
  expect(await quantityNow()).toBe(3);
  expect(await use(1)).toMatchObject({ status: 200, body: { quantity: 2 } });
  expect(await quantityNow()).toBe(2);
});

test('REQ-4.2 using all that is left removes the item', async () => {
  const { api, use, item } = await setup(2);
  expect(await use(2)).toMatchObject({ status: 204, body: undefined });
  expect((await api.request('GET', `/items/${item.id}`, { key: HOME })).status).toBe(404);
  expect((await api.request('GET', '/items', { key: HOME })).body).toEqual([]);
});

test('REQ-4.3 an amount over what is left or under 1 answers 400 and changes nothing', async () => {
  const { use, quantityNow } = await setup(3);
  for (const amount of [4, 0, -1, 1.5, '1', null, undefined]) {
    expect(await use(amount), JSON.stringify(amount)).toMatchObject({
      status: 400,
      body: { error: 'Amount must be a whole number from 1 to 3' },
    });
    expect(await quantityNow()).toBe(3);
  }
  expect((await use(1)).status).toBe(200);
  expect(await quantityNow()).toBe(2);
});

test('REQ-4.1 REQ-4.2 REQ-4.3 the use route answers only POST /items/:id/use', async () => {
  const { api, item, quantityNow } = await setup(5);
  const body = { amount: 1 };
  for (const [method, path] of [
    ['GET', `/items/${item.id}/use`],
    ['PUT', `/items/${item.id}/use`],
    ['POST', `/x/items/${item.id}/use`],
    ['POST', `/items/${item.id}/use/more`],
    ['POST', `/items/${item.id}/usage`],
    ['POST', '/items//use'],
  ]) {
    expect(await api.request(method, path, { key: HOME, body: method === 'GET' ? undefined : body }), `${method} ${path}`).toMatchObject({ status: 404 });
  }
  expect(await quantityNow()).toBe(5);
  expect((await api.request('POST', `/items/${item.id}/use`, { key: 'neighbour-key', body })).status).toBe(404);
  expect(await quantityNow()).toBe(5);
});

test('REQ-4.1 REQ-4.2 REQ-4.3 ids with more than one digit work too', async () => {
  const { api, use } = await setup(5);
  let last = { id: '1' };
  for (let i = 0; i < 10; i++) last = (await api.request('POST', '/items', { key: HOME, body: { name: 'Tin', quantity: 2, expiresOn: '2026-12-24' } })).body;
  expect(Number(last.id)).toBeGreaterThan(9);
  const useLast = (amount: unknown) => api.request('POST', `/items/${last.id}/use`, { key: HOME, body: { amount } });
  expect(await useLast(3)).toMatchObject({ status: 400 });
  expect(await useLast(1)).toMatchObject({ status: 200, body: { id: last.id, quantity: 1 } });
  expect(await useLast(1)).toMatchObject({ status: 204 });
  expect((await api.request('GET', `/items/${last.id}`, { key: HOME })).status).toBe(404);
  expect((await use(1)).status).toBe(200);
});
