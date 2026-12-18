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
