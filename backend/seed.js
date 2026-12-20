// Sample accounts + doctors (names/hospitals are fictional). Runs automatically when the
// tables are empty, or manually with:  npm run seed
const bcrypt = require('bcryptjs');
const { sql, id } = require('./db');

const doctors = [
  ['Dr. Aisha Menon', 'Cardiologist', 12, 700, 4.8, 'MediConnect Heart Centre', true],
  ['Dr. Vikram Shah', 'General Physician', 8, 400, 4.6, 'MediConnect Clinic', true],
  ['Dr. Nisha Pillai', 'Pediatrician', 15, 500, 4.9, 'MediConnect Children Care', false],
  ['Dr. Arjun Rao', 'Orthopedic', 10, 650, 4.5, 'MediConnect Ortho Wing', true],
  ['Dr. Priya Nair', 'Neurologist', 11, 800, 4.7, 'MediConnect Neuro Institute', false],
  ['Dr. Sameer Khan', 'Dermatologist', 6, 450, 4.4, 'MediConnect Skin Clinic', true],
  ['Dr. Lakshmi Iyer', 'Gynecologist', 14, 600, 4.8, 'MediConnect Women Care', true],
  ['Dr. Kabir Das', 'Gastroenterologist', 9, 700, 4.5, 'MediConnect Digestive Care', false],
];

async function addUser(tx, email, name, role, password, doc = {}) {
  const [found] = await tx`select _id from mediconnect.users where email = ${email}`;
  if (found) return found._id;
  const _id = id();
  await tx`insert into mediconnect.users (_id, email, name, role, password_hash, doc)
    values (${_id}, ${email}, ${name}, ${role}, ${bcrypt.hashSync(password, 10)}, ${tx.json({ allergies: [], medicalHistory: [], ...doc })})`;
  return _id;
}

async function seed() {
  await sql.begin(async (tx) => {
    await addUser(tx, 'admin@mediconnect.app', 'Admin', 'admin', 'Admin@123');
    await addUser(tx, 'patient@mediconnect.app', 'Demo Patient', 'patient', 'Patient@123', {
      age: 29, gender: 'Female', bloodGroup: 'O+', allergies: ['Penicillin'], medicalHistory: ['Asthma (mild)'], phone: '+910000000000',
    });
    for (const [name, specialty, experienceYears, fee, rating, hospital, isAvailableNow] of doctors) {
      const email = 'dr.' + name.replace('Dr. ', '').toLowerCase().replace(/\s+/g, '.') + '@mediconnect.app';
      const userId = await addUser(tx, email, name, 'doctor', 'Doctor@123');
      const [has] = await tx`select _id from mediconnect.doctors where user_id = ${userId}`;
      if (!has) {
        await tx`insert into mediconnect.doctors (_id, user_id, specialty, experience_years, fee, rating, hospital, is_available_now)
          values (${id()}, ${userId}, ${specialty}, ${experienceYears}, ${fee}, ${rating}, ${hospital}, ${isAvailableNow})`;
      }
    }
  });
}

async function seedIfEmpty() {
  const [{ n }] = await sql`select count(*)::int as n from mediconnect.users`;
  if (n === 0) {
    await seed();
    console.log('First run: sample data created.');
    console.log('  patient@mediconnect.app / Patient@123');
    console.log('  dr.aisha.menon@mediconnect.app / Doctor@123');
    console.log('  admin@mediconnect.app / Admin@123');
  }
}

module.exports = { seed, seedIfEmpty };
if (require.main === module) {
  seed().then(() => { console.log('Seeded.'); process.exit(0); }, (e) => { console.error(e); process.exit(1); });
}
