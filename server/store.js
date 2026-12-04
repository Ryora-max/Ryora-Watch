import Database from 'libsql';
import { randomBytes, randomInt } from 'node:crypto';
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';

mkdirSync('data', { recursive: true });
// ARSITEKTUR: SQLite lokal (couple.db) = PRIMARY — instant, robust, nol konflik.
// Turso dipakai sebagai BACKUP mirror saja (write-only, tiap 5 menit, chunked):
// - embedded replica terbukti rapuh (WalConflict berulang = server mati)
// - remote-direct terlalu lambat buat realtime app (tiap query block loop 60-300ms)
// - backup mirror tidak pernah dibaca sebagai primary → tidak mungkin konflik
const useTurso = !!process.env.TURSO_URL;
const db = new Database('data/couple.db', {});
// WAL + busy_timeout: reader/writer konkuren aman (script test, backup mirror,
// overlap boot) — mode 'delete' sebelumnya bikin SQLITE_BUSY tiap ada 2 akses
db.exec('PRAGMA journal_mode=WAL');
db.exec('PRAGMA busy_timeout=5000');
if (useTurso) console.log('[db] primary lokal + backup mirror Turso');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, pair_id TEXT,
  token TEXT UNIQUE NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS pairs (
  id TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting', created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS schedules (
  id TEXT PRIMARY KEY, pair_id TEXT NOT NULL, title TEXT NOT NULL,
  note TEXT, start_time INTEGER NOT NULL, end_time INTEGER,
  notify INTEGER DEFAULT 1, created_by TEXT
);
CREATE TABLE IF NOT EXISTS latest_loc (
  user_id TEXT PRIMARY KEY, lat REAL, lng REAL, ts INTEGER
);
CREATE TABLE IF NOT EXISTS loc_pings (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT, lat REAL, lng REAL, ts INTEGER
);
CREATE TABLE IF NOT EXISTS miss_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT, pair_id TEXT, from_user TEXT,
  pattern INTEGER DEFAULT 1, ts INTEGER
);
CREATE TABLE IF NOT EXISTS chat_msgs (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT,
  role TEXT, text TEXT, ts INTEGER
);
CREATE TABLE IF NOT EXISTS notes (
  user_id TEXT PRIMARY KEY, pair_id TEXT, text TEXT, ts INTEGER
);
CREATE TABLE IF NOT EXISTS answers (
  pair_id TEXT, day TEXT, user_id TEXT, text TEXT, ts INTEGER,
  PRIMARY KEY (pair_id, day, user_id)
);
CREATE TABLE IF NOT EXISTS photos (
  pair_id TEXT, day TEXT, user_id TEXT, img TEXT, caption TEXT, ts INTEGER,
  PRIMARY KEY (pair_id, day, user_id)
);
CREATE TABLE IF NOT EXISTS bucket (
  id TEXT PRIMARY KEY, pair_id TEXT, text TEXT,
  done INTEGER DEFAULT 0, created_by TEXT, ts INTEGER
);
CREATE TABLE IF NOT EXISTS memories (
  id TEXT PRIMARY KEY, pair_id TEXT, user_id TEXT,
  img TEXT, caption TEXT, ts INTEGER
);
CREATE TABLE IF NOT EXISTS voices (
  id TEXT PRIMARY KEY, pair_id TEXT, user_id TEXT,
  audio TEXT, dur INTEGER, ts INTEGER
);
CREATE TABLE IF NOT EXISTS reactions (
  pair_id TEXT, target_type TEXT, target_id TEXT, user_id TEXT,
  emoji TEXT, ts INTEGER,
  PRIMARY KEY (pair_id, target_type, target_id, user_id)
);
CREATE TABLE IF NOT EXISTS ai_facts (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT, fact TEXT, ts INTEGER
);
CREATE TABLE IF NOT EXISTS suit_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT, pair_id TEXT, winner_id TEXT, ts INTEGER
);
CREATE TABLE IF NOT EXISTS mood_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT, pair_id TEXT, mood TEXT, ts INTEGER
);
CREATE TABLE IF NOT EXISTS push_subs (
  user_id TEXT, endpoint TEXT PRIMARY KEY, auth TEXT, p256dh TEXT, ts INTEGER
);
CREATE TABLE IF NOT EXISTS letters (
  id INTEGER PRIMARY KEY AUTOINCREMENT, pair_id TEXT, user_id TEXT, title TEXT, text TEXT, ts INTEGER
);
CREATE TABLE IF NOT EXISTS capsules (
  id TEXT PRIMARY KEY, pair_id TEXT, user_id TEXT,
  text TEXT, unlock_ts INTEGER, ts INTEGER
);
CREATE TABLE IF NOT EXISTS pins (
  id TEXT PRIMARY KEY, pair_id TEXT, user_id TEXT, name TEXT, lat REAL, lng REAL, ts INTEGER
);
CREATE TABLE IF NOT EXISTS quiz (
  id TEXT PRIMARY KEY, pair_id TEXT, day TEXT, user_id TEXT, answers TEXT, ts INTEGER,
  UNIQUE(pair_id, day, user_id)
);
CREATE TABLE IF NOT EXISTS quiz_guesses (
  quiz_id TEXT, user_id TEXT, guesses TEXT, ts INTEGER, PRIMARY KEY(quiz_id, user_id)
);
CREATE TABLE IF NOT EXISTS couple_msgs (
  id TEXT PRIMARY KEY, pair_id TEXT, user_id TEXT, text TEXT, ts INTEGER
);
CREATE TABLE IF NOT EXISTS habits (
  id TEXT PRIMARY KEY, pair_id TEXT, name TEXT, by TEXT, ts INTEGER
);
CREATE TABLE IF NOT EXISTS habit_checks (
  habit_id TEXT, user_id TEXT, day TEXT, ts INTEGER, PRIMARY KEY(habit_id, user_id, day)
);
CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY, pair_id TEXT, user_id TEXT, kind TEXT, amount INTEGER, note TEXT, ts INTEGER
);
CREATE TABLE IF NOT EXISTS secrets (
  id TEXT PRIMARY KEY, pair_id TEXT, user_id TEXT, kind TEXT, text TEXT, ts INTEGER
);
CREATE TABLE IF NOT EXISTS love_meter (
  user_id TEXT, pair_id TEXT, day TEXT, value INTEGER, ts INTEGER,
  PRIMARY KEY(user_id, day)
);
`);

try { db.exec('ALTER TABLE users ADD COLUMN ai_enabled INTEGER DEFAULT 1'); } catch {}
try { db.exec('ALTER TABLE users ADD COLUMN mood TEXT'); } catch {}
try { db.exec('ALTER TABLE users ADD COLUMN last_seen INTEGER'); } catch {}
try { db.exec('ALTER TABLE users ADD COLUMN ai_name TEXT'); } catch {}
try { db.exec('ALTER TABLE users ADD COLUMN ai_gender TEXT'); } catch {}
try { db.exec('ALTER TABLE users ADD COLUMN status TEXT'); } catch {}
try { db.exec('ALTER TABLE users ADD COLUMN avatar TEXT'); } catch {}
try { db.exec('ALTER TABLE users ADD COLUMN pet_name TEXT'); } catch {}
try { db.exec('ALTER TABLE pairs ADD COLUMN next_meet INTEGER'); } catch {}
try { db.exec('ALTER TABLE pairs ADD COLUMN since INTEGER'); } catch {}
try { db.exec('ALTER TABLE pairs ADD COLUMN song TEXT'); } catch {}
try { db.exec('ALTER TABLE users ADD COLUMN bday TEXT'); } catch {}
try { db.exec('ALTER TABLE users ADD COLUMN dnd_from INTEGER'); } catch {}
try { db.exec('ALTER TABLE users ADD COLUMN dnd_to INTEGER'); } catch {}
try { db.exec('ALTER TABLE suit_results ADD COLUMN game TEXT DEFAULT "suit"'); } catch {}
try { db.exec('ALTER TABLE schedules ADD COLUMN repeat TEXT'); } catch {}
try { db.exec('ALTER TABLE users ADD COLUMN gender TEXT'); } catch {}
try { db.exec('ALTER TABLE pins ADD COLUMN img TEXT'); } catch {}
try { db.exec('ALTER TABLE couple_msgs ADD COLUMN kind TEXT DEFAULT "text"'); } catch {}

// index — sebelumnya NOL: tiap query full scan. token di-scan per API call,
// couple_msgs/chat_msgs tumbuh tiap hari selamanya. CREATE INDEX IF NOT EXISTS = idempotent.
db.exec(`
CREATE INDEX IF NOT EXISTS idx_users_pair ON users(pair_id);
CREATE INDEX IF NOT EXISTS idx_cmsgs_pair ON couple_msgs(pair_id, ts);
CREATE INDEX IF NOT EXISTS idx_chat_user ON chat_msgs(user_id, ts);
CREATE INDEX IF NOT EXISTS idx_miss_pair ON miss_events(pair_id, ts);
CREATE INDEX IF NOT EXISTS idx_locpings_user ON loc_pings(user_id, ts);
CREATE INDEX IF NOT EXISTS idx_expenses_pair ON expenses(pair_id, ts);
CREATE INDEX IF NOT EXISTS idx_letters_pair ON letters(pair_id, ts);
CREATE INDEX IF NOT EXISTS idx_voices_pair ON voices(pair_id, ts);
CREATE INDEX IF NOT EXISTS idx_notes_pair ON notes(pair_id, ts);
CREATE INDEX IF NOT EXISTS idx_memories_pair ON memories(pair_id, ts);
CREATE INDEX IF NOT EXISTS idx_capsules_pair ON capsules(pair_id, unlock_ts);
`);
try { db.exec('ALTER TABLE expenses ADD COLUMN pot TEXT DEFAULT "daily"'); } catch {}
db.exec('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)');

// BACKUP MIRROR — push semua tabel lokal ke Turso tiap 5 menit.
// INSERT OR REPLACE per-chunk (multi-row, ~100 baris/stmt) + yield biar loop nggak ke-block lama.
// Backup ini write-only: tidak pernah dibaca sebagai primary → mustahil konflik.
if (useTurso) {
  const rem = new Database(process.env.TURSO_URL, { authToken: process.env.TURSO_TOKEN || '' });
  let running = false;
  const backup = async () => {
    if (running) return;
    running = true;
    const t0 = Date.now();
    let pushed = 0;
    try {
      const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(t => t.name);
      // pastikan schema ada di remote
      const schema = db.prepare("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%'").all();
      for (const s of schema) { try { rem.exec(s.sql); } catch {} }
      for (const t of tables) {
        try {
          const rows = db.prepare(`SELECT * FROM "${t}"`).all();
          if (!rows.length) continue;
          const cols = Object.keys(rows[0]);
          const colList = cols.map(c => `"${c}"`).join(',');
          for (let i = 0; i < rows.length; i += 80) {
            const chunk = rows.slice(i, i + 80);
            const ph = chunk.map(() => `(${cols.map(() => '?').join(',')})`).join(',');
            const args = chunk.flatMap(r => cols.map(c => r[c]));
            rem.prepare(`INSERT OR REPLACE INTO "${t}" (${colList}) VALUES ${ph}`).run(...args);
            pushed += chunk.length;
            await new Promise(r => setImmediate(r)); // napas — request lain tetap dilayani
          }
        } catch (e) { console.log(`[backup] tabel ${t}:`, e.message); }
      }
      console.log(`[backup] mirror OK — ${pushed} baris, ${Date.now() - t0}ms`);
    } catch (e) { console.log('[backup] gagal:', e.message); }
    finally { running = false; }
  };
  setTimeout(backup, 45000); // boot dulu, backup nyusul
  setInterval(backup, 5 * 60 * 1000);
}

const id = () => randomBytes(8).toString('hex');
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ';
const code = () => Array.from({ length: 3 }, () => ALPHA[randomInt(ALPHA.length)]).join('') + '-' + Array.from({ length: 3 }, () => ALPHA[randomInt(ALPHA.length)]).join('');

export const store = {
  kvGet: (k) => db.prepare('SELECT v FROM kv WHERE k=?').get(k)?.v,
  kvSet: (k, v) => db.prepare('INSERT INTO kv (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, v),
  createUser: (name) => {
    const u = { id: id(), name, token: randomBytes(24).toString('hex'), ts: Date.now() };
    db.prepare('INSERT INTO users (id,name,token,created_at) VALUES (?,?,?,?)').run(u.id, name, u.token, u.ts);
    return u;
  },
  userByToken: (t) => db.prepare('SELECT * FROM users WHERE token=?').get(t),
  userById: (id) => db.prepare('SELECT * FROM users WHERE id=?').get(id),
  setAi: (uid, on) => db.prepare('UPDATE users SET ai_enabled=? WHERE id=?').run(on ? 1 : 0, uid),
  setMood: (uid, mood) => db.prepare('UPDATE users SET mood=? WHERE id=?').run(mood, uid),
  setLastSeen: (uid, ts) => db.prepare('UPDATE users SET last_seen=? WHERE id=?').run(ts || Date.now(), uid),
  setAiName: (uid, name) => db.prepare('UPDATE users SET ai_name=? WHERE id=?').run(name, uid),
  setAiGender: (uid, g) => db.prepare('UPDATE users SET ai_gender=? WHERE id=?').run(g, uid),
  setStatus: (uid, s) => db.prepare('UPDATE users SET status=? WHERE id=?').run(s, uid),
  setProfile: (uid, { name, avatar, pet_name, bday, dnd_from, dnd_to, gender }) => {
    if (name != null) db.prepare('UPDATE users SET name=? WHERE id=?').run(String(name).trim().slice(0, 30), uid);
    if (avatar != null) db.prepare('UPDATE users SET avatar=? WHERE id=?').run(String(avatar).slice(0, 200000), uid);
    if (pet_name != null) db.prepare('UPDATE users SET pet_name=? WHERE id=?').run(String(pet_name).trim().slice(0, 30), uid);
    if (gender === 'cowo' || gender === 'cewe') db.prepare('UPDATE users SET gender=? WHERE id=?').run(gender, uid);
    if (bday != null) db.prepare('UPDATE users SET bday=? WHERE id=?').run(String(bday).slice(0, 10), uid);
    if (dnd_from !== undefined) db.prepare('UPDATE users SET dnd_from=? WHERE id=?').run(dnd_from === null ? null : +dnd_from, uid);
    if (dnd_to !== undefined) db.prepare('UPDATE users SET dnd_to=? WHERE id=?').run(dnd_to === null ? null : +dnd_to, uid);
  },
  setNextMeet: (pairId, ts) => db.prepare('UPDATE pairs SET next_meet=? WHERE id=?').run(ts, pairId),
  setSince: (pairId, ts) => db.prepare('UPDATE pairs SET since=? WHERE id=?').run(ts, pairId),
  setSong: (pairId, s) => db.prepare('UPDATE pairs SET song=? WHERE id=?').run(String(s || '').slice(0, 80), pairId),
  capsules: (pairId) => db.prepare('SELECT c.*, u.name from_name FROM capsules c JOIN users u ON u.id=c.user_id WHERE c.pair_id=? ORDER BY c.unlock_ts').all(pairId),
  addCapsule: (pairId, uid, text, unlock_ts) => db.prepare('INSERT INTO capsules (id,pair_id,user_id,text,unlock_ts,ts) VALUES (?,?,?,?,?,?)').run(id(), pairId, uid, text, unlock_ts, Date.now()),
  delCapsule: (pairId, cid, uid) => db.prepare('DELETE FROM capsules WHERE pair_id=? AND id=? AND user_id=?').run(pairId, cid, uid),

  addChatMsg: (uid, role, text) => db.prepare('INSERT INTO chat_msgs (user_id,role,text,ts) VALUES (?,?,?,?)').run(uid, role, text, Date.now()),
  chatHistory: (uid, limit = 12) => db.prepare('SELECT role,text FROM chat_msgs WHERE user_id=? ORDER BY id DESC LIMIT ?').all(uid, limit).reverse(),
  chatFull: (uid, limit = 50) => db.prepare('SELECT role,text,ts FROM chat_msgs WHERE user_id=? ORDER BY id DESC LIMIT ?').all(uid, limit).reverse(),

  createPair: (userId) => {
    const p = { id: id(), code: code(), ts: Date.now() };
    db.prepare('INSERT INTO pairs (id,code,created_at) VALUES (?,?,?)').run(p.id, p.code, p.ts);
    db.prepare('UPDATE users SET pair_id=? WHERE id=?').run(p.id, userId);
    return p;
  },
  joinPair: (userId, pairCode) => {
    const clean = String(pairCode).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const p = db.prepare("SELECT * FROM pairs WHERE replace(code,'-','')=? AND status='waiting'").get(clean);
    if (!p) return null;
    // Kode kedaluwarsa setelah 24 jam
    if (Date.now() - p.created_at > 86400000) {
      db.prepare("UPDATE pairs SET status='expired' WHERE id=?").run(p.id);
      db.prepare('UPDATE users SET pair_id=NULL WHERE pair_id=?').run(p.id);
      return 'expired';
    }
    // Seal hanya jika tepat 1 member (pembuat) — cegah self-join & race double-join
    const r = db.prepare("UPDATE pairs SET status='sealed' WHERE id=? AND status='waiting' AND (SELECT COUNT(*) FROM users WHERE pair_id=?)=1").run(p.id, p.id);
    if (!r.changes) return null;
    db.prepare('UPDATE users SET pair_id=? WHERE id=?').run(p.id, userId);
    return { ...p, status: 'sealed' };
  },
  breakPair: (pairId) => {
    try { db.prepare('UPDATE users SET pet_name=NULL WHERE pair_id=?').run(pairId); } catch {}
    db.prepare('UPDATE users SET pair_id=NULL WHERE pair_id=?').run(pairId);
    db.prepare('DELETE FROM schedules WHERE pair_id=?').run(pairId);
    db.prepare('DELETE FROM miss_events WHERE pair_id=?').run(pairId);
    db.prepare('DELETE FROM pairs WHERE id=?').run(pairId);
    store.breakPairAll?.(pairId);
  },
  pairOf: (userId) => db.prepare('SELECT p.* FROM pairs p JOIN users u ON u.pair_id=p.id WHERE u.id=?').get(userId),
  partnerOf: (user) => db.prepare('SELECT id,name,avatar,mood,last_seen,status,bday,gender FROM users WHERE pair_id=? AND id!=?').get(user.pair_id, user.id),

  addSchedule: (s) => { db.prepare('INSERT INTO schedules (id,pair_id,title,note,start_time,end_time,notify,created_by,repeat) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(s.id || id(), s.pair_id, s.title, s.note || null, s.start, s.end || null, s.notify ? 1 : 0, s.by || null, s.repeat || null); },
  schedules: (pairId) => db.prepare('SELECT * FROM schedules WHERE pair_id=? ORDER BY start_time').all(pairId),
  delSchedule: (pairId, sid) => db.prepare('DELETE FROM schedules WHERE pair_id=? AND id=?').run(pairId, sid),

  setLoc: (uid, lat, lng) => {
    // update lokasi tiap beberapa detik — satu ping gagal sync bukan alasan server mati
    try { db.prepare('INSERT INTO latest_loc VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET lat=excluded.lat,lng=excluded.lng,ts=excluded.ts').run(uid, lat, lng, Date.now()); } catch (e) { console.log('[db] setLoc:', e.message); return; }
    try { db.prepare('INSERT INTO loc_pings (user_id,lat,lng,ts) VALUES (?,?,?,?)').run(uid, lat, lng, Date.now()); } catch {}
    try { db.prepare('DELETE FROM loc_pings WHERE ts < ?').run(Date.now() - 86400000); } catch {}
  },
  trail: (uid, sinceMs) => db.prepare('SELECT lat,lng,ts FROM loc_pings WHERE user_id=? AND ts>? ORDER BY ts').all(uid, sinceMs),
  latestLoc: (uid) => db.prepare('SELECT * FROM latest_loc WHERE user_id=?').get(uid),

  addMiss: (pairId, fromUser, pattern) => db.prepare('INSERT INTO miss_events (pair_id,from_user,pattern,ts) VALUES (?,?,?,?)').run(pairId, fromUser, pattern, Date.now()),
  missCount: (pairId, uid, sinceMs) => db.prepare('SELECT COUNT(*) c FROM miss_events WHERE pair_id=? AND from_user=? AND ts>?').get(pairId, uid, sinceMs).c,
  missHistory: (pairId, limit = 30) => db.prepare('SELECT m.*, u.name AS from_name FROM miss_events m LEFT JOIN users u ON u.id=m.from_user WHERE m.pair_id=? ORDER BY m.ts DESC LIMIT ?').all(pairId, limit),
  missStreak: (pairId) => {
    const rows = db.prepare('SELECT ts FROM miss_events WHERE pair_id=? ORDER BY ts DESC LIMIT 1000').all(pairId);
    const days = new Set(rows.map(r => new Date(r.ts).toDateString()));
    let streak = 0; const d = new Date();
    if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
    while (days.has(d.toDateString())) { streak++; d.setDate(d.getDate() - 1); }
    return streak;
  },

  setNote: (uid, pairId, text) => db.prepare('INSERT INTO notes (user_id,pair_id,text,ts) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET text=excluded.text,ts=excluded.ts').run(uid, pairId, text, Date.now()),
  noteOf: (uid) => db.prepare('SELECT text,ts FROM notes WHERE user_id=?').get(uid),

  setAnswer: (pairId, day, uid, text) => db.prepare('INSERT INTO answers (pair_id,day,user_id,text,ts) VALUES (?,?,?,?,?) ON CONFLICT(pair_id,day,user_id) DO UPDATE SET text=excluded.text,ts=excluded.ts').run(pairId, day, uid, text, Date.now()),
  answers: (pairId, day) => db.prepare('SELECT user_id,text,ts FROM answers WHERE pair_id=? AND day=?').all(pairId, day),

  setPhoto: (pairId, day, uid, img, caption) => db.prepare('INSERT INTO photos (pair_id,day,user_id,img,caption,ts) VALUES (?,?,?,?,?,?) ON CONFLICT(pair_id,day,user_id) DO UPDATE SET img=excluded.img,caption=excluded.caption,ts=excluded.ts').run(pairId, day, uid, img, caption, Date.now()),
  photos: (pairId, day) => db.prepare('SELECT user_id,img,caption,ts FROM photos WHERE pair_id=? AND day=?').all(pairId, day),

  bucket: (pairId) => db.prepare('SELECT * FROM bucket WHERE pair_id=? ORDER BY done, ts').all(pairId),
  addBucket: (pairId, text, by) => db.prepare('INSERT INTO bucket (id,pair_id,text,created_by,ts) VALUES (?,?,?,?,?)').run(id(), pairId, text, by, Date.now()),
  setBucketDone: (pairId, bid, done) => db.prepare('UPDATE bucket SET done=? WHERE pair_id=? AND id=?').run(done ? 1 : 0, pairId, bid),
  delBucket: (pairId, bid) => db.prepare('DELETE FROM bucket WHERE pair_id=? AND id=?').run(pairId, bid),
  photosSince: (pairId, dayKey) => db.prepare('SELECT COUNT(*) c FROM photos WHERE pair_id=? AND day>=?').get(pairId, dayKey).c,
  answersSince: (pairId, dayKey) => db.prepare('SELECT COUNT(*) c FROM answers WHERE pair_id=? AND day>=?').get(pairId, dayKey).c,
  memories: (pairId, limit = 60) => db.prepare('SELECT m.*, u.name AS from_name FROM memories m LEFT JOIN users u ON u.id=m.user_id WHERE m.pair_id=? ORDER BY m.ts DESC LIMIT ?').all(pairId, limit),
  addMemory: (pairId, uid, img, caption) => db.prepare('INSERT INTO memories (id,pair_id,user_id,img,caption,ts) VALUES (?,?,?,?,?,?)').run(id(), pairId, uid, img, caption, Date.now()),
  delMemory: (pairId, mid, uid) => db.prepare('DELETE FROM memories WHERE pair_id=? AND id=? AND user_id=?').run(pairId, mid, uid),
  voices: (pairId, limit = 20) => db.prepare('SELECT v.*, u.name AS from_name FROM voices v LEFT JOIN users u ON u.id=v.user_id WHERE v.pair_id=? ORDER BY v.ts DESC LIMIT ?').all(pairId, limit),
  addVoice: (pairId, uid, audio, dur) => {
    db.prepare('INSERT INTO voices (id,pair_id,user_id,audio,dur,ts) VALUES (?,?,?,?,?,?)').run(id(), pairId, uid, audio, dur, Date.now());
    db.prepare('DELETE FROM voices WHERE pair_id=? AND id NOT IN (SELECT id FROM voices WHERE pair_id=? ORDER BY ts DESC LIMIT 20)').run(pairId, pairId);
  },
  delVoice: (pairId, vid, uid) => db.prepare('DELETE FROM voices WHERE pair_id=? AND id=? AND user_id=?').run(pairId, vid, uid),
  setReaction: (pairId, type, tid, uid, emoji) => {
    if (emoji) db.prepare('INSERT OR REPLACE INTO reactions (pair_id,target_type,target_id,user_id,emoji,ts) VALUES (?,?,?,?,?,?)').run(pairId, type, tid, uid, emoji, Date.now());
    else db.prepare('DELETE FROM reactions WHERE pair_id=? AND target_type=? AND target_id=? AND user_id=?').run(pairId, type, tid, uid);
  },
  reactionsFor: (pairId, type, tid) => db.prepare('SELECT user_id, emoji FROM reactions WHERE pair_id=? AND target_type=? AND target_id=?').all(pairId, type, tid),
  exportPair: (pairId) => ({
    schedules: db.prepare('SELECT title,note,start_time,end_time FROM schedules WHERE pair_id=?').all(pairId),
    notes: db.prepare('SELECT user_id,text,ts FROM notes WHERE pair_id=?').all(pairId),
    answers: db.prepare('SELECT day,user_id,text,ts FROM answers WHERE pair_id=?').all(pairId),
    photos: db.prepare('SELECT day,user_id,img,caption,ts FROM photos WHERE pair_id=?').all(pairId),
    memories: db.prepare('SELECT user_id,img,caption,ts FROM memories WHERE pair_id=?').all(pairId),
    voices: db.prepare('SELECT user_id,audio,dur,ts FROM voices WHERE pair_id=?').all(pairId),
    bucket: db.prepare('SELECT text,done,ts FROM bucket WHERE pair_id=?').all(pairId),
    miss_events: db.prepare('SELECT from_user,pattern,ts FROM miss_events WHERE pair_id=?').all(pairId),
    chat: db.prepare('SELECT user_id,kind,text,ts FROM couple_msgs WHERE pair_id=? ORDER BY ts').all(pairId),
    letters: db.prepare('SELECT user_id,title,text,ts FROM letters WHERE pair_id=?').all(pairId),
    capsules: db.prepare('SELECT user_id,text,unlock_ts,ts FROM capsules WHERE pair_id=?').all(pairId),
    pins: db.prepare('SELECT user_id,name,lat,lng,img,ts FROM pins WHERE pair_id=?').all(pairId),
    expenses: db.prepare('SELECT user_id,kind,pot,amount,note,ts FROM expenses WHERE pair_id=?').all(pairId),
    habits: db.prepare('SELECT id,name,by,ts FROM habits WHERE pair_id=?').all(pairId),
    habit_checks: db.prepare('SELECT hc.habit_id,hc.user_id,hc.day,hc.ts FROM habit_checks hc JOIN habits h ON h.id=hc.habit_id WHERE h.pair_id=?').all(pairId),
    quiz: db.prepare('SELECT day,user_id,answers,ts FROM quiz WHERE pair_id=?').all(pairId),
    games: db.prepare('SELECT game,winner_id,ts FROM suit_results WHERE pair_id=? ORDER BY ts').all(pairId),
    moods: db.prepare('SELECT user_id,mood,ts FROM mood_log WHERE pair_id=?').all(pairId),
    secrets: db.prepare('SELECT user_id,kind,text,ts FROM secrets WHERE pair_id=?').all(pairId),
    love_meter: db.prepare('SELECT user_id,day,value,ts FROM love_meter WHERE pair_id=?').all(pairId),
    goal: (() => { try { return JSON.parse(db.prepare('SELECT v FROM kv WHERE k=?').get('goal:' + pairId)?.v || 'null'); } catch { return null; } })(),
  }),
  facts: (uid, limit = 20) => db.prepare('SELECT fact FROM ai_facts WHERE user_id=? ORDER BY ts DESC LIMIT ?').all(uid, limit).map(r => r.fact),
  addFact: (uid, fact) => {
    db.prepare('INSERT INTO ai_facts (user_id,fact,ts) VALUES (?,?,?)').run(uid, fact.slice(0, 160), Date.now());
    db.prepare('DELETE FROM ai_facts WHERE user_id=? AND id NOT IN (SELECT id FROM ai_facts WHERE user_id=? ORDER BY ts DESC LIMIT 30)').run(uid, uid);
  },
  feed: (pairId, limit = 30) => {
    const rows = [];
    const push = (type, uid, text, ts) => rows.push({ type, uid, text, ts });
    db.prepare('SELECT from_user uid, pattern, ts FROM miss_events WHERE pair_id=? ORDER BY ts DESC LIMIT 20').all(pairId).forEach(r => push('miss', r.uid, '💓 kangen ×' + (r.pattern || 1), r.ts));
    db.prepare('SELECT user_id uid, text, ts FROM notes WHERE pair_id=?').all(pairId).forEach(r => push('note', r.uid, '📝 catatan: "' + (r.text || '').slice(0, 40) + '"', r.ts));
    db.prepare('SELECT user_id uid, day, ts FROM answers WHERE pair_id=? ORDER BY ts DESC LIMIT 15').all(pairId).forEach(r => push('answer', r.uid, '❓ jawab pertanyaan harian', r.ts));
    db.prepare('SELECT user_id uid, caption, ts FROM photos WHERE pair_id=? ORDER BY ts DESC LIMIT 15').all(pairId).forEach(r => push('photo', r.uid, '📸 kirim foto harian', r.ts));
    db.prepare('SELECT user_id uid, caption, ts FROM memories WHERE pair_id=? ORDER BY ts DESC LIMIT 15').all(pairId).forEach(r => push('memory', r.uid, '🖼️ kenangan baru' + (r.caption ? ': "' + r.caption.slice(0, 30) + '"' : ''), r.ts));
    db.prepare('SELECT user_id uid, dur, ts FROM voices WHERE pair_id=? ORDER BY ts DESC LIMIT 10').all(pairId).forEach(r => push('voice', r.uid, '🎤 pesan suara ' + r.dur + 'd', r.ts));
    db.prepare('SELECT text, done, created_by uid, ts FROM bucket WHERE pair_id=? ORDER BY ts DESC LIMIT 10').all(pairId).forEach(r => push('bucket', r.uid, (r.done ? '🪣✅ ' : '🪣 impian baru: ') + r.text.slice(0, 30), r.ts));
    db.prepare('SELECT user_id uid, kind, pot, amount, note, ts FROM expenses WHERE pair_id=? ORDER BY ts DESC LIMIT 15').all(pairId).forEach(r => push('exp', r.uid, (r.pot === 'sav' ? '🏦 ' : '💰 ') + (r.kind === 'in' ? '+' : '−') + 'Rp' + Math.round(r.amount / 1000) + 'rb' + (r.note ? ' — ' + r.note.slice(0, 25) : ''), r.ts));
    db.prepare('SELECT user_id uid, title, ts FROM letters WHERE pair_id=? ORDER BY ts DESC LIMIT 8').all(pairId).forEach(r => push('letter', r.uid, '💌 surat: "' + (r.title || '').slice(0, 30) + '"', r.ts));
    db.prepare('SELECT user_id uid, ts FROM capsules WHERE pair_id=? ORDER BY ts DESC LIMIT 6').all(pairId).forEach(r => push('capsule', r.uid, '🎁 kirim kado', r.ts));
    db.prepare('SELECT user_id uid, name, ts FROM pins WHERE pair_id=? ORDER BY ts DESC LIMIT 8').all(pairId).forEach(r => push('pin', r.uid, '📌 pin: ' + (r.name || '').slice(0, 30), r.ts));
    // --- notif bell butuh semua kabar: chat, habit, jadwal, game, mood, quiz ---
    db.prepare('SELECT user_id uid, kind, ts FROM couple_msgs WHERE pair_id=? ORDER BY ts DESC LIMIT 12').all(pairId).forEach(r => push('chat', r.uid, r.kind === 'img' ? '📷 kirim foto' : '💬 chat baru', r.ts));
    db.prepare('SELECT hc.user_id uid, h.name, hc.ts FROM habit_checks hc JOIN habits h ON h.id=hc.habit_id WHERE h.pair_id=? ORDER BY hc.ts DESC LIMIT 12').all(pairId).forEach(r => push('habit', r.uid, '🎯 ✓ "' + (r.name || '').slice(0, 25) + '"', r.ts));
    db.prepare('SELECT created_by uid, title, start_time ts FROM schedules WHERE pair_id=? ORDER BY start_time DESC LIMIT 10').all(pairId).forEach(r => push('sched', r.uid, '📅 jadwal: "' + (r.title || '').slice(0, 30) + '"', r.ts));
    db.prepare('SELECT winner_id uid, game, ts FROM suit_results WHERE pair_id=? ORDER BY ts DESC LIMIT 8').all(pairId).forEach(r => push('game', r.uid, '🎮 menang main ' + ({ suit: 'suit', tap: 'adu cepat', match: 'dua hati', ulta: 'ular tangga', ttt: 'xoxo' }[r.game] || 'game'), r.ts));
    db.prepare('SELECT user_id uid, mood, ts FROM mood_log WHERE pair_id=? ORDER BY ts DESC LIMIT 8').all(pairId).forEach(r => push('mood', r.uid, 'lagi ' + (r.mood || '😊'), r.ts));
    db.prepare('SELECT user_id uid, ts FROM quiz WHERE pair_id=? ORDER BY ts DESC LIMIT 6').all(pairId).forEach(r => push('quiz', r.uid, '💘 isi quiz kenalan', r.ts));
    return rows.sort((a, b) => b.ts - a.ts).slice(0, limit);
  },
  addPush: (uid, sub) => db.prepare('INSERT OR REPLACE INTO push_subs (user_id,endpoint,auth,p256dh,ts) VALUES (?,?,?,?,?)').run(uid, sub.endpoint, sub.keys.auth, sub.keys.p256dh, Date.now()),
  delPush: (endpoint) => db.prepare('DELETE FROM push_subs WHERE endpoint=?').run(endpoint),
  pushFor: (uid) => db.prepare('SELECT * FROM push_subs WHERE user_id=?').all(uid),
  letters: (pairId) => db.prepare('SELECT l.*, u.name from_name FROM letters l JOIN users u ON u.id=l.user_id WHERE l.pair_id=? ORDER BY l.ts DESC LIMIT 50').all(pairId),
  addLetter: (pairId, uid, title, text) => db.prepare('INSERT INTO letters (pair_id,user_id,title,text,ts) VALUES (?,?,?,?,?)').run(pairId, uid, title, text, Date.now()),
  delLetter: (pairId, id, uid) => db.prepare('DELETE FROM letters WHERE pair_id=? AND id=? AND user_id=?').run(pairId, id, uid),
  logMood: (uid, pairId, mood) => {
    db.prepare('INSERT INTO mood_log (user_id,pair_id,mood,ts) VALUES (?,?,?,?)').run(uid, pairId, mood, Date.now());
    db.prepare('DELETE FROM mood_log WHERE user_id=? AND ts<?').run(uid, Date.now() - 30 * 86400000);
  },
  moodWeek: (pairId, since) => db.prepare('SELECT user_id, mood, ts FROM mood_log WHERE pair_id=? AND ts>? ORDER BY ts').all(pairId, since),
  suitAdd: (pairId, winnerId, game = 'suit') => db.prepare('INSERT INTO suit_results (pair_id,winner_id,game,ts) VALUES (?,?,?,?)').run(pairId, winnerId, game, Date.now()),
  suitStats: (pairId) => db.prepare('SELECT winner_id, COUNT(*) n FROM suit_results WHERE pair_id=? GROUP BY winner_id').all(pairId),
  scoreWeek: (pairId, since) => db.prepare('SELECT game, winner_id, COUNT(*) n FROM suit_results WHERE pair_id=? AND ts>? GROUP BY game, winner_id').all(pairId, since),

  // --- tempat favorit ---
  addPin: (pairId, uid, name, lat, lng) => { db.prepare('INSERT INTO pins (id,pair_id,user_id,name,lat,lng,ts) VALUES (?,?,?,?,?,?,?)').run(id(), pairId, uid, name, lat, lng, Date.now()); },
  pins: (pairId) => db.prepare('SELECT p.*, u.name by_name FROM pins p JOIN users u ON u.id=p.user_id WHERE p.pair_id=? ORDER BY p.ts DESC').all(pairId),
  delPin: (pairId, pinId, uid) => db.prepare('DELETE FROM pins WHERE pair_id=? AND id=? AND user_id=?').run(pairId, pinId, uid),
  pinPhoto: (pairId, pinId, img) => db.prepare('UPDATE pins SET img=? WHERE pair_id=? AND id=?').run(img, pairId, pinId),

  // --- mini-chat pasangan ---
  addCMsg: (pairId, uid, text, kind = 'text') => {
    const mid = id();
    db.prepare('INSERT INTO couple_msgs (id,pair_id,user_id,text,kind,ts) VALUES (?,?,?,?,?,?)').run(mid, pairId, uid, text, kind, Date.now());
    db.prepare('DELETE FROM couple_msgs WHERE pair_id=? AND id NOT IN (SELECT id FROM couple_msgs WHERE pair_id=? ORDER BY ts DESC LIMIT 400)').run(pairId, pairId);
    return mid;
  },
  cmsgs: (pairId, n = 80) => db.prepare('SELECT m.*, u.name from_name FROM couple_msgs m LEFT JOIN users u ON u.id=m.user_id WHERE m.pair_id=? ORDER BY m.ts DESC LIMIT ?').all(pairId, n).reverse(),
  lastCmsgTs: (pairId) => db.prepare('SELECT ts FROM couple_msgs WHERE pair_id=? ORDER BY ts DESC LIMIT 1').get(pairId)?.ts || 0,
  delCMsg: (pairId, msgId, uid) => db.prepare('DELETE FROM couple_msgs WHERE pair_id=? AND id=? AND user_id=?').run(pairId, msgId, uid),
  delPhoto: (pairId, day, uid) => db.prepare('DELETE FROM photos WHERE pair_id=? AND day=? AND user_id=?').run(pairId, day, uid),

  // --- habit bareng ---
  addHabit: (pairId, uid, name) => { db.prepare('INSERT INTO habits (id,pair_id,name,by,ts) VALUES (?,?,?,?,?)').run(id(), pairId, name, uid, Date.now()); },
  habits: (pairId) => db.prepare('SELECT h.*, u.name by_name FROM habits h JOIN users u ON u.id=h.by WHERE h.pair_id=? ORDER BY h.ts').all(pairId),
  delHabit: (pairId, hid) => { db.prepare('DELETE FROM habits WHERE pair_id=? AND id=?').run(pairId, hid); db.prepare('DELETE FROM habit_checks WHERE habit_id=?').run(hid); },
  habitCheck: (hid, uid, day) => db.prepare('INSERT OR IGNORE INTO habit_checks (habit_id,user_id,day,ts) VALUES (?,?,?,?)').run(hid, uid, day, Date.now()),
  habitUncheck: (hid, uid, day) => db.prepare('DELETE FROM habit_checks WHERE habit_id=? AND user_id=? AND day=?').run(hid, uid, day),
  habitChecks: (hid, days) => db.prepare('SELECT user_id, day FROM habit_checks WHERE habit_id=? AND day>=?').all(hid, days),

  // --- dompet kalian (keuangan bareng) ---
  addExp: (pairId, uid, kind, amount, note, pot = 'daily') => { db.prepare('INSERT INTO expenses (id,pair_id,user_id,kind,amount,note,pot,ts) VALUES (?,?,?,?,?,?,?,?)').run(id(), pairId, uid, kind, amount, note, pot, Date.now()); },
  exps: (pairId, fromTs) => db.prepare('SELECT e.*, u.name by_name FROM expenses e JOIN users u ON u.id=e.user_id WHERE e.pair_id=? AND e.ts>=? ORDER BY e.ts DESC').all(pairId, fromTs),
  delExp: (pairId, expId, uid) => db.prepare('DELETE FROM expenses WHERE pair_id=? AND id=? AND user_id=?').run(pairId, expId, uid),

  // --- love league: hitungan aktivitas per user bulan ini ---
  leagueCounts: (pairId, since) => ({
    miss: db.prepare('SELECT from_user uid, COUNT(*) n FROM miss_events WHERE pair_id=? AND ts>=? GROUP BY from_user').all(pairId, since),
    games: db.prepare('SELECT winner_id uid, game, COUNT(*) n FROM suit_results WHERE pair_id=? AND ts>=? AND winner_id!=\'draw\' GROUP BY winner_id, game').all(pairId, since),
    photos: db.prepare('SELECT user_id uid, COUNT(*) n FROM photos WHERE pair_id=? AND ts>=? GROUP BY user_id').all(pairId, since),
    memories: db.prepare('SELECT user_id uid, COUNT(*) n FROM memories WHERE pair_id=? AND ts>=? GROUP BY user_id').all(pairId, since),
    msgs: db.prepare('SELECT user_id uid, COUNT(*) n FROM couple_msgs WHERE pair_id=? AND ts>=? GROUP BY user_id').all(pairId, since),
    habits: db.prepare('SELECT c.user_id uid, COUNT(*) n FROM habit_checks c JOIN habits h ON h.id=c.habit_id WHERE h.pair_id=? AND c.ts>=? GROUP BY c.user_id').all(pairId, since),
    letters: db.prepare('SELECT user_id uid, COUNT(*) n FROM letters WHERE pair_id=? AND ts>=? GROUP BY user_id').all(pairId, since),
    pins: db.prepare('SELECT user_id uid, COUNT(*) n FROM pins WHERE pair_id=? AND ts>=? GROUP BY user_id').all(pairId, since),
  }),

  // --- quiz kenal ---
  quizGet: (pairId, day, uid) => db.prepare('SELECT q.*, u.name by_name FROM quiz q JOIN users u ON u.id=q.user_id WHERE q.pair_id=? AND q.day=? AND q.user_id=?').get(pairId, day, uid),
  quizSet: (pairId, day, uid, answers) => db.prepare('INSERT INTO quiz (id,pair_id,day,user_id,answers,ts) VALUES (?,?,?,?,?,?) ON CONFLICT(pair_id,day,user_id) DO UPDATE SET answers=excluded.answers, ts=excluded.ts').run(id(), pairId, day, uid, JSON.stringify(answers), Date.now()),
  quizGuessSet: (quizId, uid, guesses) => db.prepare('INSERT INTO quiz_guesses (quiz_id,user_id,guesses,ts) VALUES (?,?,?,?) ON CONFLICT(quiz_id,user_id) DO UPDATE SET guesses=excluded.guesses, ts=excluded.ts').run(quizId, uid, JSON.stringify(guesses), Date.now()),
  quizGuessGet: (quizId, uid) => db.prepare('SELECT * FROM quiz_guesses WHERE quiz_id=? AND user_id=?').get(quizId, uid),
  activityDays: (pairId, since) => {
    const days = {};
    const add = ts => { const d = new Date(ts).toDateString(); days[d] = (days[d] || 0) + 1; };
    const q = (sql) => db.prepare(sql).all(pairId, since).forEach(r => add(r.ts));
    q('SELECT ts FROM miss_events WHERE pair_id=? AND ts>?');
    q('SELECT ts FROM answers WHERE pair_id=? AND ts>?');
    q('SELECT ts FROM photos WHERE pair_id=? AND ts>?');
    q('SELECT ts FROM memories WHERE pair_id=? AND ts>?');
    q('SELECT ts FROM voices WHERE pair_id=? AND ts>?');
    q('SELECT ts FROM notes WHERE pair_id=? AND ts>?');
    q('SELECT ts FROM bucket WHERE pair_id=? AND ts>?');
    return days;
  },
  // taman kalian — xp total dari semua interaksi (lifetime)
  gardenXp: (pairId) => {
    const c = (t, w = '') => db.prepare(`SELECT COUNT(*) c FROM ${t} WHERE pair_id=? ${w}`).get(pairId).c;
    return {
      miss: c('miss_events'), msgs: c('couple_msgs'), photos: c('photos'), mems: c('memories'),
      pins: c('pins'), letters: c('letters'), saves: c('expenses'), games: c('suit_results'),
      habits: db.prepare('SELECT COUNT(*) c FROM habit_checks hc JOIN habits h ON h.id=hc.habit_id WHERE h.pair_id=?').get(pairId).c,
      answers: db.prepare('SELECT COUNT(DISTINCT day) c FROM answers WHERE pair_id=?').get(pairId).c,
    };
  },
  // galeri — semua media kalian di satu tempat
  gallery: (pairId) => {
    const mems = db.prepare('SELECT m.id, m.user_id uid, m.img, m.caption, m.ts, u.name by_name FROM memories m JOIN users u ON u.id=m.user_id WHERE m.pair_id=? AND m.img IS NOT NULL ORDER BY m.ts DESC LIMIT 40').all(pairId).map(r => ({ ...r, src: 'mem' }));
    const chat = db.prepare("SELECT cm.id, cm.user_id uid, cm.text img, '' caption, cm.ts, u.name by_name FROM couple_msgs cm JOIN users u ON u.id=cm.user_id WHERE cm.pair_id=? AND cm.kind='img' ORDER BY cm.ts DESC LIMIT 40").all(pairId).map(r => ({ ...r, src: 'chat' }));
    const daily = db.prepare('SELECT p.day id, p.user_id uid, p.img, p.caption, p.ts, u.name by_name FROM photos p JOIN users u ON u.id=p.user_id WHERE p.pair_id=? AND p.img IS NOT NULL ORDER BY p.ts DESC LIMIT 40').all(pairId).map(r => ({ ...r, src: 'foto' }));
    const pinph = db.prepare('SELECT p.id, p.user_id uid, p.img, p.name caption, p.ts, u.name by_name FROM pins p JOIN users u ON u.id=p.user_id WHERE p.pair_id=? AND p.img IS NOT NULL ORDER BY p.ts DESC LIMIT 20').all(pairId).map(r => ({ ...r, src: 'pin' }));
    return [...mems, ...chat, ...daily, ...pinph].sort((a, b) => b.ts - a.ts).slice(0, 60);
  },
  monthStats: (pairId, since) => ({
    miss: db.prepare('SELECT COUNT(*) c FROM miss_events WHERE pair_id=? AND ts>=?').get(pairId, since).c,
    miss_by: db.prepare('SELECT from_user, COUNT(*) c FROM miss_events WHERE pair_id=? AND ts>=? GROUP BY from_user').all(pairId, since),
    photos: db.prepare('SELECT COUNT(*) c FROM photos WHERE pair_id=? AND ts>=?').get(pairId, since).c,
    memories: db.prepare('SELECT COUNT(*) c FROM memories WHERE pair_id=? AND ts>=?').get(pairId, since).c,
    voices: db.prepare('SELECT COUNT(*) c FROM voices WHERE pair_id=? AND ts>=?').get(pairId, since).c,
    schedules: db.prepare('SELECT COUNT(*) c FROM schedules WHERE pair_id=? AND start_time>=?').get(pairId, since).c,
    answers: db.prepare("SELECT COUNT(DISTINCT day) c FROM answers WHERE pair_id=? AND day>=?").get(pairId, new Date(since).toISOString().slice(0, 10)).c,
    bucket_done: db.prepare('SELECT COUNT(*) c FROM bucket WHERE pair_id=? AND done=1').get(pairId).c,
  }),

  breakPairAll: (pairId) => {
    // habit_checks ngikut habit — hapus dulu sebelum habits-nya hilang
    try { db.prepare('DELETE FROM habit_checks WHERE habit_id IN (SELECT id FROM habits WHERE pair_id=?)').run(pairId); } catch {}
    ['notes', 'answers', 'photos', 'bucket', 'memories', 'voices', 'reactions', 'capsules',
      'couple_msgs', 'letters', 'pins', 'expenses', 'habits', 'quiz', 'suit_results', 'mood_log',
      'secrets', 'love_meter']
      .forEach(t => { try { db.prepare(`DELETE FROM ${t} WHERE pair_id=?`).run(pairId); } catch {} });
  },

  // love streak — hari di mana DUA-DUANYA aktif (chat/kangen/habit/mood/foto/uang)
  activityDays: (pairId) => {
    const uids = db.prepare('SELECT id FROM users WHERE pair_id=?').all(pairId).map(r => r.id);
    const days = uids.map(() => new Set());
    const add = (rows, col) => rows.forEach(r => { const i = uids.indexOf(r[col]); if (i >= 0) days[i].add(new Date(r.ts).toDateString()); });
    add(db.prepare('SELECT user_id, ts FROM couple_msgs WHERE pair_id=? ORDER BY ts DESC LIMIT 4000').all(pairId), 'user_id');
    add(db.prepare('SELECT from_user AS user_id, ts FROM miss_events WHERE pair_id=? ORDER BY ts DESC LIMIT 3000').all(pairId), 'user_id');
    add(db.prepare('SELECT hc.user_id, hc.ts FROM habit_checks hc JOIN habits h ON h.id=hc.habit_id WHERE h.pair_id=?').all(pairId), 'user_id');
    add(db.prepare('SELECT user_id, ts FROM mood_log WHERE pair_id=?').all(pairId), 'user_id');
    add(db.prepare('SELECT user_id, ts FROM photos WHERE pair_id=?').all(pairId), 'user_id');
    add(db.prepare('SELECT user_id, ts FROM expenses WHERE pair_id=?').all(pairId), 'user_id');
    return days;
  },
  loveStreak: (pairId) => {
    const days = store.activityDays(pairId);
    if (days.length < 2) return 0;
    const both = new Set([...days[0]].filter(d => days[1].has(d)));
    let streak = 0; const d = new Date();
    if (!both.has(d.toDateString())) d.setDate(d.getDate() - 1);
    while (both.has(d.toDateString())) { streak++; d.setDate(d.getDate() - 1); }
    return streak;
  },
  // rekap mingguan — dipakai wrap card
  weekWrap: (pairId) => {
    const since = Date.now() - 7 * 86400000;
    const c = (t) => db.prepare(`SELECT COUNT(*) c FROM ${t} WHERE pair_id=? AND ts>=?`).get(pairId, since).c;
    return {
      msgs: c('couple_msgs'), miss: c('miss_events'), photos: c('photos'), mems: c('memories'),
      letters: c('letters'), games: c('suit_results'),
      habits: db.prepare('SELECT COUNT(*) c FROM habit_checks hc JOIN habits h ON h.id=hc.habit_id WHERE h.pair_id=? AND hc.ts>=?').get(pairId, since).c,
      spent: db.prepare("SELECT COALESCE(SUM(amount),0) s FROM expenses WHERE pair_id=? AND kind='out' AND pot='daily' AND ts>=?").get(pairId, since).s,
      income: db.prepare("SELECT COALESCE(SUM(amount),0) s FROM expenses WHERE pair_id=? AND kind='in' AND pot='daily' AND ts>=?").get(pairId, since).s,
      saved: db.prepare("SELECT COALESCE(SUM(amount),0) s FROM expenses WHERE pair_id=? AND kind='in' AND pot='saving' AND ts>=?").get(pairId, since).s,
    };
  },
  searchCmsgs: (pairId, q) => db.prepare(
    "SELECT m.*, u.name from_name FROM couple_msgs m JOIN users u ON u.id=m.user_id WHERE m.pair_id=? AND m.kind='text' AND m.text LIKE ? ESCAPE '\\' ORDER BY m.ts DESC LIMIT 50")
    .all(pairId, '%' + String(q).replace(/[%_\\]/g, m => '\\' + m) + '%'),

  // --- Secret Box + Love Meter ---
  secrets: (pairId) => db.prepare('SELECT s.*, u.name from_name FROM secrets s LEFT JOIN users u ON u.id=s.user_id WHERE s.pair_id=? ORDER BY s.ts DESC LIMIT 60').all(pairId),
  addSecret: (pairId, uid, kind, text) => db.prepare('INSERT INTO secrets (id,pair_id,user_id,kind,text,ts) VALUES (?,?,?,?,?,?)').run(id(), pairId, uid, kind, text, Date.now()),
  delSecret: (pairId, sid, uid) => db.prepare('DELETE FROM secrets WHERE pair_id=? AND id=? AND user_id=?').run(pairId, sid, uid),
  setLove: (pairId, uid, day, value) => db.prepare('INSERT INTO love_meter (user_id,pair_id,day,value,ts) VALUES (?,?,?,?,?) ON CONFLICT(user_id,day) DO UPDATE SET value=excluded.value,ts=excluded.ts').run(uid, pairId, day, Math.max(0, Math.min(100, value | 0)), Date.now()),
  loveToday: (pairId, day) => db.prepare('SELECT user_id, value FROM love_meter WHERE pair_id=? AND day=?').all(pairId, day),
  loveWeek: (pairId, sinceDay) => db.prepare('SELECT user_id, day, value FROM love_meter WHERE pair_id=? AND day>=? ORDER BY day').all(pairId, sinceDay),

  // reset per kategori — pair tetap utuh, cuma data pilihan yang dihapus
  resetPair: (pairId, cats) => {
    const del = (t) => { try { db.prepare(`DELETE FROM ${t} WHERE pair_id=?`).run(pairId); } catch {} };
    const uids = db.prepare('SELECT id FROM users WHERE pair_id=?').all(pairId).map(r => r.id);
    const delU = (t) => { try { uids.forEach(u => db.prepare(`DELETE FROM ${t} WHERE user_id=?`).run(u)); } catch {} };
    const MAP = {
      chat:    () => del('couple_msgs'),
      foto:    () => ['photos', 'memories', 'voices'].forEach(del),
      surat:   () => ['letters', 'capsules'].forEach(del),
      pin:     () => del('pins'),
      uang:    () => { del('expenses'); try { db.prepare('DELETE FROM kv WHERE k=?').run('goal:' + pairId); } catch {} },
      habit:   () => { try { db.prepare('DELETE FROM habit_checks WHERE habit_id IN (SELECT id FROM habits WHERE pair_id=?)').run(pairId); } catch {} del('habits'); del('schedules'); },
      game:    () => { try { db.prepare('DELETE FROM quiz_guesses WHERE quiz_id IN (SELECT id FROM quiz WHERE pair_id=?)').run(pairId); } catch {} del('quiz'); del('suit_results'); },
      mood:    () => { del('mood_log'); del('miss_events'); del('love_meter'); },
      rahasia: () => del('secrets'),
      catatan: () => ['notes', 'answers'].forEach(del),
      bucket:  () => del('bucket'),
      reaksi:  () => del('reactions'),
      ai:      () => { delU('chat_msgs'); delU('ai_facts'); },
    };
    const done = [];
    cats.forEach(c => { if (MAP[c]) { MAP[c](); done.push(c); } });
    return done;
  },
  RESET_CATS: ['chat', 'foto', 'surat', 'pin', 'uang', 'habit', 'game', 'mood', 'catatan', 'bucket', 'reaksi', 'ai', 'rahasia'],
};
