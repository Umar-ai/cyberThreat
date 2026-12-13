import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import scanRoutes from './routes/scans.js';

export const app = express();
app.use(helmet());
app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] }));
app.use(express.json({ limit: '50kb' }));

const limiter = (limit) => rateLimit({ windowMs: 15 * 60 * 1000, limit, message: { error: 'Too many requests. Try again in a few minutes.' } });
app.use(['/api/auth/login', '/api/auth/register'], limiter(30));
app.use('/api', limiter(600));
app.use('/api/auth', authRoutes);
app.use('/api/scans', scanRoutes);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

// After "npm run build" the server also serves the React app.
const dist = fileURLToPath(new URL('../../client/dist', import.meta.url));
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('/{*path}', (_req, res) => res.sendFile('index.html', { root: dist }));
}

app.use((err, _req, res, _next) => {
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'File is too large. The limit is 5 MB.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'That input is too large.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});
