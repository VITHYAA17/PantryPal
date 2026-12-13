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
