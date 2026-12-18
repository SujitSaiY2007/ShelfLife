import { expect, test } from 'vitest';
import { HOME, startApp } from './helpers.js';

const milk = { name: 'Milk', quantity: 2, expiresOn: '2026-12-24' };

async function post(body: unknown) {
  const api = await startApp();
  const res = await api.request('POST', '/items', { key: HOME, body });
  return { status: res.status, error: res.body.error as string | undefined, body: res.body };
}

test('REQ-2.2 a name that is empty or over 60 characters after trimming is refused', async () => {
  const error = { status: 400, error: 'Name must be 1 to 60 characters' };
  for (const name of ['', '   ', 'x'.repeat(61), undefined, 42]) {
    expect(await post({ ...milk, name }), JSON.stringify(name)).toMatchObject(error);
  }
  expect(await post({ ...milk, name: 'x'.repeat(60) })).toMatchObject({ status: 201 });
  expect(await post({ ...milk, name: `  ${'y'.repeat(60)}  ` })).toMatchObject({ status: 201, body: { name: 'y'.repeat(60) } });
  expect(await post({ ...milk, name: 'A' })).toMatchObject({ status: 201 });
});

test('REQ-2.3 a quantity that is not a whole number from 1 to 99 is refused', async () => {
  const error = { status: 400, error: 'Quantity must be a whole number from 1 to 99' };
  for (const quantity of [0, -1, 100, 1.5, '2', null]) {
    expect(await post({ ...milk, quantity }), JSON.stringify(quantity)).toMatchObject(error);
  }
  expect(await post({ ...milk, quantity: 1 })).toMatchObject({ status: 201, body: { quantity: 1 } });
  expect(await post({ ...milk, quantity: 99 })).toMatchObject({ status: 201, body: { quantity: 99 } });
});

test('REQ-2.4 an expiry date that is not a real YYYY-MM-DD date is refused', async () => {
  const error = { status: 400, error: 'Expiry date must be a real date (YYYY-MM-DD)' };
  for (const expiresOn of ['2026-02-30', '2026-13-01', '24-12-2026', '2026-12-24T00:00', ' 2026-12-24', 'soon', 20261224, undefined]) {
    expect(await post({ ...milk, expiresOn }), JSON.stringify(expiresOn)).toMatchObject(error);
  }
  expect(await post({ ...milk, expiresOn: '2028-02-29' })).toMatchObject({ status: 201, body: { expiresOn: '2028-02-29' } });
});

test('REQ-2.5 an expiry date more than 1095 days after today is refused', async () => {
  // Today is 2026-12-18 in the tests; 1095 days later is 2029-12-17.
  expect(await post({ ...milk, expiresOn: '2029-12-18' })).toMatchObject({ status: 400, error: 'Expiry date is too far ahead' });
  expect(await post({ ...milk, expiresOn: '2029-12-17' })).toMatchObject({ status: 201 });
  expect(await post({ ...milk, expiresOn: '2020-01-01' })).toMatchObject({ status: 201 });
});

test('REQ-2.6 a pantry with 200 items refuses a new one with 409', async () => {
  const api = await startApp();
  for (let i = 0; i < 200; i++) {
    expect((await api.request('POST', '/items', { key: HOME, body: milk })).status).toBe(201);
  }
  expect(await api.request('POST', '/items', { key: HOME, body: milk })).toMatchObject({ status: 409, body: { error: 'Pantry is full' } });
  expect((await api.request('GET', '/items', { key: HOME })).body).toHaveLength(200);
  expect((await api.request('POST', '/items', { key: 'neighbour-key', body: milk })).status).toBe(201);
});
