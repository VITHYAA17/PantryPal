import mongoose from 'mongoose';

export const CATEGORIES = [
  'Produce',
  'Dairy',
  'Meat & Seafood',
  'Bakery',
  'Pantry',
  'Frozen',
  'Other'
];

const pantryItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    category: { type: String, required: true, enum: CATEGORIES },
    quantity: { type: Number, required: true, min: 0.01 },
    unit: { type: String, required: true, trim: true, maxlength: 20 },
    expiryDate: { type: String, required: true },
    notes: { type: String, trim: true, maxlength: 240, default: '' }
  },
  { timestamps: true }
);

pantryItemSchema.index({ expiryDate: 1 });

export default mongoose.model('PantryItem', pantryItemSchema);
