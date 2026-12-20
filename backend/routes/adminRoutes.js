const express = require('express');
const { sql } = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const wrap = require('./async');

const router = express.Router();

// GET /api/admin/stats — live platform numbers
router.get('/stats', requireAuth, requireRole('admin'), wrap(async (req, res) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  const [s] = await sql`select
    (select count(*)::int from mediconnect.doctors) as doctors,
    (select count(*)::int from mediconnect.users where role = 'patient') as patients,
    (select count(*)::int from mediconnect.appointments) as appointments,
    (select count(*)::int from mediconnect.appointments where date_time >= ${start.toISOString()} and date_time < ${end.toISOString()}) as today,
    (select coalesce(sum(fee), 0)::int from mediconnect.appointments where status <> 'cancelled') as revenue`;
  res.json({ doctors: s.doctors, patients: s.patients, appointments: s.appointments, appointmentsToday: s.today, revenue: s.revenue });
}));

module.exports = router;
