import { z } from 'zod';
import { CATEGORIES } from '../models/PantryItem.js';

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expiry date must use YYYY-MM-DD format')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
  }, 'Expiry date must be a real calendar date');

export const itemSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  category: z.enum(CATEGORIES),
  quantity: z.coerce.number().positive('Quantity must be greater than zero').max(100_000),
  unit: z.string().trim().min(1, 'Unit is required').max(20),
  expiryDate: dateSchema,
  notes: z.string().trim().max(240).optional().default('')
});

export function validateItem(input) {
  return itemSchema.safeParse(input);
}
