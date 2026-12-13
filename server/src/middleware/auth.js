import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export function auth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  try {
    req.userId = jwt.verify(token, config.jwtSecret).id;
    next();
  } catch {
    res.status(401).json({ error: 'Please log in again.' });
  }
}
