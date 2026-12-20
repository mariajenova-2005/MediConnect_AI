const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { sql, id } = require('../db');
const { requireAuth } = require('../middleware/auth');
const wrap = require('./async');

const router = express.Router();
const sign = (u) => jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
// Same shape the app always received: columns + the profile fields, never the password hash.
const shape = (r) => ({ _id: r._id, email: r.email, name: r.name, role: r.role, ...r.doc, createdAt: r.created_at.toISOString() });

// POST /api/auth/register — public sign-up always creates a PATIENT account
router.post('/register', wrap(async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  const mail = String(email).trim().toLowerCase();
  const [exists] = await sql`select 1 from mediconnect.users where email = ${mail}`;
  if (exists) return res.status(400).json({ message: 'Email already registered' });
  const user = { _id: id(), name: String(name), role: 'patient' };
  await sql`insert into mediconnect.users (_id, email, name, role, password_hash, doc)
    values (${user._id}, ${mail}, ${user.name}, 'patient', ${bcrypt.hashSync(String(password), 10)}, ${sql.json({ allergies: [], medicalHistory: [] })})`;
  res.status(201).json({ token: sign(user), name: user.name, role: user.role });
}));

// POST /api/auth/login
router.post('/login', wrap(async (req, res) => {
  const { email, password } = req.body || {};
  const [user] = await sql`select * from mediconnect.users where email = ${String(email || '').trim().toLowerCase()}`;
  if (!user || !bcrypt.compareSync(String(password || ''), user.password_hash)) return res.status(401).json({ message: 'Invalid credentials' });
  res.json({ token: sign(user), name: user.name, role: user.role });
}));

// GET /api/auth/me
router.get('/me', requireAuth, wrap(async (req, res) => {
  const [user] = await sql`select * from mediconnect.users where _id = ${req.user.id}`;
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(shape(user));
}));

// PATCH /api/auth/me
router.patch('/me', requireAuth, wrap(async (req, res) => {
  const [user] = await sql`select * from mediconnect.users where _id = ${req.user.id}`;
  if (!user) return res.status(404).json({ message: 'User not found' });
  const doc = { ...user.doc };
  for (const k of ['phone', 'age', 'gender', 'bloodGroup', 'allergies', 'medicalHistory', 'emergencyContacts']) if (req.body[k] !== undefined) doc[k] = req.body[k];
  const name = req.body.name !== undefined ? String(req.body.name) : user.name;
  const [out] = await sql`update mediconnect.users set name = ${name}, doc = ${sql.json(doc)} where _id = ${user._id} returning *`;
  res.json(shape(out));
}));

module.exports = router;
