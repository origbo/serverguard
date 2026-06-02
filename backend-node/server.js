import path from 'path';
import fs from 'fs';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import initSqlJs from 'sql.js';

const PORT = Number(process.env.PORT || 8000);
const JWT_SECRET = process.env.SG_JWT_SECRET || 'dev-only-change-me';
const JWT_EXPIRES_SEC = 60 * 60 * 24; // 24 hours

const projectRoot = path.resolve(import.meta.dirname, '..');
const dbPath = path.join(projectRoot, 'serverguard.sqlite3');

function locateSqlJsFile(file) {
  // Resolve sql.js wasm from its dist folder
  return path.join(projectRoot, 'backend-node', 'node_modules', 'sql.js', 'dist', file);
}

const SQL = await initSqlJs({ locateFile: locateSqlJsFile });

let db;
if (fs.existsSync(dbPath)) {
  const buf = fs.readFileSync(dbPath);
  db = new SQL.Database(new Uint8Array(buf));
} else {
  db = new SQL.Database();
}

function persistDb() {
  const data = db.export();
  fs.writeFileSync(dbPath, Buffer.from(data));
}

function nowIso() {
  return new Date().toISOString();
}

function initDb() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      company TEXT NOT NULL,
      role TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      is_admin INTEGER NOT NULL DEFAULT 0,
      color TEXT NOT NULL DEFAULT '#00d68f',
      color_bg TEXT NOT NULL DEFAULT 'rgba(0,214,143,0.15)',
      initials TEXT NOT NULL DEFAULT 'U',
      profile TEXT NOT NULL DEFAULT 'adaeze',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS connections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      name TEXT NOT NULL,
      host TEXT NOT NULL DEFAULT '',
      provider TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'unknown',
      last_checked_at TEXT,
      created_at TEXT NOT NULL,
      created_by INTEGER NOT NULL,
      FOREIGN KEY(created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS connection_checks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      connection_id INTEGER NOT NULL,
      status TEXT NOT NULL,
      latency_ms INTEGER NOT NULL DEFAULT 0,
      checked_at TEXT NOT NULL,
      FOREIGN KEY(connection_id) REFERENCES connections(id)
    );
  `);
  persistDb();
}

function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows[0] || null;
}

function run(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.run(params);
  stmt.free();
  persistDb();
}

function seedDemoUsers() {
  const demos = [
    {
      email: 'adaeze.obi@techsme.ng',
      name: 'Adaeze Obi',
      role: 'IT Admin',
      company: 'TechSME Lagos',
      is_admin: 1,
      color: '#00d68f',
      color_bg: 'rgba(0,214,143,0.15)',
      initials: 'AO',
      profile: 'adaeze'
    },
    {
      email: 'emeka.chukwu@fintech.ng',
      name: 'Emeka Chukwu',
      role: 'Sys Engineer',
      company: 'FinTech Abuja',
      is_admin: 0,
      color: '#4d9eff',
      color_bg: 'rgba(77,158,255,0.15)',
      initials: 'EC',
      profile: 'emeka'
    },
    {
      email: 'fatima.bello@retailco.ng',
      name: 'Fatima Bello',
      role: 'IT Manager',
      company: 'RetailCo Kano',
      is_admin: 0,
      color: '#f5c842',
      color_bg: 'rgba(245,200,66,0.15)',
      initials: 'FB',
      profile: 'fatima'
    },
    {
      email: 'tunde.lagos@medplus.ng',
      name: 'Tunde Lagos',
      role: 'DevOps Lead',
      company: 'MedPlus Port Harcourt',
      is_admin: 0,
      color: '#ff8c42',
      color_bg: 'rgba(255,140,66,0.15)',
      initials: 'TL',
      profile: 'tunde'
    },
    {
      email: 'ngozi.eze@edutech.ng',
      name: 'Ngozi Eze',
      role: 'CTO',
      company: 'EduTech Enugu',
      is_admin: 1,
      color: '#ff4d6a',
      color_bg: 'rgba(255,77,106,0.15)',
      initials: 'NE',
      profile: 'ngozi'
    }
  ];

  const pwHash = bcrypt.hashSync('demo123', 10);

  for (const d of demos) {
    run(
      `INSERT OR IGNORE INTO users
       (email, name, company, role, password_hash, is_admin, color, color_bg, initials, profile, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        d.email,
        d.name,
        d.company,
        d.role,
        pwHash,
        d.is_admin,
        d.color,
        d.color_bg,
        d.initials,
        d.profile,
        nowIso()
      ]
    );
  }
}

function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, JWT_SECRET, { algorithm: 'HS256', expiresIn: JWT_EXPIRES_SEC });
}

function authMiddleware(req, res, next) {
  const auth = String(req.headers.authorization || '');
  if (!auth.toLowerCase().startsWith('bearer ')) return res.status(401).json({ detail: 'Missing bearer token' });
  const token = auth.slice(7).trim();
  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    req.userId = Number(payload.sub);
    return next();
  } catch {
    return res.status(401).json({ detail: 'Invalid token' });
  }
}

function requireAdmin(req, res, next) {
  const u = queryOne('SELECT id, is_admin FROM users WHERE id = ?', [req.userId]);
  if (!u) return res.status(401).json({ detail: 'User not found' });
  if (!u.is_admin) return res.status(403).json({ detail: 'Admin access required' });
  return next();
}

function userOut(row) {
  return {
    email: row.email,
    name: row.name,
    role: row.role,
    company: row.company,
    color: row.color,
    colorBg: row.color_bg,
    initials: row.initials,
    profile: row.profile,
    isAdmin: !!row.is_admin
  };
}

initDb();
seedDemoUsers();

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/health', (req, res) => res.json({ ok: true, db: path.basename(dbPath) }));

app.post('/auth/signup', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const name = String(req.body?.name || '').trim();
  const company = String(req.body?.company || '').trim();
  const role = String(req.body?.role || '').trim() || 'User';
  const password = String(req.body?.password || '');

  if (!email || !email.includes('@')) return res.status(400).json({ detail: 'Invalid email' });
  if (!name) return res.status(400).json({ detail: 'Name required' });
  if (!company) return res.status(400).json({ detail: 'Company required' });
  if (!password || password.length < 6) return res.status(400).json({ detail: 'Password must be at least 6 characters' });

  const existing = queryOne('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) return res.status(409).json({ detail: 'Email already registered' });

  const initials = name.split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase() || 'U';
  const pwHash = bcrypt.hashSync(password, 10);
  run(
    `INSERT INTO users (email, name, company, role, password_hash, is_admin, initials, profile, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?, 'adaeze', ?)`,
    [email, name, company, role, pwHash, initials, nowIso()]
  );
  const user = queryOne('SELECT * FROM users WHERE email = ?', [email]);
  const token = signToken(user.id);
  return res.json({ token, user: userOut(user) });
});

app.post('/auth/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const user = queryOne('SELECT * FROM users WHERE email = ?', [email]);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ detail: 'Invalid email or password' });
  }
  const token = signToken(user.id);
  return res.json({ token, user: userOut(user) });
});

app.get('/me', authMiddleware, (req, res) => {
  const user = queryOne('SELECT * FROM users WHERE id = ?', [req.userId]);
  if (!user) return res.status(401).json({ detail: 'User not found' });
  return res.json(userOut(user));
});

app.get('/connections', authMiddleware, requireAdmin, (req, res) => {
  const rows = queryAll('SELECT * FROM connections ORDER BY created_at DESC');
  return res.json(rows.map(r => ({
    id: r.id,
    type: r.type,
    name: r.name,
    host: r.host,
    provider: r.provider,
    location: r.location,
    status: r.status,
    lastCheckedAt: r.last_checked_at || null
  })));
});

app.post('/connections', authMiddleware, requireAdmin, (req, res) => {
  const type = String(req.body?.type || '').trim().toLowerCase();
  const name = String(req.body?.name || '').trim();
  const host = String(req.body?.host || '').trim();
  const provider = String(req.body?.provider || '').trim();
  const location = String(req.body?.location || '').trim();

  if (!['server', 'api', 'cloud'].includes(type)) return res.status(400).json({ detail: 'Invalid connection type' });
  if (!name) return res.status(400).json({ detail: 'Name required' });
  if (type !== 'cloud' && !host) return res.status(400).json({ detail: 'Host/URL required' });
  if (type === 'cloud' && (!provider || !location)) return res.status(400).json({ detail: 'Provider and location required for cloud' });

  run(
    `INSERT INTO connections (type, name, host, provider, location, status, last_checked_at, created_at, created_by)
     VALUES (?, ?, ?, ?, ?, 'unknown', NULL, ?, ?)`,
    [type, name, host, type === 'cloud' ? provider : '', type === 'cloud' ? location : location, nowIso(), req.userId]
  );
  const row = queryOne('SELECT * FROM connections ORDER BY id DESC LIMIT 1');
  return res.status(201).json({
    id: row.id,
    type: row.type,
    name: row.name,
    host: row.host,
    provider: row.provider,
    location: row.location,
    status: row.status,
    lastCheckedAt: row.last_checked_at || null
  });
});

app.delete('/connections/:id', authMiddleware, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const row = queryOne('SELECT id FROM connections WHERE id = ?', [id]);
  if (!row) return res.status(404).json({ detail: 'Not found' });
  run('DELETE FROM connections WHERE id = ?', [id]);
  return res.status(204).end();
});

app.post('/connections/:id/test', authMiddleware, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const row = queryOne('SELECT * FROM connections WHERE id = ?', [id]);
  if (!row) return res.status(404).json({ detail: 'Not found' });

  const start = Date.now();
  // simulate a check for now
  const latencyMs = 150 + Math.floor(Math.random() * 450);
  const r = Math.random();
  const statusVal = r > 0.12 ? 'online' : (r > 0.06 ? 'degraded' : 'offline');
  const checkedAt = nowIso();

  run('UPDATE connections SET status = ?, last_checked_at = ? WHERE id = ?', [statusVal, checkedAt, id]);
  run('INSERT INTO connection_checks (connection_id, status, latency_ms, checked_at) VALUES (?, ?, ?, ?)', [id, statusVal, latencyMs, checkedAt]);

  const updated = queryOne('SELECT * FROM connections WHERE id = ?', [id]);
  return res.json({
    id: updated.id,
    type: updated.type,
    name: updated.name,
    host: updated.host,
    provider: updated.provider,
    location: updated.location,
    status: updated.status,
    lastCheckedAt: updated.last_checked_at || null
  });
});

// Serve the existing frontend
app.use(express.static(projectRoot, { extensions: ['html'] }));
app.get('/', (req, res) => res.sendFile(path.join(projectRoot, 'index.html')));

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`ServerGuard backend running on http://localhost:${PORT}`);
  console.log(`SQLite: ${dbPath}`);
});

