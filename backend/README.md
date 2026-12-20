# MediConnect AI+ Backend (Supabase Postgres)

Express + Supabase Postgres + JWT + optional Groq AI. Deploys to Vercel.

## 1. Create the tables (once)
1. In Supabase open **SQL Editor → New query**.
2. Paste all of `supabase/schema.sql` and click **Run**.

The first request after that creates sample doctors and logins automatically:

| Role | Email | Password |
|---|---|---|
| Patient | patient@mediconnect.app | Patient@123 |
| Doctor | dr.aisha.menon@mediconnect.app | Doctor@123 |
| Admin | admin@mediconnect.app | Admin@123 |

## 2. Get the connection string
Supabase → **Connect** → **Transaction pooler** → copy the URL. Replace `[YOUR-PASSWORD]`
with your database password. This is `DATABASE_URL`. Keep it secret: never commit it.

## 3a. Run locally
```bash
cd backend
npm install
cp .env.example .env      # then fill in DATABASE_URL and JWT_SECRET
npm run dev
```

## 3b. Deploy on Vercel
Import the repo with **Root Directory** `backend`. Under **Environment Variables** add:
`DATABASE_URL`, `JWT_SECRET` (any long random text) and optionally `GROQ_API_KEY`. Deploy.
Check `https://<your-app>.vercel.app/` shows `{"status":"MediConnect AI+ backend running"}`.

## Routes
| Feature | Route |
|---|---|
| Register (always a patient) / Login / Profile | `POST /api/auth/register`, `POST /api/auth/login`, `GET/PATCH /api/auth/me` |
| Doctors + filters | `GET /api/doctors?specialty=&minExperience=&maxFee=` |
| Doctor online/offline | `PATCH /api/doctors/me/availability` |
| Appointments | `GET/POST /api/appointments`, `PATCH /api/appointments/:id/cancel`, `.../reschedule` |
| Medical records (owner-only, 4 MB max) | `GET /api/records`, `POST /api/records/upload`, `GET /api/records/:id/file` |
| Admin stats | `GET /api/admin/stats` |
| AI | `POST /api/ai/chat`, `/symptom-check`, `/recommend-doctor`, `/analyze-report`, `/explain-prescription` |
| Video signaling | Socket.IO: `join-room`, `webrtc-signal`, `chat-message` (works locally, **not on Vercel**) |

## Notes
- Data lives in the `mediconnect` schema of your Supabase project. The public Supabase keys cannot read it.
- Records are stored in Postgres (4 MB limit because of Vercel). Reset everything by truncating the tables.
- To clear the sample data and re-seed, run `npm run seed` after emptying `mediconnect.users`.
