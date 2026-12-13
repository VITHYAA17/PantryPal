import mongoose from 'mongoose';
import app from './app.js';
import { config } from './config.js';

if (!config.mongoUri) {
  console.error('MONGODB_URI is required. Copy server/.env.example to server/.env and configure it.');
  process.exit(1);
}

try {
  await mongoose.connect(config.mongoUri);
  app.listen(config.port, () => {
    console.log(`PantryPal API listening on http://localhost:${config.port}`);
  });
} catch (error) {
  console.error('Could not connect to MongoDB:', error.message);
  process.exit(1);
}
