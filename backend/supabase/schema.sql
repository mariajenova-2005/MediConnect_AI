-- MediConnect tables. Paste this whole file into Supabase > SQL Editor > Run.
-- Only the backend reads these tables (through its database connection).
-- The public Supabase keys cannot read them: RLS is on and access is revoked.
create schema if not exists mediconnect;

create table if not exists mediconnect.users (
  _id text primary key,
  email text not null unique,
  name text not null,
  role text not null check (role in ('patient', 'doctor', 'admin')),
  password_hash text not null,
  doc jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists mediconnect.doctors (
  _id text primary key,
  user_id text not null references mediconnect.users (_id) on delete cascade,
  specialty text not null,
  experience_years integer not null,
  fee integer not null,
  rating numeric(2, 1) not null,
  hospital text not null,
  is_available_now boolean not null default false
);
create index if not exists doctors_user on mediconnect.doctors (user_id);

create table if not exists mediconnect.appointments (
  _id text primary key,
  patient text not null references mediconnect.users (_id) on delete cascade,
  doctor text not null references mediconnect.doctors (_id) on delete cascade,
  date_time timestamptz not null,
  status text not null default 'upcoming',
  fee integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists appts_patient on mediconnect.appointments (patient);
create index if not exists appts_doctor on mediconnect.appointments (doctor);

create table if not exists mediconnect.records (
  _id text primary key,
  patient text not null references mediconnect.users (_id) on delete cascade,
  file_name text not null,
  type text not null default 'Other',
  mime text,
  content bytea not null,
  created_at timestamptz not null default now()
);
create index if not exists records_patient on mediconnect.records (patient);

alter table mediconnect.users enable row level security;
alter table mediconnect.doctors enable row level security;
alter table mediconnect.appointments enable row level security;
alter table mediconnect.records enable row level security;

revoke all on schema mediconnect from public, anon, authenticated;
revoke all on all tables in schema mediconnect from public, anon, authenticated;
