require('dotenv').config();
// Supabase Postgres. DATABASE_URL is the connection string from
// Supabase > Connect > "Transaction pooler" (works from Vercel).
const crypto = require('crypto');
const postgres = require('postgres');

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set. Add your Supabase connection string (see backend/README.md).');
}
const local = /@(localhost|127\.0\.0\.1)/.test(url || '');
const sql = postgres(url || 'postgres://missing', { prepare: false, max: 3, idle_timeout: 20, ssl: local ? false : 'require' });

// 24 hex characters (same shape the Flutter app expects for ids)
const id = () => crypto.randomBytes(12).toString('hex');

// Runs once per server start: creates the sample data only when the tables are empty.
let ready;
function init() {
  if (!ready) {
    const { seedIfEmpty } = require('./seed');
    ready = seedIfEmpty().catch((e) => { ready = null; throw e; });
  }
  return ready;
}

module.exports = { sql, id, init };
