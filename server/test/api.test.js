import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import app from '../src/app.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('health and API validation errors use predictable response shapes', async () => {
  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok' });

  const invalidItem = await fetch(`${baseUrl}/api/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'x', category: 'Not a category' })
  });
  assert.equal(invalidItem.status, 400);
  const invalidItemBody = await invalidItem.json();
  assert.equal(invalidItemBody.error, 'Please check the item details.');
  assert.ok(invalidItemBody.details.length > 0);

  const invalidFilter = await fetch(`${baseUrl}/api/items?status=unexpected`);
  assert.equal(invalidFilter.status, 400);
  assert.deepEqual(await invalidFilter.json(), { error: 'Invalid pantry status.' });

  const missingRoute = await fetch(`${baseUrl}/not-found`);
  assert.equal(missingRoute.status, 404);
  assert.deepEqual(await missingRoute.json(), { error: 'Route not found.' });
});

test('POST /api/items with malformed JSON body returns 400 with JSON error', async () => {
  const res = await fetch(`${baseUrl}/api/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{invalid json'
  });
  assert.equal(res.status, 400);
  const body = await res.text();
  assert.equal(body, JSON.stringify({ error: 'Request body must be valid JSON.' }));
});

test('POST /api/items with empty body returns field-level details for all required fields', async () => {
  const res = await fetch(`${baseUrl}/api/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });
  assert.equal(res.status, 400);
  const body = await res.text();
  assert.ok(body.includes('name'), body);
  assert.ok(body.includes('category'), body);
  assert.ok(body.includes('quantity'), body);
  assert.ok(body.includes('unit'), body);
  assert.ok(body.includes('expiryDate'), body);
});

test('GET /api/items?category=Unknown returns 400', async () => {
  const res = await fetch(`${baseUrl}/api/items?category=Unknown`);
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { error: 'Invalid pantry category.' });
});

test('GET /api/items?search longer than 100 chars returns 400', async () => {
  const res = await fetch(`${baseUrl}/api/items?search=${'a'.repeat(101)}`);
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { error: 'Search must be a string of at most 100 characters.' });
});

test('PATCH /api/items/:id validates payload before DB lookup (valid-format unknown id)', async () => {
  const res = await fetch(`${baseUrl}/api/items/507f1f77bcf86cd799439011`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'x',
      category: 'Produce',
      quantity: 1,
      unit: 'u',
      expiryDate: '2030-01-01'
    })
  });
  assert.equal(res.status, 400);
  const text = await res.text();
  assert.ok(text.includes('Name must be at least 2 characters'), text);
});
