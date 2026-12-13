import test from 'node:test';
import assert from 'node:assert/strict';
import { getItemStatus } from '../src/utils/itemStatus.js';
import { validateItem } from '../src/validation/items.js';

const validItem = {
  name: 'Oat milk',
  category: 'Dairy',
  quantity: '2',
  unit: 'cartons',
  expiryDate: '2027-01-03',
  notes: 'Opened one'
};

test('validates and normalizes a pantry item', () => {
  const result = validateItem(validItem);
  assert.equal(result.success, true);
  assert.equal(result.data.quantity, 2);
  assert.equal(result.data.name, 'Oat milk');
});

test('rejects invalid quantities, categories, and impossible dates', () => {
  const result = validateItem({
    ...validItem,
    quantity: 0,
    category: 'Unknown',
    expiryDate: '2027-02-30'
  });
  assert.equal(result.success, false);
  assert.ok(result.error.issues.length >= 3);
});

test('classifies items by expiry date, including the seven-day boundary', () => {
  const today = new Date('2026-12-13T12:00:00Z');
  assert.equal(getItemStatus('2026-12-12', today), 'expired');
  assert.equal(getItemStatus('2026-12-13', today), 'expiring');
  assert.equal(getItemStatus('2026-12-20', today), 'expiring');
  assert.equal(getItemStatus('2026-12-21', today), 'fresh');
});
