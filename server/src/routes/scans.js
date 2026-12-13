import { Router } from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import Scan from '../models/Scan.js';
import { auth } from '../middleware/auth.js';
import { scanUrl } from '../scanners/url.js';
import { scanMessage } from '../scanners/message.js';
import { scanFile } from '../scanners/file.js';
import { scanWebsite } from '../scanners/website.js';
import { metrics } from '../ai/models.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 }, defParamCharset: 'utf8' });
router.use(auth);

const save = async (req, res, result) => res.status(201).json(await Scan.create({ ...result, user: req.userId }));

// Runs a scanner and turns "bad input" errors into a 400 response.
const handle = (scanner) => async (req, res) => {
  let result;
  try {
    result = await scanner(req);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
  await save(req, res, result);
};

const text = (req, key, max) => {
  const v = req.body?.[key];
  if (typeof v !== 'string' || !v.trim()) throw new Error('Please enter something to scan.');
  if (v.length > max) throw new Error(`Too long. The limit is ${max} characters.`);
  return v.trim();
};

router.post('/url', handle((req) => scanUrl(text(req, 'url', 2000))));
router.post('/message', handle((req) => scanMessage(text(req, 'message', 10000))));
router.post('/website', handle((req) => scanWebsite(text(req, 'url', 2000))));
router.post('/file', upload.single('file'), handle((req) => {
  if (!req.file) throw new Error('Choose a file to scan.');
  return scanFile(req.file.originalname, req.file.buffer);
}));

router.get('/stats', async (req, res) => {
  const user = new mongoose.Types.ObjectId(req.userId);
  const since = new Date(Date.now() - 6 * 86400000);
  since.setUTCHours(0, 0, 0, 0);
  const [verdicts, types, daily, recent] = await Promise.all([
    Scan.aggregate([{ $match: { user } }, { $group: { _id: '$verdict', n: { $sum: 1 } } }]),
    Scan.aggregate([{ $match: { user } }, { $group: { _id: '$type', n: { $sum: 1 } } }]),
    Scan.aggregate([
      { $match: { user, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, n: { $sum: 1 }, threats: { $sum: { $cond: [{ $eq: ['$verdict', 'safe'] }, 0, 1] } } } },
    ]),
    Scan.find({ user }).sort({ createdAt: -1 }).limit(5).lean(),
  ]);
  const toObject = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.n]));
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(since.getTime() + i * 86400000).toISOString().slice(0, 10);
    const row = daily.find((d) => d._id === date);
    return { date, total: row?.n || 0, threats: row?.threats || 0 };
  });
  res.json({ total: verdicts.reduce((s, r) => s + r.n, 0), verdicts: toObject(verdicts), types: toObject(types), days, recent });
});

router.get('/model', (_req, res) => res.json(metrics));

router.get('/', async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const filter = { user: req.userId };
  if (['url', 'message', 'file', 'website'].includes(req.query.type)) filter.type = req.query.type;
  if (['safe', 'suspicious', 'dangerous'].includes(req.query.verdict)) filter.verdict = req.query.verdict;
  const [items, total] = await Promise.all([
    Scan.find(filter).sort({ createdAt: -1 }).skip((page - 1) * 10).limit(10).lean(),
    Scan.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / 10)) });
});

router.param('id', (req, res, next, id) => (mongoose.isValidObjectId(id) ? next() : res.status(404).json({ error: 'Scan not found.' })));

router.get('/:id', async (req, res) => {
  const scan = await Scan.findOne({ _id: req.params.id, user: req.userId });
  return scan ? res.json(scan) : res.status(404).json({ error: 'Scan not found.' });
});

router.delete('/:id', async (req, res) => {
  const scan = await Scan.findOneAndDelete({ _id: req.params.id, user: req.userId });
  return scan ? res.json({ ok: true }) : res.status(404).json({ error: 'Scan not found.' });
});

export default router;
