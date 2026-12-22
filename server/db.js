'use strict';
const { Pool } = require('pg');
const SCHEMA = `
create table if not exists users (id bigint generated always as identity primary key, email text not null unique, pass text not null, access_until timestamptz, created_at timestamptz not null default now());
create table if not exists sessions (token text primary key, user_id bigint not null references users on delete cascade, device text not null, created_at timestamptz not null default now(), expires_at timestamptz not null);
create index if not exists sessions_user on sessions (user_id);
create table if not exists moves (user_id bigint not null references users on delete cascade, at timestamptz not null default now());
create table if not exists codes (user_id bigint not null references users on delete cascade, purpose text not null, code text not null, tries int not null default 0, expires_at timestamptz not null, primary key (user_id, purpose));
create table if not exists progress (user_id bigint primary key references users on delete cascade, data jsonb not null default '{}', updated_at timestamptz not null default now());
create table if not exists payments (session_id text primary key, user_id bigint references users on delete set null, intent text, pence int not null, days int not null, consent_at timestamptz, paid_at timestamptz, refunded_at timestamptz);
create index if not exists payments_intent on payments (intent);`;
async function connect(url) {
  if (!url) return null;
  const local = /@(localhost|127\.0\.0\.1|dpg-[a-z0-9]+-a)[:/]/.test(url) || !/sslmode=|\.neon\.tech|\.render\.com/.test(url);
  const pool = new Pool({ connectionString: url.replace(/([?&])(sslmode|channel_binding)=[^&]*&?/g, '$1').replace(/[?&]$/, ''), max: 5, ssl: local ? false : { rejectUnauthorized: true }, connectionTimeoutMillis: 10000 });
  pool.on('error', err => console.error('database:', err.message)); await pool.query(SCHEMA);
  pool.tx = async fn => { const c = await pool.connect(); try { await c.query('begin'); const r = await fn(c); await c.query('commit'); return r; } catch (err) { await c.query('rollback'); throw err; } finally { c.release(); } };
  return pool;
}
module.exports = { connect };
