const express = require('express');
const { sql, id } = require('../db');
const { requireAuth } = require('../middleware/auth');
const wrap = require('./async');

const router = express.Router();
router.use(requireAuth);

const populate = (a) => ({
  _id: a._id, patient: { _id: a.patient, name: a.patient_name }, doctor: { _id: a.doctor, specialty: a.specialty, user: { name: a.doctor_name || 'Doctor' } },
  dateTime: a.date_time.toISOString(), status: a.status, fee: a.fee, createdAt: a.created_at.toISOString(),
});
const one = async (_id) => {
  const [a] = await sql`select a.*, d.specialty, du.name as doctor_name, p.name as patient_name
    from mediconnect.appointments a join mediconnect.doctors d on d._id = a.doctor
    left join mediconnect.users du on du._id = d.user_id left join mediconnect.users p on p._id = a.patient where a._id = ${_id}`;
  return a;
};
const validDate = (v) => v && !isNaN(new Date(v));

// GET /api/appointments — patient: own; doctor: booked with them; admin: all
router.get('/', wrap(async (req, res) => {
  const where = req.user.role === 'doctor' ? sql`where d.user_id = ${req.user.id}`
    : req.user.role === 'admin' ? sql`where true` : sql`where a.patient = ${req.user.id}`;
  const rows = await sql`select a.*, d.specialty, du.name as doctor_name, p.name as patient_name
    from mediconnect.appointments a join mediconnect.doctors d on d._id = a.doctor
    left join mediconnect.users du on du._id = d.user_id left join mediconnect.users p on p._id = a.patient
    ${where} order by a.date_time, a._id`;
  res.json(rows.map(populate));
}));

// POST /api/appointments { doctor, dateTime } — fee comes from the doctor's record
router.post('/', wrap(async (req, res) => {
  const [doctor] = await sql`select _id, fee from mediconnect.doctors where _id = ${String(req.body.doctor || '')}`;
  if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
  if (!validDate(req.body.dateTime)) return res.status(400).json({ message: 'Invalid date/time' });
  const _id = id();
  await sql`insert into mediconnect.appointments (_id, patient, doctor, date_time, status, fee)
    values (${_id}, ${req.user.id}, ${doctor._id}, ${new Date(req.body.dateTime).toISOString()}, 'upcoming', ${doctor.fee})`;
  res.status(201).json(populate(await one(_id)));
}));

router.patch('/:id/cancel', wrap(async (req, res) => {
  const [a] = await sql`update mediconnect.appointments set status = 'cancelled' where _id = ${req.params.id} and patient = ${req.user.id} returning _id`;
  if (!a) return res.status(404).json({ message: 'Appointment not found' });
  res.json(populate(await one(a._id)));
}));

router.patch('/:id/reschedule', wrap(async (req, res) => {
  const [mine] = await sql`select _id from mediconnect.appointments where _id = ${req.params.id} and patient = ${req.user.id}`;
  if (!mine) return res.status(404).json({ message: 'Appointment not found' });
  if (!validDate(req.body.dateTime)) return res.status(400).json({ message: 'Invalid date/time' });
  await sql`update mediconnect.appointments set date_time = ${new Date(req.body.dateTime).toISOString()}, status = 'upcoming' where _id = ${mine._id}`;
  res.json(populate(await one(mine._id)));
}));

module.exports = router;
