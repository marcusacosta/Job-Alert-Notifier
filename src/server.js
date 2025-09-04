import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { router as api } from './routes/index.js';
import { initDatabase } from './lib/storage.js';

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(express.json());

app.use('/api', api);
app.get('/health', (_req, res) => res.json({ ok: true }));

const port = process.env.PORT || 4001;

// Initialize database and start server
async function startServer() {
  try {
    await initDatabase();
    app.listen(port, () => console.log(`[stub] Job Alerts API listening on :${port}`));
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
