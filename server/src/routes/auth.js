import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { auth } from '../middleware/auth.js';
import { config } from '../config.js';

const router = Router();
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email });
const session = (u) => ({ token: jwt.sign({ id: u._id }, config.jwtSecret, { expiresIn: '7d' }), user: publicUser(u) });
// Accept only strings, which blocks NoSQL injection such as {"$ne": null}.
const str = (v) => (typeof v === 'string' ? v.trim() : '');

router.post('/register', async (req, res) => {
  const name = str(req.body.name);
  const email = str(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!name || name.length > 60) return res.status(400).json({ error: 'Enter your name (up to 60 characters).' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  if (await User.exists({ email })) return res.status(409).json({ error: 'That email is already registered.' });
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 12) });
  res.status(201).json(session(user));
});

router.post('/login', async (req, res) => {
  const user = await User.findOne({ email: str(req.body.email).toLowerCase() }).select('+password');
  const ok = user && (await bcrypt.compare(String(req.body.password || ''), user.password));
  if (!ok) return res.status(401).json({ error: 'Email or password is incorrect.' });
  res.json(session(user));
});

router.get('/me', auth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ error: 'Account not found.' });
  res.json({ user: publicUser(user) });
});

export default router;
