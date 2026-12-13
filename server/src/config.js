import dotenv from 'dotenv';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

export const config = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: (process.env.MONGO_URI || '').trim(),
  jwtSecret: process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex'),
};
