'use strict';
// ALEPOKER · almacén de cuentas (Postgres/Neon en internet, archivo JSON en local)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const users = new Map();   // id -> usuario
const byName = new Map();  // usuario en minúsculas -> usuario
const dirty = new Set();
let pool = null, file = null, flushing = false, timer = null;

function add(u) { users.set(u.id, u); byName.set(u.uname, u); }

async function init() {
  if (process.env.DATABASE_URL) {
    const { Pool } = require('pg');
    pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 3, idleTimeoutMillis: 30000 });
    await pool.query(`CREATE TABLE IF NOT EXISTS ap_users (id TEXT PRIMARY KEY, uname TEXT UNIQUE NOT NULL, data JSONB NOT NULL, updated TIMESTAMPTZ DEFAULT now())`);
    const r = await pool.query('SELECT data FROM ap_users');
    r.rows.forEach(x => add(x.data));
    console.log(`Base de datos lista: ${users.size} cuentas`);
  } else {
    const dir = process.env.DATA_DIR || path.join(__dirname, 'data');
    fs.mkdirSync(dir, { recursive: true });
    file = path.join(dir, 'usuarios.json');
    try { JSON.parse(fs.readFileSync(file, 'utf8')).forEach(add); } catch (e) {}
    console.log(`Archivo local de cuentas: ${users.size} cuentas`);
  }
}

function save(u) { u.rev = (u.rev || 0) + 1; dirty.add(u.id); if (!timer) timer = setTimeout(flush, 1500); }

async function flush() {
  timer = null;
  if (flushing) { timer = setTimeout(flush, 1000); return; }
  flushing = true;
  const ids = [...dirty]; dirty.clear();
  try {
    if (pool) {
      for (const id of ids) {
        const u = users.get(id); if (!u) continue;
        await pool.query(`INSERT INTO ap_users (id, uname, data, updated) VALUES ($1,$2,$3,now())
          ON CONFLICT (id) DO UPDATE SET uname = EXCLUDED.uname, data = EXCLUDED.data, updated = now()`, [u.id, u.uname, u]);
      }
    } else if (file) {
      const tmp = file + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify([...users.values()]));
      fs.renameSync(tmp, file);
    }
  } catch (e) {
    console.error('Error guardando cuentas', e.message);
    ids.forEach(id => dirty.add(id));
    if (!timer) timer = setTimeout(flush, 5000);
  }
  flushing = false;
}

// Clave para firmar las sesiones: variable de entorno, o derivada de la base, o archivo local
function secret() {
  if (process.env.SECRET) return process.env.SECRET;
  if (process.env.DATABASE_URL) return crypto.createHash('sha256').update('alepoker:' + process.env.DATABASE_URL).digest('hex');
  const f = path.join(path.dirname(file || path.join(__dirname, 'data', 'x')), 'secreto.txt');
  try { return fs.readFileSync(f, 'utf8').trim(); } catch (e) {}
  const s = crypto.randomBytes(32).toString('hex');
  try { fs.writeFileSync(f, s); } catch (e) {}
  return s;
}

module.exports = { init, users, byName, add, save, flush, secret };
