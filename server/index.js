import express from 'express';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { store } from './store.js';
import { aiChat } from './ai.js';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const webpush = createRequire(import.meta.url)('web-push');

// Safety net — error transien (sync Turso ngelag, socket race) jangan boleh banting server.
// Server mati = semua socket couple putus; lebih baik log & lanjut.
process.on('uncaughtException', e => console.error('[fatal-dicegah]', e.message));
process.on('unhandledRejection', e => console.error('[rejection]', e?.message || e));

// --- Web Push: VAPID keys persist di DB (ikut ke-sync Turso — tidak ilang saat redeploy) ---
let VAPID = null;
try {
  VAPID = process.env.VAPID_PUBLIC && process.env.VAPID_PRIVATE
    ? { publicKey: process.env.VAPID_PUBLIC, privateKey: process.env.VAPID_PRIVATE }
    : store.kvGet('vapid') ? JSON.parse(store.kvGet('vapid')) : null;
  if (!VAPID) { VAPID = webpush.generateVAPIDKeys(); store.kvSet('vapid', JSON.stringify(VAPID)); }
  webpush.setVapidDetails('mailto:ryora@local', VAPID.publicKey, VAPID.privateKey);
} catch (e) { console.log('[push] VAPID gagal:', e.message); }
const sendPush = (userId, payload) => {
  if (!VAPID) return;
  for (const s of store.pushFor(userId)) {
    webpush.sendNotification({ endpoint: s.endpoint, keys: { auth: s.auth, p256dh: s.p256dh } }, JSON.stringify(payload))
      .catch(e => { if (e.statusCode === 410 || e.statusCode === 404) store.delPush(s.endpoint); });
  }
};
const pushPartner = (u, payload) => { const p = u.pair_id ? store.partnerOf(u) : null; if (p) sendPush(p.id, payload); };

const app = express();
const http = createServer(app);
const io = new Server(http);
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '3mb' }));
// Security headers — app expose ke internet via funnel
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'same-origin');
  res.set('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self)');
  res.set('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' ws: wss:; font-src 'self' data:; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
  next();
});
// Rate limiter generik buat endpoint sensitif (brute-force / spam)
const rlBuckets = new Map();
const rateLimit = (key, max, windowMs) => (req, res, next) => {
  const now = Date.now(), k = key + ':' + (req.ip || 'x'), b = rlBuckets.get(k);
  if (b && now < b.reset && b.n >= max) return res.status(429).json({ error: 'terlalu banyak — coba lagi nanti' });
  rlBuckets.set(k, { n: (b && now < b.reset ? b.n : 0) + 1, reset: b && now < b.reset ? b.reset : now + windowMs });
  if (rlBuckets.size > 5000) rlBuckets.clear(); // anti memory leak
  next();
};

// Media data-URL ketat — string ini nanti masuk atribut src client.
// startsWith('data:image/') saja masih bisa dipakai attribute-breakout lewat tanda kutip.
const isDataImage = s => /^data:image\/(?:jpeg|jpg|png|webp);base64,[a-z0-9+/]+={0,2}$/i.test(String(s || ''));
const isDataAudio = s => /^data:audio\/(?:webm|mp4|mpeg|ogg|wav|x-wav|x-m4a)(?:;codecs=[a-z0-9.+-]+)?;base64,[a-z0-9+/]+={0,2}$/i.test(String(s || ''));
// SW version = commit hash — dibaca MURNI dari file .git, tanpa child process.
// Dulu execSync('git rev-parse') TANPA timeout di tiap request /sw.js — kalau spawn git
// hang (AV scan/lock Windows), seluruh event loop ikut beku permanen. Di-hitung sekali
// saat boot pun cukup: watcher selalu me-restart server tiap ada deploy baru.
const gitHead = () => {
  try {
    const head = fs.readFileSync('.git/HEAD', 'utf8').trim();
    const m = head.match(/^ref:\s*(.+)$/);
    if (!m) return head.slice(0, 7);
    const refFile = '.git/' + m[1];
    if (fs.existsSync(refFile)) return fs.readFileSync(refFile, 'utf8').trim().slice(0, 7);
    const packed = fs.readFileSync('.git/packed-refs', 'utf8');
    return (packed.split('\n').find(l => l.trimEnd().endsWith(' ' + m[1])) || '').trim().slice(0, 7) || 'x';
  } catch { return 'x'; }
};
// Railway injects RAILWAY_GIT_COMMIT_SHA per-deploy (image tak menyertakan .git).
// Tanpa fallback ini cache SW selalu 'ryora-x' → user tak pernah terima update visual.
const deployVer = (process.env.RAILWAY_GIT_COMMIT_SHA || process.env.RAILWAY_GIT_COMMIT || '').slice(0, 7) || gitHead();

// dbexport — transport seed migrasi Render + backup puller laptop.
// Digembok DBEXPORT_KEY (env, 128-bit); key salah/absen = 404 polos supaya endpoint
// tidak terlihat ada. VACUUM INTO snapshot sementara dulu — menyalin file db yang
// sedang live apa adanya bisa menghasilkan copy korup (WAL belum ter-checkpoint).
app.get('/api/dbexport', (req, res) => {
  const key = process.env.DBEXPORT_KEY;
  if (!key || req.query.key !== key) return res.status(404).end();
  const tmp = 'data/.dbexport-tmp.db';
  try {
    store.exportSnapshot(tmp);
    res.setHeader('content-type', 'application/octet-stream');
    const s = fs.createReadStream(tmp);
    s.on('error', () => { try { res.end(); } catch {} });
    s.on('close', () => { try { fs.unlinkSync(tmp); } catch {} });
    res.on('close', () => { try { s.destroy(); fs.unlinkSync(tmp); } catch {} });
    s.pipe(res);
    console.log('[dbexport] snapshot dikirim (' + (fs.statSync(tmp).size / 1048576).toFixed(1) + 'MB)');
  } catch (e) {
    try { fs.unlinkSync(tmp); } catch {}
    console.log('[dbexport] gagal:', String(e.message || e).slice(0, 100));
    if (!res.headersSent) res.status(500).end();
  }
});

app.get('/healthz', (req, res) => res.type('text/plain').send('ok'));
app.get('/sw.js', (req, res) => {
  const sw = fs.readFileSync('public/sw.js', 'utf8').replace(/const CACHE = '[^']*'/, `const CACHE = 'ryora-${deployVer}'`);
  // no-cache = revalidate tiap cek — tanpa ini browser boleh simpan sw.js lama sampai 24 jam
  // (heuristic caching) dan update deploy tak pernah sampai ke HP user tepat waktu.
  res.set('Cache-Control', 'no-cache').type('application/javascript').send(sw);
});
app.get('/landing', (req, res) => res.sendFile(process.cwd() + '/public/landing.html'));
app.use(express.static('public'));

const auth = (req, res, next) => {
  const token = req.headers['x-token'];
  const u = token ? store.userByToken(token) : null;
  if (!u) return res.status(401).json({ error: 'unauthorized' });
  req.user = u; next();
};

// --- Auth & Pairing ---
const regAttempts = new Map(); // ip -> {n, reset} — anti spam akun
app.post('/api/register', (req, res) => {
  const now = Date.now(), ip = req.ip || 'x', a = regAttempts.get(ip);
  if (a && now < a.reset && a.n >= 20) return res.status(429).json({ error: 'terlalu banyak — coba lagi nanti' });
  regAttempts.set(ip, { n: (a && now < a.reset ? a.n : 0) + 1, reset: a && now < a.reset ? a.reset : now + 3600000 });
  const { name } = req.body || {};
  if (!name?.trim()) return res.status(400).json({ error: 'nama wajib' });
  const u = store.createUser(name.trim().slice(0, 30));
  res.json({ token: u.token, user: { id: u.id, name: u.name } });
});

app.post('/api/pair/create', auth, (req, res) => {
  if (req.user.pair_id) return res.status(400).json({ error: 'sudah dalam pair' });
  res.json({ code: store.createPair(req.user.id).code });
});

app.post('/api/pair/join', auth, rateLimit('pj',10,60000), (req, res) => {
  if (req.user.pair_id) {
    const p = store.pairOf(req.user.id);
    if (p?.status === 'sealed') return res.json({ sealed: true });
    // Punya pair 'waiting' (kode sendiri belum dipakai) → lepas dulu, boleh ganti pakai kode pasangan
    if (p) store.breakPair(p.id);
  }
  const p = store.joinPair(req.user.id, req.body?.code || '');
  if (p === 'expired') return res.status(410).json({ error: 'kode kedaluwarsa (>24 jam), minta kode baru' });
  if (!p) return res.status(404).json({ error: 'kode tidak valid atau sudah dipakai' });
  res.json({ sealed: true });
});

app.post('/api/pair/break', auth, (req, res) => {
  if (req.user.pair_id) store.breakPair(req.user.pair_id);
  res.json({ ok: true });
});

app.get('/api/me', auth, (req, res) => {
  const partner = req.user.pair_id ? store.partnerOf(req.user) : null;
  const pair = req.user.pair_id ? store.pairOf(req.user.id) : null;
  res.json({ user: { id: req.user.id, name: req.user.name, avatar: req.user.avatar, pet_name: req.user.pet_name, bday: req.user.bday, dnd_from: req.user.dnd_from, dnd_to: req.user.dnd_to, ai_enabled: !!req.user.ai_enabled, mood: req.user.mood, ai_name: req.user.ai_name, ai_gender: req.user.ai_gender, status: req.user.status, gender: req.user.gender }, pair, partner, online: partner ? online.has(partner.id) : false, partnerBattery: partner ? (batt.get(partner.id) ?? null) : null, partnerLastSeen: partner?.last_seen ?? null });
});

app.post('/api/ai/toggle', auth, (req, res) => {
  store.setAi(req.user.id, !!req.body?.on);
  res.json({ ok: true });
});

app.post('/api/mood', auth, (req, res) => {
  const mood = String(req.body?.mood || '').slice(0, 8);
  store.setMood(req.user.id, mood);
  if (req.user.pair_id) {
    store.logMood(req.user.id, req.user.pair_id, mood);
    io.to(req.user.pair_id).emit('partner:mood', { mood, uid: req.user.id });
  }
  res.json({ ok: true });
});

// mood 7 hari terakhir berdua — mood terakhir per hari
app.get('/api/mood/week', auth, (req, res) => {
  if (!req.user.pair_id) return res.json({ me: {}, them: {} });
  const partner = store.partnerOf(req.user);
  const rows = store.moodWeek(req.user.pair_id, Date.now() - 7 * 86400000);
  const me = {}, them = {};
  for (const r of rows) {
    const k = new Date(r.ts).toDateString();
    (r.user_id === req.user.id ? me : them)[k] = r.mood;
  }
  res.json({ me, them });
});

// --- Schedules ---
app.get('/api/schedules', auth, (req, res) => {
  if (!req.user.pair_id) return res.json([]);
  res.json(store.schedules(req.user.pair_id));
});
app.post('/api/schedules', auth, (req, res) => {
  const { title, note, start, end, notify, repeat } = req.body || {};
  const st = +start, en = end == null || end === '' ? null : +end;
  if (!req.user.pair_id || typeof title !== 'string' || !title.trim() || !Number.isFinite(st) || (end != null && end !== '' && !Number.isFinite(en))) return res.status(400).json({ error: 'invalid' });
  const rep = ['daily', 'weekly'].includes(repeat) ? repeat : null;
  store.addSchedule({ pair_id: req.user.pair_id, title: title.trim().slice(0, 80), note: String(note || '').slice(0, 200), start: st, end: en, notify, by: req.user.id, repeat: rep });
  io.to(req.user.pair_id).emit('schedules:changed');
  pushPartner(req.user, { title: '📅 LYNX LIFE', body: `${req.user.name} nambah jadwal: ${title.slice(0, 60)}`, tag: 'sched' });
  res.json({ ok: true });
});
app.delete('/api/schedules/:id', auth, (req, res) => {
  store.delSchedule(req.user.pair_id, req.params.id);
  io.to(req.user.pair_id).emit('schedules:changed');
  res.json({ ok: true });
});
// export .ics — jadwal masuk kalender HP (Google/Apple/Samsung)
app.get('/api/schedules.ics', auth, (req, res) => {
  const rows = req.user.pair_id ? store.schedules(req.user.pair_id) : [];
  const esc = s => String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const dt = t => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const evs = rows.map(s => [
    'BEGIN:VEVENT', `UID:${s.id}@lynxlife`, `DTSTAMP:${dt(Date.now())}`, `DTSTART:${dt(s.start_time)}`,
    s.end_time ? `DTEND:${dt(s.end_time)}` : null, `SUMMARY:${esc(s.title)}`,
    s.note ? `DESCRIPTION:${esc(s.note)}` : null,
    s.repeat === 'daily' ? 'RRULE:FREQ=DAILY' : s.repeat === 'weekly' ? 'RRULE:FREQ=WEEKLY' : null,
    'END:VEVENT',
  ].filter(Boolean).join('\r\n'));
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="lynx-jadwal.ics"');
  res.send(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LYNX LIFE by Ryora//ID', 'CALSCALE:GREGORIAN', ...evs, 'END:VCALENDAR'].join('\r\n'));
});

// --- Location ---
app.get('/api/partner/location', auth, (req, res) => {
  const p = store.partnerOf(req.user);
  if (!p) return res.json(null);
  res.json({ ...store.latestLoc(p.id), trail: store.trail(p.id, Date.now() - 3600000) });
});

// --- Miss you ---
app.get('/api/miss/stats', auth, (req, res) => {
  if (!req.user.pair_id) return res.json({ sent: 0, received: 0, streak: 0 });
  const week = Date.now() - 7 * 86400000;
  const p = store.partnerOf(req.user);
  res.json({ sent: store.missCount(req.user.pair_id, req.user.id, week), received: p ? store.missCount(req.user.pair_id, p.id, week) : 0, streak: store.missStreak(req.user.pair_id) });
});

app.get('/api/miss/history', auth, (req, res) => {
  if (!req.user.pair_id) return res.json([]);
  res.json(store.missHistory(req.user.pair_id));
});

// --- Daily couple features (Home dashboard) ---
const QUESTIONS = [
  'Kalau hari ini kita bisa pergi ke mana aja, kamu mau ke mana?',
  'Hal kecil apa yang pernah aku lakuin yang bikin kamu senyum?',
  'Lagu apa yang ngingetin kamu ke kita?',
  'Makanan apa yang paling pengen kamu makan bareng aku?',
  'Kalau lagi kangen, hal pertama yang kamu lakuin apa?',
  'Mimpi bareng kita yang pengen kamu wujudin duluan apa?',
  'Momen favorit kita sejauh ini apa?',
  'Kalau kita jadi karakter film, film apa?',
  'Hal yang paling kamu syukuri dari hubungan kita?',
  'Kalau bisa teleport ke aku sekarang, hal pertama yang kamu lakuin apa?',
  'Kebiasaan aku yang paling gemes menurut kamu?',
  'Liburan impian kita: pantai, gunung, atau kota?',
  'Pesan untuk aku 5 tahun dari sekarang?',
  'Film atau series yang pengen kamu tonton bareng aku?',
  'Hal apa yang bikin kamu ngerasa paling disayang?',
  'Kalau aku lagi sedih, cara terbaik menghiburku apa?',
  'Kata-kata aku yang paling kamu ingat?',
  'Kencan sempurna versi kamu kayak gimana?',
  'Hal baru yang pengen kita coba bareng?',
  'Kalau kita masak bareng, mau masak apa?',
  'Hari pertama kita connect — apa yang kamu ingat?',
  'Hal yang paling kamu kagumi dari aku?',
  'Lagu buat slow dance bareng?',
  'Musim favorit buat date?',
  'Kalau aku jadi hewan, hewan apa?',
  'Tradisi kecil yang pengen kamu mulai bareng aku?',
  'Hal yang pengen kamu ucapin tapi jarang diucapin?',
  'Akhir pekan ideal kita = ?',
  'Satu hal yang kamu janjiin untuk kita?',
  'Warna yang paling ngingetin kamu ke aku? Kenapa?',
];
const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);
const todayQ = () => QUESTIONS[Math.floor(Date.now() / 86400000) % QUESTIONS.length];

app.get('/api/home', auth, (req, res) => {
  const partner = req.user.pair_id ? store.partnerOf(req.user) : null;
  if (!req.user.pair_id || !partner) return res.json({});
  const day = dayKey();
  const ans = store.answers(req.user.pair_id, day);
  const pho = store.photos(req.user.pair_id, day);
  const mine = ans.find(a => a.user_id === req.user.id)?.text || null;
  const weekAgo = new Date(Date.now() - 7 * 86400000);
  const weekKey = weekAgo.toISOString().slice(0, 10);
  res.json({
    q: todayQ(),
    myAnswer: mine,
    theirAnswer: mine ? (ans.find(a => a.user_id === partner.id)?.text || null) : null, // reveal hanya setelah kamu jawab
    myNote: store.noteOf(req.user.id)?.text || '',
    theirNote: store.noteOf(partner.id)?.text || '',
    photos: pho.map(p => ({ mine: p.user_id === req.user.id, img: p.img, caption: p.caption, ts: p.ts, reacts: store.reactionsFor(req.user.pair_id, 'photo', day + ':' + p.user_id).map(r => ({ emoji: r.emoji, mine: r.user_id === req.user.id })) })),
    answerReacts: store.reactionsFor(req.user.pair_id, 'answer', day).map(r => ({ emoji: r.emoji, mine: r.user_id === req.user.id })),
    streak: store.missStreak(req.user.pair_id),
    loveStreak: store.loveStreak(req.user.pair_id),
    week: store.weekWrap(req.user.pair_id),
    love: store.loveToday(req.user.pair_id, day).reduce((o, r) => ({ ...o, [r.user_id === req.user.id ? 'mine' : 'theirs']: r.value }), { mine: null, theirs: null }),
    loveWeek: store.loveWeek(req.user.pair_id, dayKey(new Date(Date.now() - 6 * 86400000))),
    feed: store.feed(req.user.pair_id, 8).map(f => ({ ...f, mine: f.uid === req.user.id, who: f.uid === req.user.id ? req.user.name : partner.name })),
    recap: {
      miss: store.missCount(req.user.pair_id, req.user.id, weekAgo.getTime()) + store.missCount(req.user.pair_id, partner.id, weekAgo.getTime()),
      sched: store.schedules(req.user.pair_id).filter(s => s.start_time >= weekAgo.getTime() && s.start_time <= Date.now()).length,
      photo: store.photosSince(req.user.pair_id, weekKey),
      ans: store.answersSince(req.user.pair_id, weekKey),
    },
  });
});

// --- Bucket list bersama ---
app.get('/api/bucket', auth, (req, res) => {
  if (!req.user.pair_id) return res.json([]);
  res.json(store.bucket(req.user.pair_id));
});
app.post('/api/bucket', auth, (req, res) => {
  if (!req.user.pair_id || !req.body?.text?.trim()) return res.status(400).json({ error: 'invalid' });
  store.addBucket(req.user.pair_id, req.body.text.trim().slice(0, 120), req.user.id);
  io.to(req.user.pair_id).emit('bucket:changed');
  res.json({ ok: true });
});
app.post('/api/bucket/:id/toggle', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'invalid' });
  const item = store.bucket(req.user.pair_id).find(b => b.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'not found' });
  store.setBucketDone(req.user.pair_id, item.id, !item.done);
  io.to(req.user.pair_id).emit('bucket:changed');
  res.json({ ok: true });
});
app.delete('/api/bucket/:id', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'invalid' });
  store.delBucket(req.user.pair_id, req.params.id);
  io.to(req.user.pair_id).emit('bucket:changed');
  res.json({ ok: true });
});

// --- OSM proxy: tiles + reverse geocode (hindari 403/rate-limit/UA-block di device user) ---
const OSM_UA = { 'User-Agent': 'LYNXLIFE/1.0 (couple app; ryora.lyrebird-butterfly.ts.net)' };
const tileCache = new Map(); // 'z/x/y' -> {buf, ts}
app.get('/api/tile/:z/:x/:y.png', rateLimit('tile', 300, 60000), async (req, res) => {
  const { z, x, y } = req.params;
  if (!/^\d{1,2}$/.test(z) || !/^\d{1,5}$/.test(x) || !/^\d{1,5}$/.test(y) || +z > 19) return res.sendStatus(404);
  const key = `${z}/${x}/${y}`;
  const hit = tileCache.get(key);
  res.set('Cache-Control', 'public, max-age=86400').type('png');
  if (hit && Date.now() - hit.ts < 86400000) return res.send(hit.buf);
  try {
    const r = await fetch(`https://tile.openstreetmap.org/${key}.png`, { headers: OSM_UA });
    if (!r.ok) return res.sendStatus(r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    tileCache.set(key, { buf, ts: Date.now() });
    if (tileCache.size > 1500) tileCache.clear(); // anti memory leak
    res.send(buf);
  } catch { res.sendStatus(502); }
});
const geoCache = new Map(); // 'lat,lon' -> {j, ts}
app.get('/api/geo/rev', auth, rateLimit('geo', 30, 60000), async (req, res) => {
  const lat = parseFloat(req.query.lat), lon = parseFloat(req.query.lon);
  if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return res.status(400).json({ error: 'koordinat?' });
  const key = lat.toFixed(3) + ',' + lon.toFixed(3);
  const hit = geoCache.get(key);
  if (hit && Date.now() - hit.ts < 21600000) return res.json(hit.j);
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&zoom=16&format=jsonv2&accept-language=id`, { headers: OSM_UA });
    if (!r.ok) return res.sendStatus(r.status);
    const j = await r.json();
    geoCache.set(key, { j, ts: Date.now() });
    if (geoCache.size > 500) geoCache.clear();
    res.json(j);
  } catch { res.sendStatus(502); }
});

app.get('/api/weather', auth, async (req, res) => {
  const myLoc = store.latestLoc(req.user.id);
  const partner = req.user.pair_id ? store.partnerOf(req.user) : null;
  const pLoc = partner ? store.latestLoc(partner.id) : null;
  const out = { me: null, partner: null };
  try {
    const { weatherFor } = await import('./ai.js');
    if (myLoc?.lat) out.me = await weatherFor(myLoc.lat, myLoc.lng);
    if (pLoc?.lat) out.partner = await weatherFor(pLoc.lat, pLoc.lng);
  } catch {}
  res.json(out);
});

// Jadwal sholat berdua — MyQuran (API lokal Indonesia) via prayerFor, lokasi dari share-loc.
// Null per sisi kalau lokasi belum di-share / daerah tidak ada di MyQuran — strip hide, bukan error.
app.get('/api/prayer', auth, rateLimit('prayer', 30, 60000), async (req, res) => {
  const myLoc = store.latestLoc(req.user.id);
  const partner = req.user.pair_id ? store.partnerOf(req.user) : null;
  const pLoc = partner ? store.latestLoc(partner.id) : null;
  const out = { me: null, partner: null };
  try {
    const { prayerFor } = await import('./ai.js');
    if (myLoc?.lat) out.me = await prayerFor(myLoc.lat, myLoc.lng);
    if (pLoc?.lat) out.partner = await prayerFor(pLoc.lat, pLoc.lng);
  } catch {}
  res.json(out);
});

// --- tempat favorit ---
app.get('/api/pins', auth, (req, res) => {
  if (!req.user.pair_id) return res.json([]);
  res.json(store.pins(req.user.pair_id).map(p => ({ ...p, mine: p.user_id === req.user.id })));
});
app.post('/api/pin', auth, (req, res) => {
  const { name, lat, lng } = req.body || {};
  const la = +lat, ln = +lng;
  if (!req.user.pair_id || typeof name !== 'string' || !name.trim() || !Number.isFinite(la) || !Number.isFinite(ln) || Math.abs(la) > 90 || Math.abs(ln) > 180) return res.status(400).json({ error: 'invalid' });
  store.addPin(req.user.pair_id, req.user.id, name.trim().slice(0, 60), la, ln);
  io.to(req.user.pair_id).emit('pins:changed');
  res.json({ ok: true });
});
app.delete('/api/pin/:id', auth, (req, res) => {
  if (!req.user.pair_id) return res.json({ ok: true });
  store.delPin(req.user.pair_id, req.params.id, req.user.id);
  io.to(req.user.pair_id).emit('pins:changed');
  res.json({ ok: true });
});
// tempel foto kenangan ke pin — siapa pun dari kalian boleh
app.put('/api/pin/:id/photo', auth, (req, res) => {
  const img = String(req.body?.img || '');
  if (!req.user.pair_id || !isDataImage(img) || img.length > 1400000) return res.status(400).json({ error: 'invalid' });
  store.pinPhoto(req.user.pair_id, req.params.id, img);
  io.to(req.user.pair_id).emit('pins:changed');
  res.json({ ok: true });
});

// --- mini-chat pasangan ---
app.get('/api/msgs', auth, (req, res) => {
  if (!req.user.pair_id) return res.json([]);
  const n = Math.min(5000, Math.max(1, +req.query.n || 80));
  res.json(store.cmsgs(req.user.pair_id, n).map(m => ({ ...m, mine: m.user_id === req.user.id })));
});
// cari pesan — buat search bar di chat
app.get('/api/msgs/search', auth, (req, res) => {
  if (!req.user.pair_id) return res.json([]);
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json([]);
  res.json(store.searchCmsgs(req.user.pair_id, q).map(m => ({ ...m, mine: m.user_id === req.user.id })));
});
// --- GROUP AI shared: parsing meta + responder persona-aware ---
// Tiap user punya bestie sendiri (ai_name/ai_gender). Di grup, bestie yang dipanggil
// adalah bestie dari user yang namanya disebut / yang punya pesan AI yg di-reply.
const pmeta = (m) => { try { return m?.meta ? JSON.parse(m.meta) : null; } catch { return null; } };
const aiNameOf = (u) => u?.ai_name || 'Bestie';
const groupLogText = (pairId, n = 12) => store.cmsgs(pairId, n).map(m => {
  const who = m.user_id === 'ai' ? (pmeta(m)?.ai || 'Bestie') + ' (bestie)' : (m.from_name || '?');
  const txt = m.kind === 'img' ? '[foto]' : m.kind === 'stk' ? '[stiker]' : String(m.text || '').slice(0, 160);
  return who + ': ' + txt;
}).join('\n');

// inti responder grup — bestie milik personaOwner yang bicara.
// instr = framing giliran ini (siapa manggil, konteks reply/banter).
async function groupAIReply(pairId, personaOwner, otherUser, instr, chain = 0) {
  const nowC = Date.now();
  const week = nowC - 7 * 86400000;
  const ctx = {
    user: personaOwner, partner: otherUser,
    schedules: store.schedules(pairId),
    loc: otherUser ? store.latestLoc(otherUser.id) : null,
    myLoc: store.latestLoc(personaOwner.id),
    pairCreatedAt: store.pairOf(personaOwner.id)?.created_at,
    missSent: store.missCount(pairId, personaOwner.id, week),
    missRecv: otherUser ? store.missCount(pairId, otherUser.id, week) : 0,
    aiName: personaOwner.ai_name, aiGender: personaOwner.ai_gender,
    facts: store.facts(personaOwner.id),
    history: [],
    mood: personaOwner.mood, partnerMood: otherUser?.mood,
    partnerSeen: otherUser?.last_seen, partnerStatus: otherUser?.status,
    feed: store.feed(pairId, 4).map(f => ({ mine: f.uid === personaOwner.id, who: f.uid === personaOwner.id ? personaOwner.name : otherUser?.name, text: f.text })),
    group: true,
  };
  const who = aiNameOf(personaOwner);
  const glog = groupLogText(pairId) || '(belum ada percakapan)';
  io.to(pairId).emit('ai:typing', { who });
  const { aiChat, geminiStream: gs } = await import('./ai.js');
  const gmsg = '[mode group — percakapan grup terakhir:\n' + glog + '\n---\n' + instr + ']';
  let acc = '', ok = false;
  try {
    for await (const chunk of gs(ctx, gmsg)) {
      acc += chunk; ok = true;
      io.to(pairId).emit('ai:gchunk', { text: acc, who });
    }
  } catch {}
  if (!ok) {
    try { const r = await aiChat(personaOwner, otherUser, ctx.schedules, ctx, gmsg); acc = r?.reply || ''; } catch {}
  }
  acc = String(acc || '').trim();
  if (!acc) { io.to(pairId).emit('ai:typing', { who, stop: true }); return null; }
  const meta = { ai: who, chain };
  const aid = store.addCMsg(pairId, 'ai', acc, 'ai', meta);
  io.to(pairId).emit('msg:new', { id: aid, from: who, text: acc, kind: 'ai', uid: 'ai', ts: Date.now(), meta });
  return acc;
}

// banter AI↔AI: bestie satunya boleh nimpalin kalau disebut namanya (atau sesekali spontan).
// cap keras chain 2 volley per trigger user — anti loop tanpa ujung + hemat API.
async function banterLoop(pairId, firstOwner, firstText) {
  let speakerOwner = firstOwner, text = firstText, chain = 0;
  while (chain < 2) {
    const otherOwner = store.partnerOf(speakerOwner);
    if (!otherOwner) return;
    const otherNm = aiNameOf(otherOwner).toLowerCase();
    const mentioned = otherNm.length > 2 && text.toLowerCase().includes(otherNm);
    const randomChime = chain === 0 && Math.random() < 0.22;
    if (!mentioned && !randomChime) return;
    await new Promise(r => setTimeout(r, 1100 + Math.random() * 1400));
    const spkNm = aiNameOf(speakerOwner);
    const instr = mentioned
      ? spkNm + ' (bestie-nya ' + speakerOwner.name + ') baru aja nyebut kamu di grup. Tanggapi dia singkat 1-2 kalimat — boleh godain balik atau setuju, jangan ngulang omongan dia, jangan ceramah.'
      : spkNm + ' (bestie-nya ' + speakerOwner.name + ') baru aja nimbrung di grup. Nimpalin singkat 1 kalimat aja sebagai bestie-nya ' + otherOwner.name + ' — reaksi natural kayak temen satu geng, jangan nasihat.';
    const acc = await groupAIReply(pairId, otherOwner, speakerOwner, instr, chain + 1);
    if (!acc) return;
    speakerOwner = otherOwner; text = acc; chain++;
  }
}

// --- bestie proaktif nimbrung group di momen spesial (bukan dipanggil) ---
// cap keras: max 1x per 5 jam per pair biar nggak spam — milestone langka boleh nembus sekali
const lastChime = new Map();
function groupChime(pairId, u, moment, breakthrough) {
  const nowC = Date.now();
  if (nowC - (lastChime.get(pairId) || 0) < 5 * 3600e3) return;
  lastChime.set(pairId, nowC);
  (async () => {
    try {
      const partner = store.partnerOf(u);
      const instr = 'kamu TIDAK dipanggil, ini momen spesial: ' + moment + '. Komen spontan 1 kalimat aja sebagai bestie mereka berdua — reaksi natural kayak temen yang kebetulan lihat, jangan nasihat, jangan panjang';
      await groupAIReply(pairId, u, partner, instr, 0);
    } catch {}
  })();
}

app.post('/api/msg', auth, rateLimit('msg',60,60000), (req, res) => {
  const kind = ['img', 'stk'].includes(req.body?.kind) ? req.body.kind : 'text';
  const text = String(req.body?.text || '').slice(0, kind === 'img' ? 1400000 : 500).trim();
  if (!req.user.pair_id || !text) return res.status(400).json({ error: 'invalid' });
  if (kind === 'img' && !isDataImage(text)) return res.status(400).json({ error: 'invalid' });
  if (kind === 'stk' && !/^\/(m-(cewe|cowo)-(wave|love|phone|cal)|couple-(wave|love|phone|cal))\.png$/.test(text)) return res.status(400).json({ error: 'invalid' });
  const now = Date.now();
  if (now - (lastMiss.get('m' + req.user.id) || 0) < 300) return res.json({ ok: true });
  lastMiss.set('m' + req.user.id, now);
  const prevTs = store.lastCmsgTs(req.user.pair_id);
  // reply-to: validasi pesan target memang ada di pair ini
  let meta = null;
  const replyId = typeof req.body?.reply === 'string' ? req.body.reply.slice(0, 40) : null;
  const replyRow = replyId ? store.cmsg(req.user.pair_id, replyId) : null;
  if (replyRow) meta = { reply: replyRow.id };
  const mid = store.addCMsg(req.user.pair_id, req.user.id, text, kind, meta);
  io.to(req.user.pair_id).emit('msg:new', { id: mid, from: req.user.name, text, kind, uid: req.user.id, ts: now, meta });
  pushPartner(req.user, { title: '💬 ' + req.user.name, body: kind === 'img' ? '📷 kirim foto' : kind === 'stk' ? '😽 kirim stiker' : text.slice(0, 120), tag: 'chat' });
  res.json({ ok: true });

  // --- GROUP AI conversational: bestie nimbrung kalau dipanggil ATAU pesannya di-reply ---
  // trigger: /ai …, sebut nama bestie sendiri, sebut nama bestie pasangan, atau reply pesan bestie.
  // responder = persona yang tepat; konteks = log grup asli (bukan history privat) — nyambung, bukan satu arah.
  if (kind === 'text') {
    const low = text.toLowerCase();
    const slash = low.startsWith('/ai');
    const partner0 = store.partnerOf(req.user);
    const ownNm = (req.user.ai_name || '').toLowerCase();
    const parNm = (partner0?.ai_name || '').toLowerCase();
    const replyMeta = replyRow ? pmeta(replyRow) : null;
    const replyAiNm = replyRow?.user_id === 'ai' ? (replyMeta?.ai || '').toLowerCase() : '';
    let personaOwner = null;
    if (slash || (ownNm.length > 2 && low.includes(ownNm))) personaOwner = req.user;
    else if (parNm.length > 2 && low.includes(parNm)) personaOwner = partner0;
    else if (replyAiNm) personaOwner = (parNm && replyAiNm === parNm) ? partner0 : req.user;
    const clean = slash ? text.replace(/^\/ai[,:\s]*/i, '').trim() : text;
    if (personaOwner && clean && now - (lastMiss.get('gai' + req.user.pair_id) || 0) > 4000) {
      lastMiss.set('gai' + req.user.pair_id, now);
      const pairId = req.user.pair_id;
      (async () => {
        try {
          const otherUser = personaOwner.id === req.user.id ? partner0 : req.user;
          let instr = req.user.name + ' bilang ke kamu di grup: "' + clean.slice(0, 300) + '" — jawab natural sebagai bestie, ' + (otherUser?.name || 'pasangannya') + ' juga baca.';
          if (personaOwner.id !== req.user.id) instr += ' (catatan: kamu sebenernya bestie-nya ' + personaOwner.name + ', tapi ' + req.user.name + ' manggil kamu — tetep jawab sebagai diri kamu)';
          if (replyRow) {
            const rtxt = replyRow.kind === 'text' || replyRow.kind === 'ai' ? String(replyRow.text).slice(0, 90) : '[' + replyRow.kind + ']';
            const rwho = replyRow.user_id === 'ai' ? (replyMeta?.ai || 'bestie') + ' (bestie)' : (replyRow.user_id === req.user.id ? 'dirinya sendiri' : (partner0?.name || 'pasangan'));
            instr = req.user.name + ' membalas pesan ' + rwho + ' "' + rtxt + '" dengan: "' + clean.slice(0, 300) + '" — jawab nyambung sama konteks yang di-reply, natural sebagai bestie di grup.';
          }
          const acc = await groupAIReply(pairId, personaOwner, otherUser, instr, 0);
          if (acc) {
            store.addChatMsg(personaOwner.id, 'user', clean);
            store.addChatMsg(personaOwner.id, 'model', acc);
            await banterLoop(pairId, personaOwner, acc);
          }
        } catch {}
      })();
    }
  }

  // --- momen proaktif: bestie nimbrung sendiri tanpa dipanggil ---
  if (kind === 'text' || kind === 'stk') {
    const silH = prevTs ? (now - prevTs) / 3600e3 : 999;
    const pca = store.pairOf(req.user.id)?.created_at;
    const daysT = pca ? Math.floor((now - pca) / 86400000) + 1 : 0;
    const sameDay = prevTs && new Date(prevTs).toDateString() === new Date(now).toDateString();
    if (daysT > 0 && daysT % 30 === 0 && !sameDay) {
      groupChime(req.user.pair_id, req.user, 'hari ini hari ke-' + daysT + ' kalian berdua! milestone banget', true);
    } else if (silH > 16 && silH < 999) {
      groupChime(req.user.pair_id, req.user, 'kalian abis ' + Math.round(silH) + ' jam nggak ngobrol sama sekali dan akhirnya ada yang muncul', false);
    } else if (!sameDay && Math.random() < 0.15) {
      groupChime(req.user.pair_id, req.user, 'ini chat pertama kalian hari ini — random sapaan pagi/hari buat berdua', false);
    }
  }
});
app.delete('/api/msg/:id', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'invalid' });
  store.delCMsg(req.user.pair_id, req.params.id, req.user.id);
  io.to(req.user.pair_id).emit('msg:del', { id: req.params.id });
  res.json({ ok: true });
});

// --- habit bareng — streak kalau dua-duanya check ---
app.get('/api/habits', auth, (req, res) => {
  if (!req.user.pair_id) return res.json([]);
  const partner = store.partnerOf(req.user);
  const cutoff = dayKey(new Date(Date.now() - 90 * 86400000));
  res.json(store.habits(req.user.pair_id).map(h => {
    const checks = store.habitChecks(h.id, cutoff);
    const days = new Set(checks.filter(c => partner && checks.some(x => x.habit_id === h.id && x.day === c.day && x.user_id === partner.id)).map(c => c.day));
    // streak: hari berurutan dihitung mundur — hari "lolos" kalau dua-duanya check;
    // hari ini belum check nggak langsung mutus streak
    let streak = 0;
    for (let i = 0; i < 90; i++) {
      const dk = dayKey(new Date(Date.now() - i * 86400000));
      if (days.has(dk)) streak++;
      else if (i > 0) break;
    }
    const today = dayKey();
    return { ...h, mine: checks.some(c => c.user_id === req.user.id && c.day === today), theirs: partner ? checks.some(c => c.user_id === partner.id && c.day === today) : false, streak };
  }));
});
app.post('/api/habit', auth, (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 60);
  if (!req.user.pair_id || !name) return res.status(400).json({ error: 'invalid' });
  if (store.habits(req.user.pair_id).length >= 8) return res.status(400).json({ error: 'max 8 habit' });
  store.addHabit(req.user.pair_id, req.user.id, name);
  io.to(req.user.pair_id).emit('home:changed');
  res.json({ ok: true });
});
app.post('/api/habit/:id/check', auth, (req, res) => {
  if (!req.user.pair_id) return res.json({ ok: true });
  const h = store.habits(req.user.pair_id).find(x => x.id === req.params.id);
  if (!h) return res.status(404).json({ error: 'not found' });
  const today = dayKey();
  const has = store.habitChecks(h.id, today).some(c => c.user_id === req.user.id && c.day === today);
  if (has) store.habitUncheck(h.id, req.user.id, today); else store.habitCheck(h.id, req.user.id, today);
  io.to(req.user.pair_id).emit('home:changed');
  if (!has) pushPartner(req.user, { title: '🎯 LYNX LIFE', body: `${req.user.name} udah ✓ "${h.name}" — giliran kamu!`, tag: 'habit' });
  res.json({ ok: true, checked: !has });
});
app.delete('/api/habit/:id', auth, (req, res) => {
  if (!req.user.pair_id) return res.json({ ok: true });
  store.delHabit(req.user.pair_id, req.params.id);
  io.to(req.user.pair_id).emit('home:changed');
  res.json({ ok: true });
});

// --- dompet kalian — uang harian (masuk/keluar pribadi) + tabungan bersama ---
app.get('/api/expenses', auth, (req, res) => {
  if (!req.user.pair_id) return res.json({ list: [], daily: {}, saving: {} });
  const now = new Date();
  const fromTs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const list = store.exps(req.user.pair_id, fromTs).map(e => ({ ...e, mine: e.user_id === req.user.id }));
  // harian: pemasukan/pengeluaran harian per orang; saving: pot nabung bersama (akumulatif, bukan per-bulan)
  const daily = { in: 0, out: 0, meIn: 0, meOut: 0, themIn: 0, themOut: 0 };
  for (const e of list) {
    if ((e.pot || 'daily') === 'saving') continue;
    daily[e.kind] += e.amount;
    const k = e.mine ? 'me' : 'them';
    daily[k + (e.kind === 'in' ? 'In' : 'Out')] += e.amount;
  }
  daily.balance = daily.in - daily.out;
  const slist = store.exps(req.user.pair_id, 0).filter(e => (e.pot || 'daily') === 'saving').map(e => ({ ...e, mine: e.user_id === req.user.id }));
  const saving = { balance: 0, me: 0, them: 0 };
  for (const e of slist) {
    const v = e.kind === 'in' ? e.amount : -e.amount;
    saving.balance += v;
    saving[e.mine ? 'me' : 'them'] += e.kind === 'in' ? e.amount : 0;
  }
  let goal = null;
  try { goal = JSON.parse(store.kvGet('goal:' + req.user.pair_id) || 'null'); } catch {}
  res.json({ list: list.filter(e => (e.pot || 'daily') === 'daily').slice(0, 60), slist: slist.slice(0, 60), daily, saving, goal });
});
// taman kalian — tumbuh dari semua interaksi berdua
app.get('/api/garden', auth, (req, res) => {
  if (!req.user.pair_id) return res.json({ xp: 0, level: 1, pct: 0, stage: 0 });
  const s = store.gardenXp(req.user.pair_id);
  const w = gardenWaterState(req.user.pair_id);
  const xp = s.miss + s.msgs * 2 + s.photos * 6 + s.mems * 8 + s.pins * 5 + s.habits * 4 + s.letters * 10 + s.saves * 2 + s.games * 3 + s.answers * 4 + (w.total || 0) * 4;
  const per = 80, level = Math.min(10, Math.floor(xp / per) + 1);
  const today = new Date().toISOString().slice(0, 10);
  const wateredMe = (w.log?.[req.user.id] || '').startsWith(today);
  const partnerEntry = Object.entries(w.log || {}).find(([uid]) => uid !== req.user.id);
  res.json({ xp, level, pct: level >= 10 ? 100 : Math.round(xp % per / per * 100), stage: Math.min(5, Math.floor((level - 1) / 2)), wateredMe, wateredPartner: !!(partnerEntry && partnerEntry[1].startsWith(today)), waters: w.total || 0 });
});
// siram tanaman — sekali sehari per orang, xp kecil tapi rutin ala Harvest Moon
function gardenWaterState(pairId) {
  try { const w = JSON.parse(store.kvGet('water:' + pairId) || 'null'); return w && typeof w === 'object' ? { total: w.total || 0, log: w.log || {} } : { total: 0, log: {} }; } catch { return { total: 0, log: {} }; }
}
app.post('/api/garden/water', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'no pair' });
  const w = gardenWaterState(req.user.pair_id);
  const today = new Date().toISOString().slice(0, 10);
  if ((w.log[req.user.id] || '').startsWith(today)) return res.json({ ok: false, already: true });
  w.log[req.user.id] = new Date().toISOString();
  w.total += 1;
  store.kvSet('water:' + req.user.pair_id, JSON.stringify(w));
  // batch 28: kebun terasa hidup — pasangan TAHU kamu baru nyiram (socket live + push)
  io.to(req.user.pair_id).emit('garden:watered', { by: req.user.name, uid: req.user.id, total: w.total });
  pushPartner(req.user, { title: '🌱 LYNX LIFE', body: `${req.user.name} baru nyiram tanaman kalian 💧`, tag: 'water' });
  res.json({ ok: true, total: w.total });
});
// ---------- batch 30: peliharaan bareng — anak lynx di kebun ----------
// state kv pet:<pairid>: { name, born, feeds, log:{uid:iso} } — stage murni fungsi feeds
const PET_STAGES = [
  { min: 0,  nm: 'Bayi lynx' },
  { min: 5,  nm: 'Anak lynx' },
  { min: 12, nm: 'Lynx remaja' },
  { min: 20, nm: 'Lynx dewasa' },
];
function petState(pairId) {
  try {
    const p = JSON.parse(store.kvGet('pet:' + pairId) || 'null');
    if (p && typeof p === 'object') return { name: p.name || 'Mochi', born: p.born, feeds: p.feeds || 0, log: p.log || {} };
  } catch {}
  return null;
}
function petEnsure(pairId) {
  let p = petState(pairId);
  if (!p) {
    p = { name: 'Mochi', born: new Date().toISOString(), feeds: 0, log: {} };
    store.kvSet('pet:' + pairId, JSON.stringify(p));
  }
  return p;
}
function petStage(feeds) {
  let st = 0;
  PET_STAGES.forEach((x, i) => { if (feeds >= x.min) st = i; });
  return st;
}
function petNext(feeds) {
  const nx = PET_STAGES.find(x => x.min > feeds);
  return nx ? nx.min : null; // null = sudah dewasa penuh
}
app.get('/api/pet', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'no pair' });
  const p = petEnsure(req.user.pair_id);
  const today = new Date().toISOString().slice(0, 10);
  const partner = store.partnerOf(req.user);
  const fedMe = (p.log[req.user.id] || '').startsWith(today);
  const fedPartner = partner ? (p.log[partner.id] || '').startsWith(today) : false;
  const stage = petStage(p.feeds), next = petNext(p.feeds);
  res.json({ name: p.name, feeds: p.feeds, stage, stageName: PET_STAGES[stage].nm, next, fedMe, fedPartner, born: p.born, hungry: !fedMe && !fedPartner });
});
app.post('/api/pet/feed', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'no pair' });
  const p = petEnsure(req.user.pair_id);
  const today = new Date().toISOString().slice(0, 10);
  if ((p.log[req.user.id] || '').startsWith(today)) return res.json({ ok: false, already: true });
  const before = petStage(p.feeds);
  p.log[req.user.id] = new Date().toISOString();
  p.feeds += 1;
  store.kvSet('pet:' + req.user.pair_id, JSON.stringify(p));
  const after = petStage(p.feeds);
  const grew = after > before;
  io.to(req.user.pair_id).emit('pet:update', { by: req.user.name, uid: req.user.id, feeds: p.feeds, grew, stage: after });
  pushPartner(req.user, { title: '🐾 LYNX LIFE', body: grew ? `${req.user.name} ngasih makan ${p.name} — dia TUMBUH jadi ${PET_STAGES[after].nm}! 🎉` : `${req.user.name} baru ngasih makan ${p.name} 🍖`, tag: 'pet' });
  res.json({ ok: true, feeds: p.feeds, grew, stage: after });
});
app.post('/api/pet/name', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'no pair' });
  const nm = String(req.body?.name || '').trim().slice(0, 18);
  if (!nm) return res.json({ ok: false, error: 'nama kosong' });
  const p = petEnsure(req.user.pair_id);
  p.name = nm;
  store.kvSet('pet:' + req.user.pair_id, JSON.stringify(p));
  io.to(req.user.pair_id).emit('pet:update', { by: req.user.name, uid: req.user.id, feeds: p.feeds, renamed: nm });
  res.json({ ok: true, name: nm });
});
// galeri — semua media kalian (memori, chat, foto harian, pin) satu tempat
app.get('/api/gallery', auth, (req, res) => {
  if (!req.user.pair_id) return res.json({ list: [] });
  res.json({ list: store.gallery(req.user.pair_id) });
});
// target nabung bareng
app.post('/api/goal', auth, (req, res) => {
  const amount = Math.round(Math.abs(+req.body?.amount || 0));
  const name = String(req.body?.name || '').trim().slice(0, 60);
  if (!req.user.pair_id || !amount) return res.status(400).json({ error: 'invalid' });
  store.kvSet('goal:' + req.user.pair_id, JSON.stringify({ name, amount }));
  io.to(req.user.pair_id).emit('home:changed');
  pushPartner(req.user, { title: '🎯 LYNX LIFE', body: `${req.user.name} pasang target nabung "${name || 'bersama'}" Rp ${amount.toLocaleString('id-ID')}!`, tag: 'goal' });
  res.json({ ok: true });
});
app.delete('/api/goal', auth, (req, res) => {
  if (!req.user.pair_id) return res.json({ ok: true });
  store.kvSet('goal:' + req.user.pair_id, 'null');
  io.to(req.user.pair_id).emit('home:changed');
  res.json({ ok: true });
});
app.post('/api/expense', auth, (req, res) => {
  const kind = req.body?.kind === 'in' ? 'in' : 'out';
  const pot = req.body?.pot === 'saving' ? 'saving' : 'daily';
  const amount = Math.round(Math.abs(+req.body?.amount || 0));
  const note = String(req.body?.note || '').trim().slice(0, 80);
  if (!req.user.pair_id || !amount || amount > 1e9) return res.status(400).json({ error: 'invalid' });
  store.addExp(req.user.pair_id, req.user.id, kind, amount, note, pot);
  io.to(req.user.pair_id).emit('home:changed');
  const lbl = pot === 'saving' ? (kind === 'in' ? 'nabung ke tabungan bersama' : 'ambil dari tabungan bersama') : (kind === 'out' ? 'pengeluaran' : 'pemasukan');
  pushPartner(req.user, { title: (pot === 'saving' ? '🏦' : '💰') + ' LYNX LIFE', body: `${req.user.name} ${lbl} Rp ${amount.toLocaleString('id-ID')}${note ? ` — ${note}` : ''}`, tag: 'exp' });
  res.json({ ok: true });
});
app.delete('/api/expense/:id', auth, (req, res) => {
  if (!req.user.pair_id) return res.json({ ok: true });
  store.delExp(req.user.pair_id, req.params.id, req.user.id);
  io.to(req.user.pair_id).emit('home:changed');
  res.json({ ok: true });
});

// --- LOVE LEAGUE — poin aktivitas berdua bulan ini + tier ---
app.get('/api/league', auth, (req, res) => {
  if (!req.user.pair_id) return res.json({ me: null, them: null });
  const partner = store.partnerOf(req.user);
  const now = new Date();
  const since = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const c = store.leagueCounts(req.user.pair_id, since);
  const pts = {};
  const add = (arr, w) => (arr || []).forEach(r => { pts[r.uid] = (pts[r.uid] || 0) + r.n * w; });
  add(c.miss, 1); add(c.games, 3); add(c.photos, 2); add(c.memories, 3);
  add(c.msgs, 1); add(c.habits, 2); add(c.letters, 5); add(c.pins, 2);
  const tier = (p) => p >= 150 ? ['👑', 'Lynx Legend'] : p >= 80 ? ['🐯', 'Lynx Hunter'] : p >= 30 ? ['🐾', 'Lynx Paw'] : ['🐣', 'Lynx Cub'];
  const pack = (uid, name) => { const p = pts[uid] || 0; const [e, t] = tier(p); return { name, pts: p, tier: t, icon: e, next: p >= 150 ? null : p >= 80 ? 150 : p >= 30 ? 80 : 30 }; };
  res.json({ me: pack(req.user.id, req.user.name), them: partner ? pack(partner.id, partner.name) : null });
});

// --- leaderboard mingguan ---
app.get('/api/scores/week', auth, (req, res) => {
  if (!req.user.pair_id) return res.json({});
  const rows = store.scoreWeek(req.user.pair_id, Date.now() - 7 * 86400000);
  const p = store.partnerOf(req.user);
  const out = {};
  for (const r of rows) {
    out[r.game] = out[r.game] || { me: 0, them: 0, draw: 0 };
    if (r.winner_id === 'draw') out[r.game].draw += r.n;
    else if (r.winner_id === req.user.id) out[r.game].me += r.n;
    else if (p && r.winner_id === p.id) out[r.game].them += r.n;
  }
  res.json(out);
});

// --- quiz "seberapa kenal" — 40 soal pilihan ganda, 5 soal rotasi per hari ---
const QUIZ_BANK = [
  { q: 'makanan favoritku?', o: ['🍜 mie ayam', '🍗 ayam geprek', '🍕 pizza', '🍚 nasi goreng'] },
  { q: 'minuman andalanku?', o: ['☕ kopi', '🧋 boba', '🍵 teh', '🥛 susu'] },
  { q: 'kalau lagi bete aku maunya?', o: ['🎧 dengerin lagu', '😴 tidur', '🍟 ngemil', '💬 cerita ke kamu'] },
  { q: 'genre film favoritku?', o: ['💘 romance', '👻 horror', '😂 komedi', '💥 action'] },
  { q: 'liburan impianku?', o: ['🏖️ pantai', '⛰️ gunung', '🌆 kota besar', '🏯 luar negeri'] },
  { q: 'aku paling suka dibangunin pagi pakai?', o: ['😘 ucapan sayang', '☕ kopi/teh', '📱 chat lucu', '🍳 sarapan'] },
  { q: 'kalau dapat THR aku pertama beliin?', o: ['👕 baju baru', '📱 gadget', '🍖 makan enak', '💝 hadiah buat kamu'] },
  { q: 'musik yang paling sering kuputar?', o: ['🎵 pop Indo', '🎸 rock', '🎤 dangdut', '🎶 barat galau'] },
  { q: 'kalau marah aku biasanya?', o: ['🤫 diem dulu', '💬 langsung bilang', '😤 drama dikit', '🚶 pergi dulu'] },
  { q: 'tempat paling nyaman buatku?', o: ['🛏️ kamar', '🏠 rumah kamu', '🏞️ alam', '🛋️ ruang tamu'] },
  { q: 'hp atau dompet ketinggalan, aku panik duluan?', o: ['📱 hp', '👛 dompet', '🤷 santai aja', '😱 dua-duanya'] },
  { q: 'aku tim?', o: ['🌅 morning person', '🌙 night owl', '😴 tidur aja', '🤔 tergantung mood'] },
  { q: 'camilan favoritku?', o: ['🍫 coklat', '🍿 popcorn', '🍟 kentang', '🍬 permen'] },
  { q: 'kalau hujan aku penginnya?', o: ['☕ minum hangat', '😴 pelukan tidur', '🌧️ main hujan', '🎬 nonton film'] },
  { q: 'superpower yang kupilih?', o: ['🕊️ terbang', '👻 ngilang', '⏰ ulang waktu', '💭 baca pikiran'] },
  { q: 'hal kecil yang bikin aku senyum?', o: ['💬 chat tiba-tiba', '🤗 pelukan', '🍬 jajan dibeliin', '😂 meme lucu'] },
  { q: 'aku paling takut?', o: ['👻 hantu', '🕷️ serangga', '🏥 sendirian', '🐍 ular'] },
  { q: 'warna favoritku?', o: ['💗 pink', '💜 ungu', '💙 biru', '🖤 hitam'] },
  { q: 'kalau kangen parah aku biasanya?', o: ['📱 spam chat', '📞 langsung nelpon', '😶 diem liatin fotomu', '🎵 dengerin lagu kita'] },
  { q: 'peliharaan impianku?', o: ['🐱 kucing', '🐶 anjing', '🐹 hamster', '🐰 kelinci'] },
  { q: 'aku lebih suka dikasih?', o: ['💐 bunga', '🍫 coklat', '💌 surat', '🎁 barang lucu'] },
  { q: 'masa kecilku paling sering?', o: ['📺 nonton kartun', '⚽ main di luar', '🎮 main game', '📚 baca komik'] },
  { q: 'kalau nangis aku maunya?', o: ['🤗 dipeluk', '💬 didengerin', '🍦 dibeliin es krim', '😶 dibiarin sendiri dulu'] },
  { q: 'transportasi favoritku?', o: ['🛵 motor', '🚗 mobil', '🚆 kereta', '✈️ pesawat'] },
  { q: 'aku tipe kalau belanja?', o: ['🛒 langsung beli', '🤔 mikir lama', '📋 bandingin dulu', '💸 jarang belanja'] },
  { q: 'dessert favoritku?', o: ['🍦 es krim', '🍰 cake', '🍮 puding', '🧁 cupcake'] },
  { q: 'kalau weekend kosong aku maunya?', o: ['😴 rebahan', '🛵 jalan-jalan', '🍳 masak bareng', '🎬 nonton bareng'] },
  { q: 'aku paling suka musim?', o: ['☀️ kemarau', '🌧️ hujan', '🌸 semi', '❄️ dingin'] },
  { q: 'hal yang bikin aku langsung luluh?', o: ['🥹 kata-kata manis', '🤗 kejutan kecil', '💆 pijatan', '🍜 dibikinin makanan'] },
  { q: 'kalau jadi miliarder aku beli duluan?', o: ['🏠 rumah buat kita', '🚗 mobil', '🌏 tiket keliling dunia', '💼 usaha'] },
  { q: 'aku tim sosmed?', o: ['📸 Instagram', '🎵 TikTok', '💬 WhatsApp aja', '🐦 X/Twitter'] },
  { q: 'bakat rahasiaku?', o: ['🎤 nyanyi', '💃 nari', '🎨 gambar', '🍳 masak'] },
  { q: 'kalau kamu telat aku?', o: ['😤 sebel dulu', '🥺 khawatir', '📱 spam chat', '😌 santai nunggu'] },
  { q: 'nongkrong favku?', o: ['🏪 warkop/angkringan', '☕ cafe', '🛍️ mall', '🏠 di rumah aja'] },
  { q: 'aku mau dipanggil?', o: ['💖 sayang', '😘 cintaku', '👑 baby/kakak', '🐻 nama panggilan lucu'] },
  { q: 'olahraga yang kusukai?', o: ['🏃 lari', '🏸 badminton', '⚽ futsal', '🧘 yoga'] },
  { q: 'kalau lagi sulit aku cerita ke?', o: ['💑 kamu', '👭 sahabat', '👨‍👩‍👧 keluarga', '📓 diem simpan sendiri'] },
  { q: 'hadiah paling berkesan?', o: ['💌 surat tulis tangan', '📸 foto bareng', '🎁 barang favorit', '🤗 kehadiran'] },
  { q: 'aku tim nasi?', o: ['🍚 nasi banyak', '🍜 mie aja', '🍞 roti', '🥗 lauk doyan'] },
  { q: 'mimpi terbesar kita nanti?', o: ['🏠 rumah sendiri', '👨‍👩‍👧 keluarga kecil', '🌏 jalan-jalan bareng', '💍 nikah tahun depan'] },
];
const QUIZ_N = 5;
const quizToday = () => { const dn = Math.floor(Date.parse(dayKey()) / 864e5), off = (dn * QUIZ_N) % QUIZ_BANK.length; return [...Array(QUIZ_N)].map((_, i) => QUIZ_BANK[(off + i) % QUIZ_BANK.length]); };
app.get('/api/quiz', auth, (req, res) => {
  const qs = quizToday();
  if (!req.user.pair_id) return res.json({ qs });
  const day = dayKey(), p = store.partnerOf(req.user);
  const mine = store.quizGet(req.user.pair_id, day, req.user.id);
  const theirs = p ? store.quizGet(req.user.pair_id, day, p.id) : null;
  const myGuesses = theirs ? store.quizGuessGet(theirs.id, req.user.id) : null;
  const theirGuesses = mine && p ? store.quizGuessGet(mine.id, p.id) : null;
  res.json({
    qs,
    mine: mine ? { answers: JSON.parse(mine.answers), theirGuesses: theirGuesses ? JSON.parse(theirGuesses.guesses) : null, theirName: p?.name } : null,
    theirs: theirs ? { by: theirs.by_name, answers: myGuesses ? JSON.parse(theirs.answers) : null, myGuesses: myGuesses ? JSON.parse(myGuesses.guesses) : null } : null,
  });
});
const validQuizIdx = arr => arr.length === QUIZ_N && arr.every(a => ['0', '1', '2', '3'].includes(String(a)));
app.post('/api/quiz', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'no pair' });
  const ans = (req.body?.answers || []).slice(0, QUIZ_N).map(a => String(a));
  if (!validQuizIdx(ans)) return res.status(400).json({ error: 'invalid' });
  store.quizSet(req.user.pair_id, dayKey(), req.user.id, ans);
  io.to(req.user.pair_id).emit('home:changed');
  pushPartner(req.user, { title: '💘 LYNX LIFE', body: `${req.user.name} isi quiz "seberapa kenal" — coba tebak jawabannya!`, tag: 'quiz' });
  res.json({ ok: true });
});
// "ingetin dia" — nudge partner yang belum isi quiz (1x/jam)
app.post('/api/quiz/nudge', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'no pair' });
  const n = Date.now();
  if (n - (lastMiss.get('qn' + req.user.id) || 0) < 3600000) return res.json({ ok: true });
  lastMiss.set('qn' + req.user.id, n);
  pushPartner(req.user, { title: '💘 LYNX LIFE', body: `${req.user.name} nungguin — isi quiz "seberapa kenal" yuk!`, tag: 'quiz' });
  res.json({ ok: true });
});

app.post('/api/quiz/guess', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'no pair' });
  const p = store.partnerOf(req.user);
  const q = p && store.quizGet(req.user.pair_id, dayKey(), p.id);
  if (!q) return res.status(400).json({ error: 'dia belum isi quiz hari ini' });
  const gs = (req.body?.guesses || []).slice(0, QUIZ_N).map(a => String(a));
  if (!validQuizIdx(gs)) return res.status(400).json({ error: 'invalid' });
  store.quizGuessSet(q.id, req.user.id, gs);
  const answers = JSON.parse(q.answers);
  const score = answers.filter((a, i) => String(a) === gs[i]).length;
  io.to(req.user.pair_id).emit('home:changed');
  pushPartner(req.user, { title: '💘 LYNX LIFE', body: `${req.user.name} nebak quiz-mu: ${score}/${QUIZ_N} bener${score === QUIZ_N ? ' — kenal banget! 🥹' : ''}`, tag: 'quiz' });
  res.json({ ok: true, answers });
});

app.get('/api/suit/stats', auth, (req, res) => {
  if (!req.user.pair_id) return res.json({});
  // shape per-game {suit:{w,l,d},ttt:{...}} — w/l dari sudut pandang peminta.
  // DULU flat {me,them,draw} agregat SEMUA game: statgrid selalu 0-0 (baca ss[g] tak pernah ada)
  // dan skor panel suit menampilkan total semua game, bukan suit.
  const rows = store.suitStatsByGame(req.user.pair_id);
  const out = {};
  for (const r of rows) {
    const g = out[r.game] ||= { w: 0, l: 0, d: 0 };
    if (r.winner_id === req.user.id) g.w = r.n;
    else if (r.winner_id === 'draw') g.d = r.n;
    else g.l = r.n;
  }
  res.json(out);
});

app.get('/api/activity', auth, (req, res) => {
  if (!req.user.pair_id) return res.json({ days: {} });
  res.json({ days: store.activityDays(req.user.pair_id, Date.now() - 42 * 86400000) });
});

// feed buat notif bell — aktivitas terbaru pasangan
app.get('/api/feed', auth, (req, res) => {
  if (!req.user.pair_id) return res.json([]);
  const partner = store.partnerOf(req.user);
  res.json(store.feed(req.user.pair_id, 15).map(f => ({ ...f, mine: f.uid === req.user.id, who: f.uid === req.user.id ? req.user.name : partner?.name })));
});

// reset data per kategori — 'semua' = semua kategori, pair tetap utuh
app.post('/api/reset', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'belum punya pair' });
  let cats = Array.isArray(req.body?.cats) ? req.body.cats : [];
  if (req.body?.all || cats.includes('semua')) cats = store.RESET_CATS;
  const done = store.resetPair(req.user.pair_id, cats);
  io.to(req.user.pair_id).emit('data:reset', { cats: done, by: req.user.name });
  res.json({ ok: true, cleared: done });
});

// --- Secret Box — PIN tanggal spesial, isi surat+foto rahasia ---
const spinHash = p => createHash('sha256').update(String(p)).digest('hex');
const spinFails = new Map(); // pair:user -> {n,reset} — PIN 4 digit jangan boleh diketuk brute-force
const spinCheck = (req) => {
  const saved = store.kvGet('spin:' + req.user.pair_id);
  if (!saved) return 'setup';
  const key = req.user.pair_id + ':' + req.user.id, now = Date.now(), rec = spinFails.get(key);
  if (rec && now < rec.reset && rec.n >= 8) return 'limited';
  const pin = req.get('x-spin') || '';
  if (!pin) return 'fail'; // load biasa tanpa PIN jangan ikut menghitung percobaan
  if (spinHash(pin) === saved) { spinFails.delete(key); return 'ok'; }
  spinFails.set(key, { n: (rec && now < rec.reset ? rec.n : 0) + 1, reset: rec && now < rec.reset ? rec.reset : now + 600000 });
  if (spinFails.size > 1000) spinFails.clear();
  return 'fail';
};
app.get('/api/secrets', auth, (req, res) => {
  if (!req.user.pair_id) return res.json({ items: [] });
  const c = spinCheck(req);
  if (c === 'setup') return res.json({ setup: true });
  if (c === 'limited') return res.status(429).json({ error: 'terlalu banyak coba PIN — tunggu 10 menit' });
  if (c !== 'ok') return res.status(403).json({ error: 'PIN salah' });
  res.json({ items: store.secrets(req.user.pair_id).map(s => ({ ...s, mine: s.user_id === req.user.id })) });
});
app.post('/api/secret/pin', auth, rateLimit('spinchg', 12, 600000), (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'invalid' });
  const pin = String(req.body?.pin || '').trim();
  if (!/^\d{4,8}$/.test(pin)) return res.status(400).json({ error: 'PIN harus 4-8 digit angka' });
  const saved = store.kvGet('spin:' + req.user.pair_id);
  if (saved && spinHash(req.body?.old || '') !== saved) return res.status(403).json({ error: 'PIN lama salah' });
  store.kvSet('spin:' + req.user.pair_id, spinHash(pin));
  res.json({ ok: true });
});
app.post('/api/secret', auth, (req, res) => {
  const c = spinCheck(req);
  if (!req.user.pair_id || c !== 'ok') return res.status(c === 'limited' ? 429 : 403).json({ error: c === 'limited' ? 'terlalu banyak coba PIN — tunggu 10 menit' : 'PIN salah' });
  const kind = req.body?.kind === 'img' ? 'img' : 'text';
  const text = String(req.body?.text || '').slice(0, kind === 'img' ? 1400000 : 500).trim();
  if (!text || (kind === 'img' && !isDataImage(text))) return res.status(400).json({ error: 'invalid' });
  store.addSecret(req.user.pair_id, req.user.id, kind, text);
  res.json({ ok: true });
});
app.delete('/api/secret/:id', auth, (req, res) => {
  const c = spinCheck(req);
  if (!req.user.pair_id || c !== 'ok') return res.status(c === 'limited' ? 429 : 403).json({ error: c === 'limited' ? 'terlalu banyak coba PIN — tunggu 10 menit' : 'PIN salah' });
  store.delSecret(req.user.pair_id, req.params.id, req.user.id);
  res.json({ ok: true });
});

// --- Love Meter — kadar kangen 0-100% per hari ---
app.post('/api/love', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'invalid' });
  const v = Math.max(0, Math.min(100, Math.round(+req.body?.value || 0)));
  store.setLove(req.user.pair_id, req.user.id, dayKey(), v);
  io.to(req.user.pair_id).emit('partner:love', { value: v, name: req.user.name });
  res.json({ ok: true });
});

// sapaan pagi otomatis — dipanggil sekali per hari per device
app.post('/api/ai/greeting', auth, async (req, res) => {
  const partner = req.user.pair_id ? store.partnerOf(req.user) : null;
  const h = new Date().getHours();
  const waktu = h < 11 ? 'pagi' : h < 15 ? 'siang' : h < 19 ? 'sore' : 'malam';
  const schedules = req.user.pair_id ? store.schedules(req.user.pair_id) : [];
  const ctx = {
    user: req.user, partner, schedules,
    loc: partner ? store.latestLoc(partner.id) : null,
    aiName: req.user.ai_name, aiGender: req.user.ai_gender,
    history: store.chatHistory(req.user.id, 10), facts: store.facts(req.user.id, 5),
  };
  const today = schedules.filter(s => new Date(s.start_time).toDateString() === new Date().toDateString());
  const hint = today.length ? `jadwal kalian hari ini: ${today.map(s => s.title).join(', ')}` : 'jadwal kosong';
  let greeting = null;
  try {
    const { aiGreet } = await import('./ai.js');
    greeting = await aiGreet(ctx, waktu, hint);
  } catch {}
  if (!greeting) {
    greeting = `Selamat ${waktu}, ${req.user.name}! ☀️ ${today.length ? `btw hari ini ada ${today[0].title} loh` : 'semoga harinya lembut ya'}`;
  }
  store.addChatMsg(req.user.id, 'model', greeting);
  res.json({ greeting });
});

// bestie proaktif — check-in random di tengah hari
app.post('/api/ai/ping', auth, async (req, res) => {
  const pNow = Date.now();
  if (pNow - (lastMiss.get('p' + req.user.id) || 0) < 60000) return res.json({ greeting: null });
  lastMiss.set('p' + req.user.id, pNow);
  const partner = req.user.pair_id ? store.partnerOf(req.user) : null;
  const schedules = req.user.pair_id ? store.schedules(req.user.pair_id) : [];
  const ctx = {
    user: req.user, partner, schedules,
    loc: partner ? store.latestLoc(partner.id) : null,
    aiName: req.user.ai_name, aiGender: req.user.ai_gender,
    history: store.chatHistory(req.user.id, 10), facts: store.facts(req.user.id, 5),
  };
  const hints = [
    'pertanyaan random receh (contoh: mie instan rasa apa paling enak, kucing vs anjing)',
    'godaan soal pasangannya — hal kecil yang gemes',
    'fakta random hari ini / fun fact absurd',
    'ajak main game di app (suit, ular tangga, XOXO)',
    'ide date spontan buat LDR (nonton bareng, masak menu sama)',
    'tebak-tebakan atau pertanyaan would-you-rather',
    'ingetin hal kecil: minum, stretching, beres-beres dikit',
    'komentarin cuaca/waktu — santai banget',
    'nanya hal random tentang hari ini — bukan jadwal',
    'micro-story 1 kalimat soal hal absurd yang kebayang',
  ];
  let greeting = null;
  try {
    const { aiGreet } = await import('./ai.js');
    greeting = await aiGreet(ctx, 'check-in', hints[Math.floor(Math.random() * hints.length)] + ' — SATU kalimat aja, casual banget');
  } catch {}
  if (!greeting) greeting = 'Eh, jangan lupa minum ya 💧';
  store.addChatMsg(req.user.id, 'model', greeting);
  res.json({ greeting });
});

app.post('/api/react', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'invalid' });
  const { type, tid, emoji } = req.body || {};
  if (!['answer', 'photo', 'memory'].includes(type) || !tid) return res.status(400).json({ error: 'invalid' });
  store.setReaction(req.user.pair_id, type, String(tid).slice(0, 60), req.user.id, emoji ? String(emoji).slice(0, 8) : null);
  io.to(req.user.pair_id).emit('home:changed');
  res.json({ ok: true });
});

// --- TTS neural (suara cowo/cewe beneran beda — Edge voices Indonesia) ---
const TTS_VOICES = { cowo: 'id-ID-ArdiNeural', cewe: 'id-ID-GadisNeural' };
const lastTts = new Map();
const TTS_CACHE = 'data/tts-cache';
try { fs.mkdirSync(TTS_CACHE, { recursive: true }); } catch {}
const ttsKey = (g, t) => createHash('sha1').update(g + '|' + t).digest('hex') + '.mp3';
app.get('/api/tts', auth, async (req, res) => {
  const text = String(req.query.t || '').slice(0, 400);
  if (!text) return res.status(400).json({ error: 'kosong' });
  const now = Date.now();
  if (now - (lastTts.get(req.user.id) || 0) < 800) return res.status(429).json({ error: 'terlalu cepat' });
  lastTts.set(req.user.id, now);
  const voice = req.query.g === 'cowo' ? 'cowo' : 'cewe';
  const key = ttsKey(voice, text);
  const file = `${TTS_CACHE}/${key}`;
  try { if (fs.existsSync(file)) return res.type('audio/mpeg').send(fs.readFileSync(file)); } catch {}
  try {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(TTS_VOICES[voice], OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(text, { rate: '+0%' });
    const chunks = [];
    audioStream.on('data', c => chunks.push(c));
    audioStream.on('end', () => {
      const buf = Buffer.concat(chunks);
      try {
        fs.writeFileSync(file, buf);
        // batasi cache 300 file terbaru
        const files = fs.readdirSync(TTS_CACHE);
        if (files.length > 300) files.map(f => [f, fs.statSync(`${TTS_CACHE}/${f}`).mtimeMs]).sort((a, b) => a[1] - b[1]).slice(0, files.length - 300).forEach(([f]) => fs.unlinkSync(`${TTS_CACHE}/${f}`));
      } catch {}
      res.type('audio/mpeg').send(buf);
    });
    audioStream.on('error', () => res.status(502).json({ error: 'tts gagal' }));
  } catch { res.status(502).json({ error: 'tts gagal' }); }
});

// --- Status text, countdown ketemu, kenangan ---
// cadangan akun — login ulang pakai token (kode cadangan)
app.post('/api/restore', rateLimit('rs',10,3600000), (req, res) => {
  const u = store.userByToken(String(req.body?.code || '').trim());
  if (!u) return res.status(404).json({ error: 'kode salah' });
  res.json({ token: u.token, user: { id: u.id, name: u.name } });
});

app.post('/api/profile', auth, (req, res) => {
  const { name, avatar, pet_name, bday, dnd_from, dnd_to, gender } = req.body || {};
  if (name != null && !String(name).trim()) return res.status(400).json({ error: 'nama kosong' });
  if (avatar != null) {
    const av = String(avatar);
    const ok = av.startsWith('data:') ? isDataImage(av) && av.length <= 200000 : av.length <= 16;
    if (!ok) return res.status(400).json({ error: 'avatar invalid' });
  }
  if (bday != null && bday !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(String(bday))) return res.status(400).json({ error: 'tanggal invalid' });
  for (const h of [dnd_from, dnd_to]) if (h != null && (!(+h >= 0 && +h <= 23) || !Number.isInteger(+h))) return res.status(400).json({ error: 'jam invalid' });
  store.setProfile(req.user.id, { name, avatar, pet_name, bday, dnd_from, dnd_to, gender });
  if (req.user.pair_id) io.to(req.user.pair_id).emit('home:changed');
  res.json({ ok: true });
});

app.post('/api/pair/since', auth, (req, res) => {
  const ts = +req.body?.ts;
  if (!ts || ts > Date.now() || !req.user.pair_id) return res.status(400).json({ error: 'invalid' });
  store.setSince(req.user.pair_id, ts);
  io.to(req.user.pair_id).emit('home:changed');
  res.json({ ok: true });
});

app.post('/api/song', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'no pair' });
  store.setSong(req.user.pair_id, req.body?.text);
  io.to(req.user.pair_id).emit('home:changed');
  res.json({ ok: true });
});

// --- Kado kejutan (time capsule) — pesan terkunci sampai tanggal buka ---
app.get('/api/capsules', auth, (req, res) => {
  if (!req.user.pair_id) return res.json([]);
  const now = Date.now();
  res.json(store.capsules(req.user.pair_id).map(c => ({
    id: c.id, user_id: c.user_id, from_name: c.from_name, unlock_ts: c.unlock_ts, ts: c.ts,
    mine: c.user_id === req.user.id, locked: c.unlock_ts > now,
    text: c.unlock_ts <= now || c.user_id === req.user.id ? c.text : null,
  })));
});
app.post('/api/capsule', auth, (req, res) => {
  const { text, unlock_ts } = req.body || {};
  if (!req.user.pair_id || !text?.trim() || !unlock_ts) return res.status(400).json({ error: 'invalid' });
  if (unlock_ts <= Date.now()) return res.status(400).json({ error: 'tanggal harus di masa depan' });
  store.addCapsule(req.user.pair_id, req.user.id, String(text).slice(0, 1000), +unlock_ts);
  io.to(req.user.pair_id).emit('home:changed');
  res.json({ ok: true });
});
app.delete('/api/capsule/:id', auth, (req, res) => {
  store.delCapsule(req.user.pair_id, req.params.id, req.user.id);
  res.json({ ok: true });
});

app.post('/api/status', auth, (req, res) => {
  const s = String(req.body?.text || '').slice(0, 40);
  store.setStatus(req.user.id, s);
  if (req.user.pair_id) io.to(req.user.pair_id).emit('partner:statustext', { text: s, uid: req.user.id });
  res.json({ ok: true });
});

app.post('/api/meet', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'invalid' });
  store.setNextMeet(req.user.pair_id, req.body?.ts || null);
  io.to(req.user.pair_id).emit('home:changed');
  res.json({ ok: true });
});

app.get('/api/memories', auth, (req, res) => {
  if (!req.user.pair_id) return res.json([]);
  res.json(store.memories(req.user.pair_id).map(m => ({ ...m, mine: m.user_id === req.user.id })));
});
app.post('/api/memory', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'invalid' });
  const img = String(req.body?.img || '');
  if (!isDataImage(img) || img.length > 400000) return res.status(400).json({ error: 'gambar terlalu besar' });
  store.addMemory(req.user.pair_id, req.user.id, img, String(req.body?.caption || '').slice(0, 120));
  io.to(req.user.pair_id).emit('home:changed');
  res.json({ ok: true });
});
app.delete('/api/memory/:id', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'invalid' });
  store.delMemory(req.user.pair_id, req.params.id, req.user.id);
  res.json({ ok: true });
});

// --- Voice notes & rekap bulanan ---
app.get('/api/voices', auth, (req, res) => {
  if (!req.user.pair_id) return res.json([]);
  res.json(store.voices(req.user.pair_id).map(v => ({ ...v, mine: v.user_id === req.user.id })));
});
app.post('/api/voice', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'invalid' });
  const audio = String(req.body?.audio || '');
  const dur = Math.min(30, Math.max(1, Math.round(req.body?.dur || 0)));
  if (!isDataAudio(audio) || audio.length > 900000) return res.status(400).json({ error: 'audio terlalu besar' });
  store.addVoice(req.user.pair_id, req.user.id, audio, dur);
  io.to(req.user.pair_id).emit('voice:new', { from: req.user.name, dur });
  pushPartner(req.user, { title: '🎤 LYNX LIFE', body: `${req.user.name} kirim pesan suara (${dur}s)`, tag: 'voice' });
  res.json({ ok: true });
});
app.delete('/api/voice/:id', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'invalid' });
  store.delVoice(req.user.pair_id, req.params.id, req.user.id);
  res.json({ ok: true });
});

app.get('/api/wrapped', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'invalid' });
  const now = new Date();
  const yearly = req.query.period === 'year';
  const since = yearly ? new Date(now.getFullYear(), 0, 1).getTime() : new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const s = store.monthStats(req.user.pair_id, since);
  const partner = store.partnerOf(req.user);
  res.json({
    month: yearly ? 'Tahun ' + now.getFullYear() : now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
    me: req.user.name, partner: partner?.name,
    days: Math.floor((Date.now() - store.pairOf(req.user.id).created_at) / 86400000) + 1,
    ...s,
    miss_me: s.miss_by.find(x => x.from_user === req.user.id)?.c || 0,
    miss_them: s.miss_by.find(x => x.from_user === partner?.id)?.c || 0,
  });
});

app.get('/api/export', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'invalid' });
  const partner = store.partnerOf(req.user);
  res.setHeader('Content-Disposition', 'attachment; filename="lynx-love-export.json"');
  res.json({ exported_at: new Date().toISOString(), names: [req.user.name, partner?.name], ...store.exportPair(req.user.pair_id) });
});

app.post('/api/note', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'no pair' });
  store.setNote(req.user.id, req.user.pair_id, String(req.body?.text || '').slice(0, 200));
  io.to(req.user.pair_id).emit('home:changed');
  pushPartner(req.user, { title: '📝 LYNX LIFE', body: `${req.user.name} ninggalin catatan buat kamu`, tag: 'note' });
  res.json({ ok: true });
});

app.post('/api/daily/answer', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'no pair' });
  store.setAnswer(req.user.pair_id, dayKey(), req.user.id, String(req.body?.text || '').slice(0, 300));
  io.to(req.user.pair_id).emit('home:changed');
  pushPartner(req.user, { title: '❓ LYNX LIFE', body: `${req.user.name} udah jawab pertanyaan hari ini — giliran kamu!`, tag: 'answer' });
  res.json({ ok: true });
});

app.post('/api/photo', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'no pair' });
  const img = String(req.body?.img || '');
  if (!isDataImage(img) || img.length > 400000) return res.status(400).json({ error: 'gambar terlalu besar' });
  store.setPhoto(req.user.pair_id, dayKey(), req.user.id, img, String(req.body?.caption || '').slice(0, 100));
  io.to(req.user.pair_id).emit('home:changed');
  pushPartner(req.user, { title: '📸 LYNX LIFE', body: `${req.user.name} kirim foto hari ini`, tag: 'photo' });
  res.json({ ok: true });
});
app.delete('/api/photo/:day', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'invalid' });
  store.delPhoto(req.user.pair_id, req.params.day, req.user.id);
  io.to(req.user.pair_id).emit('home:changed');
  res.json({ ok: true });
});

app.post('/api/ai/prefs', auth, (req, res) => {
  const { name, gender } = req.body || {};
  if (name !== undefined) store.setAiName(req.user.id, String(name).trim().slice(0, 20) || null);
  if (gender === 'cowo' || gender === 'cewe') store.setAiGender(req.user.id, gender);
  res.json({ ok: true });
});

// --- Web Push & Surat ---
app.get('/api/push/vapid', auth, (req, res) => res.json({ key: VAPID?.publicKey || null }));
app.post('/api/push/sub', auth, (req, res) => {
  const s = req.body?.sub;
  if (!s?.endpoint || !s?.keys?.auth || !s?.keys?.p256dh) return res.status(400).json({ error: 'invalid' });
  store.addPush(req.user.id, s);
  res.json({ ok: true });
});

app.get('/api/letters', auth, (req, res) => {
  if (!req.user.pair_id) return res.json([]);
  res.json(store.letters(req.user.pair_id).map(l => ({ ...l, mine: l.user_id === req.user.id })));
});
app.post('/api/letter', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'no pair' });
  const title = String(req.body?.title || '').slice(0, 60).trim();
  const text = String(req.body?.text || '').slice(0, 4000).trim();
  if (!text) return res.status(400).json({ error: 'invalid' });
  store.addLetter(req.user.pair_id, req.user.id, title, text);
  io.to(req.user.pair_id).emit('letter:new', { from: req.user.name });
  pushPartner(req.user, { title: '💌 LYNX LIFE', body: `${req.user.name} nulis surat buat kamu`, tag: 'letter' });
  res.json({ ok: true });
});
app.delete('/api/letter/:id', auth, (req, res) => {
  if (!req.user.pair_id) return res.status(400).json({ error: 'invalid' });
  store.delLetter(req.user.pair_id, req.params.id, req.user.id);
  res.json({ ok: true });
});

// --- AI ---
app.post('/api/ai/chat', auth, async (req, res) => {
  // panggilan AI keluar biaya — throttle 3d per user biar nggak ke-spam
  const now0 = Date.now();
  if (now0 - (lastMiss.get('ai' + req.user.id) || 0) < 3000) return res.json({ reply: 'Bentar ya, kasih aku napas bentar 😅', source: 'throttle' });
  lastMiss.set('ai' + req.user.id, now0);
  const partner = req.user.pair_id ? store.partnerOf(req.user) : null;
  const week = Date.now() - 7 * 86400000;
  const msg = (req.body?.message || '').slice(0, 500);
  const ctx = {
    user: req.user, partner,
    schedules: req.user.pair_id ? store.schedules(req.user.pair_id) : [],
    loc: partner ? store.latestLoc(partner.id) : null,
    myLoc: store.latestLoc(req.user.id),
    pairCreatedAt: req.user.pair_id ? store.pairOf(req.user.id)?.created_at : null,
    missSent: req.user.pair_id ? store.missCount(req.user.pair_id, req.user.id, week) : 0,
    missRecv: partner ? store.missCount(req.user.pair_id, partner.id, week) : 0,
    aiName: req.user.ai_name,
    aiGender: req.user.ai_gender,
    facts: store.facts(req.user.id),
    history: store.chatHistory(req.user.id, 12),
    mood: req.user.mood, partnerMood: partner?.mood,
    partnerSeen: partner?.last_seen, partnerStatus: partner?.status,
    feed: req.user.pair_id ? store.feed(req.user.pair_id, 4).map(f => ({ mine: f.uid === req.user.id, who: f.uid === req.user.id ? req.user.name : partner.name, text: f.text })) : [],
  };
  // "ingat/inget ya ..." → simpan fakta soal user biar AI beneran ingat
  const mem = msg.match(/^(?:ingat|inget|tolong ingat|catet|catat)\s*(?:in|ya)?\s*(?:kalau|kalo)?\s*(?:aku|gw|gue)?\s*(.+)/i);
  if (mem && mem[1]?.trim().length > 3) {
    const fact = mem[1].trim();
    store.addFact(req.user.id, fact);
    const r = { reply: `Oke noted, aku ingat ya — ${fact.replace(/[.!]+$/, '')} 📝 bakal aku inget terus!`, source: 'memory' };
    store.addChatMsg(req.user.id, 'user', msg);
    store.addChatMsg(req.user.id, 'model', r.reply);
    return res.json(r);
  }
  // streaming live — teks muncul kata per kata di client lewat socket
  const { dataReply, geminiStream } = await import('./ai.js');
  const local = await dataReply(ctx, msg);
  if (local) {
    store.addChatMsg(req.user.id, 'user', msg);
    store.addChatMsg(req.user.id, 'model', local);
    return res.json({ reply: local, source: 'local' });
  }
  res.json({ stream: true });
  (async () => {
    let acc = '', ok = false;
    try {
      for await (const chunk of geminiStream(ctx, msg)) {
        acc += chunk; ok = true;
        io.to('u' + req.user.id).emit('ai:chunk', { text: acc });
      }
    } catch {}
    if (!ok) { // stream gagal — fallback jalur lama
      const r = await aiChat(req.user, partner, ctx.schedules, ctx, msg);
      acc = r.reply || '…';
    }
    io.to('u' + req.user.id).emit('ai:done', { text: acc });
    if (msg.trim() && acc) {
      store.addChatMsg(req.user.id, 'user', msg);
      store.addChatMsg(req.user.id, 'model', acc);
    }
  })();
});

app.get('/api/ai/history', auth, (req, res) => {
  res.json(store.chatFull(req.user.id, 60));
});

// --- Sockets ---
const online = new Map(); // userId -> socketId
const batt = new Map();   // userId -> battery %
const lastMiss = new Map();
const geoDebounce = new Map(); // userId:pin -> ts terakhir notif geofence
const touching = new Set(); // userId yang lagi tahan sentuh
const suitPicks = new Map(); // pairId -> {userId: {hand, ts}}
const todRecent = new Map(); // pairId:mode -> idx baru-baru ini (anti-repeat)
const TOD_TRUTH = [
  'Hal pertama yang bikin kamu jatuh cinta sama dia?',
  'Kebiasaan dia yang diam-diam kamu gemesin?',
  'Kapan terakhir kamu bohong ke dia? Tentang apa?',
  'Hal yang paling pengen kamu denger dari dia?',
  'Momen paling malu bareng dia?',
  'Kalau bisa ubah 1 hal dari dia, apa?',
  'Cerita masa kecil yang belum pernah kamu ceritain?',
  'Hal yang bikin kamu paling insecure di hubungan ini?',
  'Mimpi teraneh yang pernah kamu alamin tentang dia?',
  'Hal paling romantis yang pernah dia lakuin menurutmu?',
  'Kalau hubungan kalian film, judulnya apa?',
  'Apa yang paling kamu takutin soal masa depan kalian?',
  'Kapan kamu paling kangen dia? Ceritain momennya.',
  'Hal kecil dari dia yang selalu bikin kamu senyum?',
  'Kalau bisa hidup di mana aja bareng dia, di mana?',
  'Hal yang pengen banget kamu lakuin bareng dia tapi belum kesampaian?',
  'Kapan terakhir kamu diam-diam baca ulang chat lama kalian?',
  'Apa yang kamu pikirin pas pertama kali ketemu dia?',
  'Kalau dia jadi makanan, dia apa — dan kenapa?',
  'Hal paling lucu yang pernah dia lakuin tanpa dia sadar?',
  'Pernah nggak kamu pura-pura sibuk padahal sebenernya kangen?',
  'Siapa yang lebih manja menurutmu, kamu atau dia? Buktinya apa?',
  'Hal yang paling bikin kamu bangga dari dia?',
  'Kalau bisa ngulang satu momen bareng dia, momen apa?',
  'Kebiasaan kamu yang berubah gara-gara dia?',
  'Kapan kamu ngerasa paling disayang sama dia?',
  'Hal yang selama ini pengen kamu tanyain tapi belum berani?',
  'Pesan atau kata-kata dari dia yang paling kamu inget sampai sekarang?',
  'Kalau kalian tukeran badan sehari, apa yang pertama kamu lakuin?',
  'Kapan kamu hampir nyerah sama hubungan ini — dan kenapa tetep bertahan?',
  'Hal paling random yang bikin kamu keinget dia?',
  'Momen paling deg-degan yang pernah kalian alamin bareng?',
  'Hal paling konyol yang pernah bikin kalian berantem?',
  'Kalau bisa teleport ke dia sekarang, hal pertama yang kamu lakuin apa?',
  'Lagu yang paling ngingetin kamu sama dia? Ceritain kenapa.',
  'Hal yang kamu kagumi dari cara dia ngadepin masalah?',
  'Kalau dia bisa baca pikiranmu hari ini, dia bakal nemuin apa?',
  'Mimpi kamu buat kalian berdua 5 tahun ke depan?',
  'Hal yang paling kamu syukurin dari kehadiran dia?',
  'Kalau kalian wajib punya tradisi tiap bulan, kamu mau tradisi apa?',
  'Apa yang kamu pelajari soal cinta dari hubungan ini?',
  'Kapan kamu ngerasa paling dimengerti sama dia?',
  'Hal kecil yang pengen kamu ubah dari cara kalian komunikasi?',
  'Versi kamu umur 10 tahun lagi masih sama dia nggak? Lagi ngapain?',
  'Hal yang dia lakuin dan bikin kamu yakin "iya, dia orangnya"?',
  'Kalau cuma boleh simpen 1 kenangan bareng dia, kamu pilih yang mana?',
  'Pernah ngiri atau insecure sama orang di sekitar dia? Jujur!',
  'Apa hal paling berani yang pernah kamu lakuin demi hubungan ini?',
  'Menurut kamu, apa yang dia paling suka dari kamu?',
  'Kalau dikasih 1 jam bebas ngapain aja bareng dia tanpa gangguan, kalian ngapain?',
];
const TOD_DARE = [
  'Kirim 💓 sekarang juga — langsung, jangan mikir!',
  'Kirim voice note nyanyiin 1 baris lagu favorit!',
  'Kirim foto ekspresi paling random kamu sekarang!',
  'Bikin catatan manis buat dia di Home sekarang!',
  'Sebutin 3 hal yang kamu sayang dari dia — sekarang!',
  'Kirim 🤗 peluk virtual + bilang sesuatu yang manis!',
  'Kirim foto langit di tempatmu sekarang!',
  'Ajak dia video call atau telpon sekarang kalau bisa!',
  'Bikin jadwal date spontan buat minggu ini!',
  'Jawab pertanyaan harian dengan jawaban paling jujur!',
  'Kirim foto makanan terakhir yang kamu makan!',
  'Bilang "aku sayang kamu" pakai bahasa daerahmu!',
  'Kirim emoji yang paling menggambarkan dia + alasannya!',
  'Dance 10 detik sekarang — dia harus percaya kamu! 🕺',
  'Kirim foto apa yang ada di depan kamu sekarang — tanpa edit ulang!',
  'Voice note bilang 5 hal random yang lagi kamu pikirin tentang dia!',
  'Besok pagi: kirim selfie muka baru bangun, tanpa filter!',
  'Tulis 1 paragraf kenapa kamu bersyukur ketemu dia — kirim sekarang!',
  'Nyanyiin lagu pilihan DIA — 2 baris aja, voice note!',
  'Bikin pantun spontan buat dia — 4 baris, kirim sekarang!',
  'Kasih 3 panggilan sayang baru buat dia — dia pilih satu buat seminggu!',
  'Kirim 10 emoji berurutan yang ceritain harinya kamu hari ini!',
  'Voice note 30 detik ceritain momen bareng dia yang paling kamu inget!',
  'Tebak dia sekarang lagi ngapain — kirim tebakanmu, suruh dia konfirmasi!',
  'Kirim pesan seolah kalian baru kenal — rayu dia dari nol!',
  'Bilang 1 hal yang kamu kagumi dari keluarganya!',
  'Kirim screenshot lagu yang terakhir kamu putar!',
  'Bikin janji kecil buat minggu ini — tulis sekarang, harus ditepati!',
  'Kirim 3 emoji yang paling menggambarkan perasaanmu ke dia hari ini!',
  'Ceritain 1 hal memalukan hari ini yang belum sempet kamu ceritain!',
  'Tulis surat pendek 3 kalimat buat dia baca besok pagi!',
  'Kirim foto minuman yang lagi kamu minum sekarang — apa aja!',
  'Ulangi kata-kata pertama yang pernah dia kirim ke kamu — kalau inget!',
  'Pujian marathon: kirim 5 pujian buat dia dalam 1 menit!',
  'Kirim voice note ketawa kamu yang paling lepas — asli, bukan buatan!',
  'Pilih 1 foto lama kamu yang paling random — kirim + ceritain!',
];

io.use((socket, next) => {
  const u = store.userByToken(socket.handshake.auth?.token);
  if (!u) return next(new Error('unauthorized'));
  socket.user = u; next();
});

const tttGames = new Map(), tttInvites = new Map();
const ulta = new Map(); // pairId -> {pos:{uid:cell}, turn, order:[a,b], win}
const tapGames = new Map(); // pairId -> {phase, timer, at}
const matchGames = new Map(); // pairId -> {qi, picks, streak}
const memGames = new Map(); // pairId -> {board, open, matched, turn, a, b, scores, wins, busy, done}
const dnumGames = new Map(); // pairId -> {target, picks, names}
const MEM_E = ['💜', '🌙', '⭐', '🍓', '🐱', '🎀', '🌈', '🍩'];
const memState = g => ({
  cells: g.board.map((e, i) => (g.matched.includes(i) || g.open.includes(i)) ? e : ''),
  open: g.open, matched: g.matched,
  turn: g.turn, a: g.a, b: g.b, scores: g.scores, wins: g.wins || {}, done: !!g.done, winner: g.winner || null,
});
const DSPIN = [
  '🍜 makan malam bareng', '🎬 nonton film bareng', '🛵 jalan sore muter-muter', '☕ ngopi cantik', '🧋 hunting boba',
  '🍳 masak bareng di rumah', '🎮 main game bareng', '🌅 liat sunset', '🛍️ jalan mall', '🎤 karaokean',
  '📸 photobox date', '🚶 jalan kaki ngobrol', '🍦 es krim date', '🎡 pasar malam', '🧺 piknik di taman',
  '🌃 night ride liat lampu kota', '📚 bookstore date', '🎨 workshop bareng', '💆 pijat/spa bareng', '🍢 angkringan',
  '🎳 bowling/biliar', '🌭 street food hunting', '🏛️ museum date', '🎧 dengerin album bareng', '🍕 pizza night',
];
const MATCH_QS = [
  { q: 'date impian?', a: '🏖️ pantai', b: '⛰️ gunung' },
  { q: 'abis gajian?', a: '🛍️ shopping', b: '💸 nabung' },
  { q: 'makan bareng?', a: '🍜 mie', b: '🍗 ayam' },
  { q: 'weekend ideal?', a: '🏠 rebahan', b: '🛵 jalan' },
  { q: 'minum bareng?', a: '☕ kopi', b: '🧋 boba' },
  { q: 'film fav?', a: '💘 romance', b: '👻 horror' },
  { q: 'keliling?', a: '🌆 kota', b: '🌾 desa' },
  { q: 'chat style?', a: '💬 tiap menit', b: '📞 nelpon' },
  { q: 'hadiah pilih?', a: '💐 bunga', b: '🍫 coklat' },
  { q: 'musim fav?', a: '☀️ panas', b: '🌧️ hujan' },
  { q: 'kucing vs anjing?', a: '🐱 kucing', b: '🐶 anjing' },
  { q: 'liburan bareng?', a: '🏨 staycation', b: '⛺ camping' },
  { q: 'pagi atau malam?', a: '🌅 morning', b: '🌙 night owl' },
  { q: 'masak vs pesen?', a: '🍳 masak sendiri', b: '🛵 gofood' },
  { q: 'gaya pacaran?', a: '🤗 clingy', b: '😌 santuy' },
];
const ULTA_LADDER = { 3: 39, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100 };
const ULTA_SNAKE = { 16: 6, 47: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78 };
const tttWinner = (b) => {
  for (const [a, c, d] of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]])
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  return null;
};
const tttState = (g) => ({ board: g.board, turn: g.turn, x: g.x, o: g.o, winner: g.winner || null, done: !!g.done });

io.on('connection', (socket) => {
  const u = socket.user;
  online.set(u.id, socket.id);
  socket.join('u' + u.id);
  if (u.pair_id) {
    socket.join(u.pair_id);
    socket.to(u.pair_id).emit('partner:status', { online: true });
    // resync game yang masih jalan — socket putus di tengah main nggak bikin HP-nya stuck
    const tg = tttGames.get(u.pair_id); if (tg) socket.emit('ttt:state', tttState(tg));
    const ug = ulta.get(u.pair_id); if (ug) socket.emit('ulta:state', { pos: ug.pos, turn: ug.turn, win: ug.win, order: ug.order });
    const mg = memGames.get(u.pair_id); if (mg) socket.emit('mem:state', memState(mg));
    const mtc = matchGames.get(u.pair_id);
    if (mtc && mtc.qi != null) { const q = MATCH_QS[mtc.qi]; socket.emit('match:state', { phase: 'pick', q: q.q, a: q.a, b: q.b, streak: mtc.streak }); }
    const dg = dnumGames.get(u.pair_id); if (dg) socket.emit('dnum:state', { phase: dg.picks[u.id] != null ? 'picked' : 'pick', target: dg.target, names: dg.names });
    const tp = tapGames.get(u.pair_id); if (tp && tp.phase === 'wait') socket.emit('tap:state', { phase: 'wait', by: tp.by });
  }

  // sinkron jam — client ukur offset biar countdown bareng beneran serentak
  socket.on('time:ping', (t0, cb) => { if (typeof cb === 'function') cb(Date.now()); });

  socket.on('location:update', ({ lat, lng }) => {
    if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return;
    store.setLoc(u.id, lat, lng);
    if (u.pair_id) socket.to(u.pair_id).emit('location:update', { lat, lng, ts: Date.now() });
  });

  // geofence — client lapor pas masuk area pin → kasih tau pasangannya
  socket.on('geo:enter', ({ pin }) => {
    const name = String(pin || '').slice(0, 60).trim();
    if (!name || !u.pair_id) return;
    const k = u.id + ':' + name;
    if (Date.now() - (geoDebounce.get(k) || 0) < 10 * 60000) return; // 10 mnt per pin
    geoDebounce.set(k, Date.now());
    socket.to(u.pair_id).emit('partner:geo', { pin: name, name: u.name });
    pushPartner(u, { title: '📍 ' + u.name, body: `baru sampai ${name}`, tag: 'geo' });
  });

  // "lagi ngetik…" — throttle 2s per user, passthrough aja
  socket.on('chat:typing', () => {
    if (!u.pair_id) return;
    const now = Date.now();
    if (now - (lastMiss.get('ty' + u.id) || 0) < 2000) return;
    lastMiss.set('ty' + u.id, now);
    socket.to(u.pair_id).emit('partner:typing', { name: u.name });
  });

  socket.on('battery:update', ({ level }) => {
    if (typeof level !== 'number') return;
    batt.set(u.id, Math.round(level));
    if (u.pair_id) socket.to(u.pair_id).emit('partner:battery', { level: Math.round(level) });
  });

  socket.on('miss:send', ({ pattern = 1 }) => {
    if (!u.pair_id) return;
    const now = Date.now();
    if (now - (lastMiss.get(u.id) || 0) < 10000) return; // rate limit 10dtk
    lastMiss.set(u.id, now);
    store.addMiss(u.pair_id, u.id, Math.min(Math.max(pattern | 0, 1), 5));
    const roomSize = io.sockets.adapter.rooms.get(u.pair_id)?.size || 0;
    console.log(`[miss] ${u.name} → room ${u.pair_id} (${roomSize} sockets)`);
    socket.to(u.pair_id).emit('miss:receive', { from: u.name, pattern, ts: now });
    socket.emit('miss:sent');
    pushPartner(u, { title: '💓 LYNX LIFE', body: `${u.name} kangen kamu${pattern > 1 ? ` ×${pattern}` : ''}`, tag: 'miss', act: 'missback' });
  });

  socket.on('care:send', ({ kind }) => {
    if (!u.pair_id) return;
    const now = Date.now();
    if (now - (lastMiss.get('c' + u.id) || 0) < 8000) return;
    lastMiss.set('c' + u.id, now);
    const kind2 = String(kind).slice(0, 20);
    socket.to(u.pair_id).emit('care:receive', { from: u.name, kind: kind2 });
    const labels = { makan: '🍚 "Udah makan belum?"', minum: '💧 "Minum air ya!"', peluk: '🤗 peluk virtual', tidur: '😴 "Istirahat dulu ya"' };
    pushPartner(u, { title: '💓 LYNX LIFE', body: `${u.name}: ${labels[kind2] || kind2}`, tag: 'care' });
  });

  socket.on('touch:start', () => {
    if (!u.pair_id) return;
    touching.add(u.id);
    const partner = store.partnerOf(u);
    socket.to(u.pair_id).emit('touch:partner', { on: true });
    if (partner && touching.has(partner.id)) { io.to(u.pair_id).emit('touch:match'); return; }
    const now = Date.now();
    if (partner && now - (lastMiss.get('tc' + u.id) || 0) > 20000) {
      lastMiss.set('tc' + u.id, now);
      pushPartner(u, { title: '🤲 LYNX LIFE', body: `${u.name} lagi nyentuh layar — buka buat sentuh bareng!`, tag: 'touch' });
    }
  });
  socket.on('touch:end', () => {
    touching.delete(u.id);
    if (u.pair_id) socket.to(u.pair_id).emit('touch:partner', { on: false });
  });

  // --- adu suit realtime (in-memory per pair) ---
  socket.on('suit:pick', ({ hand }) => {
    if (!u.pair_id || !['✊', '✋', '✌️'].includes(hand)) return;
    const cur = suitPicks.get(u.pair_id) || {};
    cur[u.id] = { hand, ts: Date.now() };
    suitPicks.set(u.pair_id, cur);
    const partner = store.partnerOf(u);
    if (partner && cur[partner.id] && Date.now() - cur[partner.id].ts < 120000) {
      const a = cur[u.id].hand, b = cur[partner.id].hand;
      const beats = (x, y) => (x === '✊' && y === '✌️') || (x === '✋' && y === '✊') || (x === '✌️' && y === '✋');
      const winner = a === b ? 'draw' : beats(a, b) ? u.id : partner.id;
      store.suitAdd(u.pair_id, winner);
      io.to(u.pair_id).emit('suit:result', {
        winner, names: { [u.id]: u.name, [partner.id]: partner.name },
        picks: { [u.id]: a, [partner.id]: b },
      });
      suitPicks.delete(u.pair_id);
    } else {
      socket.to(u.pair_id).emit('suit:invite', { from: u.name });
      pushPartner(u, { title: '✊ LYNX LIFE', body: `${u.name} ngajak adu suit — giliran kamu milih!`, tag: 'suit' });
    }
  });

  // --- truth or dare ---
  socket.on('tod:request', ({ mode }) => {
    if (!u.pair_id) return;
    const now = Date.now();
    if (now - (lastMiss.get('t' + u.id) || 0) < 3000) return;
    lastMiss.set('t' + u.id, now);
    const list = mode === 'dare' ? TOD_DARE : TOD_TRUTH;
    const key = u.pair_id + ':' + mode;
    const recent = todRecent.get(key) || [];
    const pool = list.map((_, i) => i).filter(i => !recent.includes(i));
    const use = pool.length ? pool : list.map((_, i) => i);
    const idx = use[Math.floor(Math.random() * use.length)];
    recent.push(idx);
    if (recent.length > Math.min(12, list.length - 3)) recent.shift();
    todRecent.set(key, recent);
    const text = list[idx];
    io.to(u.pair_id).emit('tod:card', { mode: mode === 'dare' ? 'dare' : 'truth', text, from: u.name });
  });


  // --- ular tangga bareng — papan 10x10, server pegang state, sinkron dua HP ---
  socket.on('ulta:start', () => {
    if (!u.pair_id) return;
    const p = store.partnerOf(u); if (!p) return;
    const g = { pos: { [u.id]: 1, [p.id]: 1 }, turn: u.id, order: [u.id, p.id], win: 0 };
    ulta.set(u.pair_id, g);
    io.to(u.pair_id).emit('ulta:state', { pos: g.pos, turn: g.turn, win: 0, order: g.order });
    pushPartner(u, { title: '🐍 LYNX LIFE', body: `${u.name} ngajak main Ular Tangga — gas!`, tag: 'ulta' });
  });
  socket.on('ulta:roll', () => {
    if (!u.pair_id) return;
    const g = ulta.get(u.pair_id); if (!g || g.win || g.turn !== u.id) return;
    const dice = 1 + Math.floor(Math.random() * 6);
    let pos = g.pos[u.id] + dice;
    if (pos > 100) pos = 100 - (pos - 100); // mantul balik kalau kelebihan
    let msg = '';
    if (ULTA_SNAKE[pos]) { msg = `kena 🐍 di ${pos} → turun ke ${ULTA_SNAKE[pos]}`; pos = ULTA_SNAKE[pos]; }
    else if (ULTA_LADDER[pos]) { msg = `naik 🪜 di ${pos} → ke ${ULTA_LADDER[pos]}`; pos = ULTA_LADDER[pos]; }
    g.pos[u.id] = pos;
    if (pos === 100) { g.win = u.id; } else { g.turn = g.order.find(x => x !== u.id); }
    io.to(u.pair_id).emit('ulta:state', { pos: g.pos, turn: g.turn, win: g.win, order: g.order, last: { name: u.name, dice, msg } });
  });
  socket.on('ulta:end', () => { if (!u.pair_id) return; ulta.delete(u.pair_id); io.to(u.pair_id).emit('ulta:state', { end: true }); });

  // --- acak bareng — server yang ngacak, dua HP lihat hasil sama (nggak bisa curang) ---
  socket.on('rand:go', ({ tool, options }) => {
    if (!u.pair_id) return;
    const now = Date.now();
    if (now - (lastMiss.get('r' + u.id) || 0) < 1500) return;
    lastMiss.set('r' + u.id, now);
    const partner = store.partnerOf(u);
    let result, label;
    if (tool === 'coin') { const angka = Math.random() < .5; result = angka ? '🔢 ANGKA' : '🦅 GAMBAR'; label = 'lempar koin'; }
    else if (tool === 'dspin') { result = DSPIN[Math.floor(Math.random() * DSPIN.length)]; label = 'muter ide date'; }
    else if (tool === 'dice') { const n = Math.floor(Math.random() * 6); result = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][n] + ' = ' + (n + 1); label = 'lempar dadu'; }
    else return;
    io.to(u.pair_id).emit('rand:result', { tool, result, from: u.name, label });
    pushPartner(u, { title: '🎲 LYNX LIFE', body: `${u.name} ${label} → ${result}`, tag: 'rand' });
  });

  // --- "lagi apa?" — minta foto live dari pasangan ---
  socket.on('photo:request', () => {
    if (!u.pair_id) return;
    const now = Date.now();
    if (now - (lastMiss.get('pr' + u.id) || 0) < 20000) return;
    lastMiss.set('pr' + u.id, now);
    socket.to(u.pair_id).emit('photo:ask', { from: u.name });
    pushPartner(u, { title: '📸 LYNX LIFE', body: `${u.name} mau lihat kamu lagi apa — kirim foto!`, tag: 'photoask' });
  });

  // --- XOXO / tic-tac-toe realtime ---
  socket.on('ttt:invite', () => {
    if (!u.pair_id) return;
    const now = Date.now();
    if (now - (lastMiss.get('x' + u.id) || 0) < 15000) return;
    lastMiss.set('x' + u.id, now);
    tttInvites.set(u.pair_id, u.id);
    socket.to(u.pair_id).emit('ttt:invite', { from: u.name });
    pushPartner(u, { title: '⭕ LYNX LIFE', body: `${u.name} ngajak main XOXO!`, tag: 'ttt' });
  });
  socket.on('ttt:accept', () => {
    if (!u.pair_id) return;
    const inviter = tttInvites.get(u.pair_id);
    if (!inviter || inviter === u.id) return;
    const g = { board: Array(9).fill(''), turn: 'x', x: inviter, o: u.id };
    tttGames.set(u.pair_id, g);
    tttInvites.delete(u.pair_id);
    io.to(u.pair_id).emit('ttt:start', { x: inviter, o: u.id });
    io.to(u.pair_id).emit('ttt:state', tttState(g));
  });
  socket.on('ttt:move', ({ cell }) => {
    const g = u.pair_id && tttGames.get(u.pair_id);
    if (!g || g.done) return;
    const mark = g.x === u.id ? 'x' : g.o === u.id ? 'o' : null;
    if (!mark || g.turn !== mark || cell < 0 || cell > 8 || g.board[cell]) return;
    g.board[cell] = mark;
    const w = tttWinner(g.board);
    if (w || !g.board.includes('')) {
      g.done = true; g.winner = w || 'draw';
      store.suitAdd(u.pair_id, w ? (w === 'x' ? g.x : g.o) : 'draw', 'ttt');
    }
    else g.turn = mark === 'x' ? 'o' : 'x';
    io.to(u.pair_id).emit('ttt:state', tttState(g));
  });
  socket.on('ttt:again', () => {
    const g = u.pair_id && tttGames.get(u.pair_id);
    if (!g || !g.done) return;
    g.board = Array(9).fill(''); g.turn = 'x'; delete g.done; delete g.winner;
    io.to(u.pair_id).emit('ttt:state', tttState(g));
  });

  // --- ⚡ adu cepat — siapa yang tap duluan pas GO, server yang nilai ---
  socket.on('tap:go', () => {
    if (!u.pair_id) return;
    const now = Date.now();
    if (now - (lastMiss.get('tp' + u.id) || 0) < 8000) return;
    lastMiss.set('tp' + u.id, now);
    const g = { phase: 'wait', by: u.name, timer: null };
    tapGames.set(u.pair_id, g);
    io.to(u.pair_id).emit('tap:state', { phase: 'wait', by: u.name });
    g.timer = setTimeout(() => {
      const gg = tapGames.get(u.pair_id);
      if (!gg || gg !== g) return;
      g.phase = 'go'; g.at = Date.now();
      io.to(u.pair_id).emit('tap:state', { phase: 'go' });
      // timeout ragu — 6 detik nggak ada yang tap
      g.timer = setTimeout(() => {
        if (tapGames.get(u.pair_id) === g && g.phase === 'go') {
          io.to(u.pair_id).emit('tap:state', { phase: 'done', msg: 'nggak ada yang tap 😅' });
          tapGames.delete(u.pair_id);
        }
      }, 6000);
    }, 1200 + Math.random() * 2800);
    pushPartner(u, { title: '⚡ LYNX LIFE', body: `${u.name} ngajak adu cepat — buka app!`, tag: 'tap' });
  });
  socket.on('tap:hit', () => {
    const g = u.pair_id && tapGames.get(u.pair_id);
    if (!g || g.phase === 'done') return;
    const partner = store.partnerOf(u);
    if (g.phase === 'wait') { // tap kepagian = langsung kalah
      g.phase = 'done'; clearTimeout(g.timer);
      io.to(u.pair_id).emit('tap:state', { phase: 'done', winner: partner?.id, loser: u.id, msg: `${u.name} kepagian! 😂`, falseStart: u.id });
      store.suitAdd(u.pair_id, partner?.id || 'draw', 'tap');
      tapGames.delete(u.pair_id); return;
    }
    if (g.phase === 'go') {
      g.phase = 'done'; clearTimeout(g.timer);
      const ms = Date.now() - g.at;
      io.to(u.pair_id).emit('tap:state', { phase: 'done', winner: u.id, winName: u.name, ms });
      store.suitAdd(u.pair_id, u.id, 'tap');
      tapGames.delete(u.pair_id);
    }
  });

  // --- 💞 dua hati — jawab pertanyaan samaan, klop = match ---
  socket.on('match:go', () => {
    if (!u.pair_id) return;
    const now = Date.now();
    if (now - (lastMiss.get('mh' + u.id) || 0) < 8000) return;
    lastMiss.set('mh' + u.id, now);
    const g = { picks: {}, streak: matchGames.get(u.pair_id)?.streak || 0 };
    matchGames.set(u.pair_id, g);
    const qi = Math.floor(Math.random() * MATCH_QS.length);
    g.qi = qi;
    const q = MATCH_QS[qi];
    io.to(u.pair_id).emit('match:state', { phase: 'pick', q: q.q, a: q.a, b: q.b, streak: g.streak });
    pushPartner(u, { title: '💞 LYNX LIFE', body: `${u.name} ngajak main Dua Hati — seberapa klop kalian?`, tag: 'match' });
  });
  socket.on('match:pick', ({ side }) => {
    const g = u.pair_id && matchGames.get(u.pair_id);
    if (!g || !['a', 'b'].includes(side) || g.picks[u.id]) return;
    const partner = store.partnerOf(u);
    g.picks[u.id] = side;
    socket.to(u.pair_id).emit('match:state', { phase: 'picked', who: u.name });
    if (!partner || !g.picks[partner.id]) return;
    const q = MATCH_QS[g.qi], match = g.picks[u.id] === g.picks[partner.id];
    g.streak = match ? g.streak + 1 : 0;
    io.to(u.pair_id).emit('match:state', {
      phase: 'done', match, q: q.q,
      mine: { [u.id]: g.picks[u.id], [partner.id]: g.picks[partner.id] },
      a: q.a, b: q.b, streak: g.streak, names: { [u.id]: u.name, [partner.id]: partner.name },
    });
  });

  // --- 🃏 memory emoji — papan 4x4, buka 2 kartu per giliran, sinkron dua HP ---
  socket.on('mem:go', () => {
    if (!u.pair_id) return;
    const now = Date.now();
    if (now - (lastMiss.get('mg' + u.id) || 0) < 8000) return;
    lastMiss.set('mg' + u.id, now);
    const partner = store.partnerOf(u); if (!partner) return;
    const old = memGames.get(u.pair_id);
    const board = [...MEM_E, ...MEM_E].sort(() => Math.random() - .5);
    memGames.set(u.pair_id, { board, open: [], matched: [], turn: u.id, a: u.id, b: partner.id, scores: { [u.id]: 0, [partner.id]: 0 }, wins: old?.wins || {}, busy: false, done: false });
    io.to(u.pair_id).emit('mem:state', memState(memGames.get(u.pair_id)));
    pushPartner(u, { title: '🃏 LYNX LIFE', body: `${u.name} ngajak main Memory Emoji!`, tag: 'mem' });
  });
  socket.on('mem:flip', ({ cell }) => {
    const g = u.pair_id && memGames.get(u.pair_id);
    if (!g || g.busy || g.done || g.turn !== u.id || !(cell >= 0 && cell < 16)) return;
    if (g.matched.includes(cell) || g.open.includes(cell)) return;
    g.open.push(cell);
    io.to(u.pair_id).emit('mem:state', memState(g));
    if (g.open.length === 2) {
      g.busy = true;
      setTimeout(() => {
        if (memGames.get(u.pair_id) !== g) return;
        const [i, j] = g.open;
        if (g.board[i] === g.board[j]) {
          g.matched.push(i, j);
          g.scores[u.id] = (g.scores[u.id] || 0) + 1;
          if (g.matched.length === 16) {
            g.done = true;
            const sa = g.scores[g.a] || 0, sb = g.scores[g.b] || 0;
            g.winner = sa === sb ? 'draw' : (sa > sb ? g.a : g.b);
            g.wins[g.winner] = (g.wins[g.winner] || 0) + 1;
            store.suitAdd(u.pair_id, g.winner, 'mem');
          }
        } else g.turn = g.turn === g.a ? g.b : g.a;
        g.open = []; g.busy = false;
        io.to(u.pair_id).emit('mem:state', memState(g));
      }, 950);
    }
  });

  // --- 🔢 duel angka — server pegang target 1-100, terdekat menang ---
  socket.on('dnum:go', () => {
    if (!u.pair_id) return;
    const now = Date.now();
    if (now - (lastMiss.get('dn' + u.id) || 0) < 8000) return;
    lastMiss.set('dn' + u.id, now);
    const partner = store.partnerOf(u); if (!partner) return;
    const g = { target: 1 + Math.floor(Math.random() * 100), picks: {}, names: { [u.id]: u.name, [partner.id]: partner.name } };
    dnumGames.set(u.pair_id, g);
    io.to(u.pair_id).emit('dnum:state', { phase: 'pick', target: g.target, names: g.names });
    pushPartner(u, { title: '🔢 LYNX LIFE', body: `${u.name} ngajak Duel Angka — tebak terdekat!`, tag: 'dnum' });
  });
  socket.on('dnum:pick', ({ n }) => {
    const g = u.pair_id && dnumGames.get(u.pair_id);
    n = Math.round(+n);
    if (!g || !(n >= 1 && n <= 100) || g.picks[u.id]) return;
    const partner = store.partnerOf(u);
    g.picks[u.id] = n;
    socket.to(u.pair_id).emit('dnum:state', { phase: 'picked', who: u.name });
    if (!partner || g.picks[partner.id] == null) return;
    const da = Math.abs(g.target - g.picks[u.id]), db = Math.abs(g.target - g.picks[partner.id]);
    const winner = da === db ? 'draw' : (da < db ? u.id : partner.id);
    store.suitAdd(u.pair_id, winner === 'draw' ? 'draw' : winner, 'dnum');
    io.to(u.pair_id).emit('dnum:state', { phase: 'done', target: g.target, picks: g.picks, winner, names: g.names });
    dnumGames.delete(u.pair_id);
  });

  // --- fokus bareng — timer sinkron di dua HP ---
  socket.on('focus:start', ({ dur }) => {
    if (!u.pair_id) return;
    const now = Date.now();
    if (now - (lastMiss.get('f' + u.id) || 0) < 30000) return;
    lastMiss.set('f' + u.id, now);
    const mins = [15, 25, 45, 60].includes(+dur) ? +dur : 25;
    io.to(u.pair_id).emit('focus:go', { from: u.name, at: now + 3000, dur: mins * 60000 });
    pushPartner(u, { title: '⏱️ LYNX LIFE', body: `${u.name} ngajak fokus bareng ${mins} menit!`, tag: 'focus' });
  });

  socket.on('disconnect', () => {
    touching.delete(u.id);
    // race reconnect: socket BARU udah connect duluan sebelum socket LAMA selesai disconnect —
    // jangan hapus presence milik koneksi yang masih hidup (dulu: user keliatan offline padahal online)
    if (online.get(u.id) !== socket.id) return;
    online.delete(u.id);
    store.setLastSeen(u.id);
    if (u.pair_id) socket.to(u.pair_id).emit('partner:status', { online: false, lastSeen: Date.now() });
  });
});

// Port konflik = server lain udah megang — mati bersih biar watcher yang ngatur,
// jangan jadi zombie tanpa port yang tetep nulis DB barengan.
http.on('error', e => { if (e.code === 'EADDRINUSE') { console.log('[server] port ' + PORT + ' dipake — exit, biar watcher ngatur'); process.exit(1); } });

// SIGTERM flush (Render: spin-down/deploy/restart semuanya graceful = sinyal ini) —
// push mirror terakhir ke Turso sebelum mati supaya data menit-menit terakhir ikut selamat.
// execFileSync SENGAJA blocking: saat shutdown loop memang mau dimatikan, dan flush harus
// selesai sebelum exit. Di Windows dev tidak pernah ke-trigger (taskkill = terminate paksa).
let dying = false;
const flushExit = (sig) => {
  if (dying) return; dying = true;
  console.log('[server] ' + sig + ' — flush mirror terakhir sebelum mati');
  try {
    execFileSync(process.execPath, [fileURLToPath(new URL('./backup.cjs', import.meta.url))], {
      env: { ...process.env }, stdio: 'inherit', timeout: 25000,
    });
  } catch (e) { console.log('[server] flush akhir gagal/kepotong:', String(e.message || e).slice(0, 100)); }
  process.exit(0);
};
process.on('SIGTERM', () => flushExit('SIGTERM'));
process.on('SIGINT', () => flushExit('SIGINT'));

http.listen(PORT, () => console.log(`LYNX LIFE → http://localhost:${PORT}`));
