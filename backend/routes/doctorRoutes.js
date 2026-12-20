const express = require('express');
const { sql } = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const wrap = require('./async');

const router = express.Router();
const view = (d) => ({
  _id: d._id, user: { _id: d.user_id, name: d.name || 'Doctor' }, specialty: d.specialty, experienceYears: d.experience_years,
  fee: d.fee, rating: Number(d.rating), hospital: d.hospital, isAvailableNow: d.is_available_now,
});

// GET /api/doctors?specialty=&minExperience=&maxFee=
router.get('/', wrap(async (req, res) => {
  const { specialty, minExperience, maxFee } = req.query;
  const rows = await sql`select d.*, u.name from mediconnect.doctors d left join mediconnect.users u on u._id = d.user_id
    where true
    ${specialty ? sql`and d.specialty = ${String(specialty)}` : sql``}
    ${minExperience && !isNaN(Number(minExperience)) ? sql`and d.experience_years >= ${Number(minExperience)}` : sql``}
    ${maxFee && !isNaN(Number(maxFee)) ? sql`and d.fee <= ${Number(maxFee)}` : sql``}
    order by d.rating desc, d._id`;
  res.json(rows.map(view));
}));

// PATCH /api/doctors/me/availability — logged-in doctor flips their own online status
router.patch('/me/availability', requireAuth, requireRole('doctor'), wrap(async (req, res) => {
  const [d] = await sql`update mediconnect.doctors set is_available_now = ${!!req.body.isAvailableNow} where user_id = ${req.user.id} returning _id`;
  if (!d) return res.status(404).json({ message: 'Doctor profile not found' });
  const [row] = await sql`select d.*, u.name from mediconnect.doctors d left join mediconnect.users u on u._id = d.user_id where d._id = ${d._id}`;
  res.json(view(row));
}));

module.exports = router;
