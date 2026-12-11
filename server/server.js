#!/usr/bin/env node
/**
 * Erwiyono Yusuf — Portfolio API
 * Express + JSON store. Tanpa dependensi native, tanpa database server.
 *
 *   npm install
 *   npm run hash          # buat ADMIN_PASS_HASH, tempel ke server/.env
 *   node server/server.js # http://localhost:3000
 *
 * Situs statis tetap bisa dibuka lewat Live Server: frontend membaca
 * data/projects.json langsung. Server ini hanya diperlukan untuk admin.
 */
'use strict';

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const multer = require('multer');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const ROOT = path.resolve(__dirname, '..');
const DATA_FILE = path.join(ROOT, 'data', 'projects.json');
const IMAGE_DIR = path.join(ROOT, 'image');

const PORT = Number(process.env.PORT || 3000);
const ADMIN_USER = (process.env.ADMIN_USER || 'admin').trim();
const ADMIN_PASS_HASH = (process.env.ADMIN_PASS_HASH || '').trim();
const SESSION_SECRET = (process.env.SESSION_SECRET || '').trim();
const COOKIE_SECURE = String(process.env.COOKIE_SECURE || 'false').toLowerCase() === 'true';
const MAX_UPLOAD = Number(process.env.MAX_UPLOAD_BYTES || 8 * 1024 * 1024);

/* ── Guard konfigurasi: jangan pernah jalan dengan kredensial kosong ───────── */
const fatal = [];
if (!ADMIN_PASS_HASH.startsWith('$2')) fatal.push('ADMIN_PASS_HASH belum diisi / bukan hash bcrypt. Jalankan: npm run hash');
if (SESSION_SECRET.length < 32) fatal.push('SESSION_SECRET belum diisi atau kurang dari 32 karakter.');
if (fatal.length) {
  console.error('\n✗ Server tidak dijalankan:\n');
  fatal.forEach((m) => console.error('  • ' + m));
  console.error('\n  Salin server/.env.example → server/.env lalu isi nilainya.\n');
  process.exit(1);
}

/* ── Penyimpanan data (tulis atomik) ─────────────────────────────────────── */
function readStore() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.projects)) throw new Error('projects bukan array');
    return parsed;
  } catch (err) {
    console.error('[data] gagal membaca', DATA_FILE, '-', err.message);
    return { version: 1, updatedAt: new Date().toISOString(), projects: [] };
  }
}

function writeStore(projects) {
  const payload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    projects: projects.map((p, i) => ({ ...p, order: i + 1 })),
  };
  const tmp = DATA_FILE + '.tmp';
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(tmp, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, DATA_FILE); // atomik di filesystem yang sama
  return payload;
}

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80) || 'project';

const CATEGORIES = ['Company Profile', 'Product', 'Event', 'Music Video', 'Podcast', 'Vlog', 'Konten Digital'];
const SOURCE_TYPES = ['youtube', 'vimeo', 'instagram', 'file'];

function normalizeProject(input, existing) {
  const src = input || {};
  const title = String(src.title || '').trim();
  if (!title) throw new Error('Judul wajib diisi.');
  const sourceType = SOURCE_TYPES.includes(src.sourceType) ? src.sourceType : 'youtube';
  const sourceUrl = String(src.sourceUrl || '').trim();
  if (!sourceUrl) throw new Error('Link sumber video wajib diisi.');
  const base = {
    ...(existing || {}),
    id: (existing && existing.id) || 'p_' + crypto.randomBytes(6).toString('hex'),
    slug: (existing && existing.slug) || slugify(title),
    title,
    category: CATEGORIES.includes(src.category) ? src.category : (String(src.category || '').trim() || 'Product'),
    client: String(src.client || '').trim(),
    year: String(src.year || '').trim(),
    description: String(src.description || '').trim(),
    cover: String(src.cover || '').trim() || 'image/dummy-img-900x600.jpg',
    sourceType,
    sourceUrl,
    featured: src.featured === true || src.featured === 'true' || src.featured === 'on',
    status: src.status === 'draf' ? 'draf' : 'tampil',
    legacyPage: (existing && existing.legacyPage) || '',
  };
  return base;
}

/* ── App ─────────────────────────────────────────────────────────────────── */
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

app.use(
  session({
    name: 'ey.sid',
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: 'strict',
      secure: COOKIE_SECURE,
      maxAge: 1000 * 60 * 60 * 4,
    },
  })
);

/* Rate limit login (in-memory, cukup untuk server lokal) */
const loginAttempts = new Map();
const LIMIT_WINDOW = 15 * 60 * 1000;
const LIMIT_MAX = 5;
function tooManyAttempts(ip) {
  const rec = loginAttempts.get(ip);
  if (!rec) return false;
  if (Date.now() > rec.resetAt) {
    loginAttempts.delete(ip);
    return false;
  }
  return rec.count >= LIMIT_MAX;
}
function noteFailure(ip) {
  const rec = loginAttempts.get(ip) || { count: 0, resetAt: Date.now() + LIMIT_WINDOW };
  rec.count += 1;
  loginAttempts.set(ip, rec);
}

const isAuthed = (req) => Boolean(req.session && req.session.admin);

function requireAuth(req, res, next) {
  if (!isAuthed(req)) return res.status(401).json({ error: 'Belum login.' });
  next();
}

/* CSRF: token per-sesi, dikirim frontend lewat header X-CSRF-Token */
function csrfToken(req) {
  if (!req.session.csrf) req.session.csrf = crypto.randomBytes(24).toString('hex');
  return req.session.csrf;
}
function requireCsrf(req, res, next) {
  const sent = String(req.get('x-csrf-token') || '');
  if (!req.session.csrf || !sent || sent !== req.session.csrf) {
    return res.status(403).json({ error: 'Token CSRF tidak valid. Muat ulang halaman admin.' });
  }
  next();
}

/* ── Auth ────────────────────────────────────────────────────────────────── */
app.post('/api/auth/login', async (req, res) => {
  const ip = req.ip || 'unknown';
  if (tooManyAttempts(ip)) {
    return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' });
  }
  const user = String((req.body && req.body.user) || '').trim();
  const pass = String((req.body && req.body.pass) || '');
  // Pesan seragam: jangan bocorkan bagian mana yang salah.
  const okUser = user.toLowerCase() === ADMIN_USER.toLowerCase();
  let okPass = false;
  try {
    okPass = await bcrypt.compare(pass, ADMIN_PASS_HASH);
  } catch {
    okPass = false;
  }
  if (!okUser || !okPass) {
    noteFailure(ip);
    await new Promise((r) => setTimeout(r, 350)); // perlambat brute force
    return res.status(401).json({ error: 'Username atau password salah.' });
  }
  loginAttempts.delete(ip);
  req.session.regenerate((err) => {
    if (err) return res.status(500).json({ error: 'Gagal membuat sesi.' });
    req.session.admin = { user: ADMIN_USER, at: Date.now() };
    res.json({ ok: true, user: ADMIN_USER, csrf: csrfToken(req) });
  });
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('ey.sid');
    res.json({ ok: true });
  });
});

app.get('/api/auth/me', (req, res) => {
  if (!isAuthed(req)) return res.status(401).json({ error: 'Belum login.' });
  res.json({ user: req.session.admin.user, csrf: csrfToken(req) });
});

/* ── Upload cover ────────────────────────────────────────────────────────── */
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']);
const EXT_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'image/gif': '.gif',
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(IMAGE_DIR, { recursive: true });
    cb(null, IMAGE_DIR);
  },
  filename: (req, file, cb) => {
    const base = slugify(path.parse(file.originalname).name).slice(0, 48) || 'cover';
    const ext = EXT_BY_MIME[file.mimetype] || '.jpg';
    cb(null, `${base}-${Date.now().toString(36)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      const e = new Error('Format gambar tidak didukung. Gunakan JPG, PNG, WEBP, AVIF, atau GIF.');
      e.status = 415;
      return cb(e);
    }
    cb(null, true);
  },
});

app.post('/api/upload', requireAuth, requireCsrf, (req, res) => {
  upload.single('cover')(req, res, (err) => {
    if (err) {
      const status = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 413 : 400);
      const msg = err.code === 'LIMIT_FILE_SIZE'
        ? `Ukuran file melebihi batas ${Math.round(MAX_UPLOAD / 1024 / 1024)} MB.`
        : err.message;
      return res.status(status).json({ error: msg });
    }
    if (!req.file) return res.status(400).json({ error: 'Tidak ada file yang diunggah.' });
    res.json({ ok: true, path: 'image/' + req.file.filename, bytes: req.file.size });
  });
});

/* ── Projects API ────────────────────────────────────────────────────────── */
app.get('/api/projects', (req, res) => {
  const store = readStore();
  const onlyVisible = !isAuthed(req);
  const rows = store.projects
    .filter((p) => !onlyVisible || p.status === 'tampil')
    .sort((a, b) => (a.order || 0) - (b.order || 0));
  res.json({ updatedAt: store.updatedAt, projects: rows });
});

app.post('/api/projects', requireAuth, requireCsrf, (req, res) => {
  try {
    const store = readStore();
    const project = normalizeProject(req.body, null);
    if (store.projects.some((p) => p.slug === project.slug)) project.slug = `${project.slug}-${Date.now().toString(36)}`;
    store.projects.push(project);
    const saved = writeStore(store.projects);
    const created = saved.projects.find((p) => p.id === project.id);
    res.status(201).json({ ok: true, project: created });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/projects/:id', requireAuth, requireCsrf, (req, res) => {
  try {
    const store = readStore();
    const idx = store.projects.findIndex((p) => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Proyek tidak ditemukan.' });
    const merged = normalizeProject({ ...store.projects[idx], ...req.body }, store.projects[idx]);
    store.projects[idx] = merged;
    const saved = writeStore(store.projects);
    res.json({ ok: true, project: saved.projects.find((p) => p.id === merged.id) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/projects/:id', requireAuth, requireCsrf, (req, res) => {
  const store = readStore();
  const next = store.projects.filter((p) => p.id !== req.params.id);
  if (next.length === store.projects.length) return res.status(404).json({ error: 'Proyek tidak ditemukan.' });
  writeStore(next);
  res.json({ ok: true });
});

app.post('/api/projects/reorder', requireAuth, requireCsrf, (req, res) => {
  const ids = Array.isArray(req.body && req.body.ids) ? req.body.ids : [];
  const store = readStore();
  const byId = new Map(store.projects.map((p) => [p.id, p]));
  const ordered = ids.map((id) => byId.get(id)).filter(Boolean);
  const rest = store.projects.filter((p) => !ids.includes(p.id));
  writeStore([...ordered, ...rest]);
  res.json({ ok: true });
});

/* ── Statis ──────────────────────────────────────────────────────────────── */
/* Kode server, dependensi, dan manifest tidak boleh disajikan ke publik. */
app.use(['/server', '/node_modules', '/package.json', '/package-lock.json'], (req, res) =>
  res.status(404).type('text/plain').send('404')
);

app.use('/admin', express.static(path.join(ROOT, 'admin'), { index: 'index.html' }));
app.use(express.static(ROOT, { extensions: ['html'], dotfiles: 'deny' }));

app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
  res.status(404).sendFile(path.join(ROOT, 'portfolio.html'), (e) => {
    if (e) res.status(404).type('text/plain').send('404');
  });
});

/* eslint-disable no-unused-vars */
app.use((err, req, res, next) => {
  console.error('[error]', err.message);
  if (req.path.startsWith('/api/')) return res.status(500).json({ error: 'Kesalahan server.' });
  res.status(500).type('text/plain').send('500');
});

app.listen(PORT, () => {
  const store = readStore();
  console.log(`\n✓ Portofolio server jalan:  http://localhost:${PORT}`);
  console.log(`  Admin:                    http://localhost:${PORT}/admin/`);
  console.log(`  Data:                     ${store.projects.length} proyek di data/projects.json`);
  console.log(`  Login sebagai:            ${ADMIN_USER}\n`);
});