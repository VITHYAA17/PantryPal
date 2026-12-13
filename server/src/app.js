import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import itemRoutes from './routes/items.js';

const app = express();

app.use(cors({ origin: config.clientOrigin }));
app.use(express.json({ limit: '20kb' }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/items', itemRoutes);

app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }));

app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ error: 'The submitted item is invalid.' });
  }

  console.error(error);
  const status = error.status >= 400 && error.status < 600 ? error.status : 500;
  return res.status(status).json({
    error: status === 500 ? 'Something went wrong. Please try again.' : error.message
  });
});

export default app;
