const express = require('express');
const multer = require('multer');
const path = require('path');
const { sql, id } = require('../db');
const { requireAuth } = require('../middleware/auth');
const wrap = require('./async');

const router = express.Router();
router.use(requireAuth);

// Files are kept in Supabase Postgres (private — only the owner can download).
// 4 MB: Vercel does not accept larger request bodies.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024 } });
const out = (r) => ({ _id: r._id, patient: r.patient, fileName: r.file_name, type: r.type, createdAt: r.created_at.toISOString() });

router.get('/', wrap(async (req, res) => {
  const rows = await sql`select _id, patient, file_name, type, created_at from mediconnect.records where patient = ${req.user.id} order by created_at desc, _id`;
  res.json(rows.map(out));
}));

// POST /api/records/upload  (multipart/form-data: field "file", optional "type")
router.post('/upload', (req, res, next) => upload.single('file')(req, res, (err) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'File is too large (4 MB maximum)' });
  next(err);
}), wrap(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  const _id = id();
  const [r] = await sql`insert into mediconnect.records (_id, patient, file_name, type, mime, content)
    values (${_id}, ${req.user.id}, ${req.file.originalname}, ${req.body.type || 'Other'}, ${req.file.mimetype || null}, ${req.file.buffer})
    returning _id, patient, file_name, type, created_at`;
  res.status(201).json(out(r));
}));

// GET /api/records/:id/file — download (owner only)
router.get('/:id/file', wrap(async (req, res) => {
  const [r] = await sql`select file_name, mime, content from mediconnect.records where _id = ${req.params.id} and patient = ${req.user.id}`;
  if (!r) return res.status(404).json({ message: 'Record not found' });
  res.type(r.mime || path.extname(r.file_name) || 'application/octet-stream');
  res.attachment(r.file_name).send(r.content);
}));

module.exports = router;
