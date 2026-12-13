import { Router } from 'express';
import mongoose from 'mongoose';
import PantryItem, { CATEGORIES } from '../models/PantryItem.js';
import { getItemStatus } from '../utils/itemStatus.js';
import { validateItem } from '../validation/items.js';

const router = Router();

function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

router.get('/', async (req, res) => {
  const { search = '', category, status } = req.query;
  if (typeof search !== 'string' || search.length > 100) {
    return res.status(400).json({ error: 'Search must be a string of at most 100 characters.' });
  }
  if (category !== undefined && (
    typeof category !== 'string' ||
    (category !== 'All categories' && !CATEGORIES.includes(category))
  )) {
    return res.status(400).json({ error: 'Invalid pantry category.' });
  }
  if (status !== undefined && !['all', 'fresh', 'expiring', 'expired'].includes(status)) {
    return res.status(400).json({ error: 'Invalid pantry status.' });
  }

  const filter = {};

  if (category && category !== 'All categories') filter.category = category;
  const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (escapedSearch) filter.name = { $regex: escapedSearch, $options: 'i' };

  const items = await PantryItem.find(filter).sort({ expiryDate: 1, name: 1 }).lean();
  const filtered = status && status !== 'all'
    ? items.filter((item) => getItemStatus(item.expiryDate) === status)
    : items;

  res.json({ items: filtered });
});

router.post('/', async (req, res) => {
  const result = validateItem(req.body);
  if (!result.success) {
    return res.status(400).json({
      error: 'Please check the item details.',
      details: result.error.issues.map(({ path, message }) => ({ field: path.join('.'), message }))
    });
  }

  const item = await PantryItem.create(result.data);
  return res.status(201).json({ item });
});

router.patch('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: 'Invalid item ID.' });

  const result = validateItem(req.body);
  if (!result.success) {
    return res.status(400).json({
      error: 'Please check the item details.',
      details: result.error.issues.map(({ path, message }) => ({ field: path.join('.'), message }))
    });
  }

  const item = await PantryItem.findByIdAndUpdate(req.params.id, result.data, {
    new: true,
    runValidators: true
  });
  if (!item) return res.status(404).json({ error: 'Pantry item not found.' });
  return res.json({ item });
});

router.delete('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: 'Invalid item ID.' });

  const item = await PantryItem.findByIdAndDelete(req.params.id);
  if (!item) return res.status(404).json({ error: 'Pantry item not found.' });
  return res.status(204).end();
});

export default router;
