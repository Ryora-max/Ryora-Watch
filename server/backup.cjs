// Backup mirror Turso — child process TERPISAH dari event loop server.
// libsql sync call ke remote = ~400ms freeze per roundtrip; di dalam proses utama
// itu membekukan SEMUA request/socket. Di sini beku pun nggak ngaruh.
//
// batch 25 — EFFICIENCY REWRITE (akar masalah: kuota write Turso habis):
// Dulu SEMUA tabel ditulis ulang INSERT OR REPLACE tiap 5 menit (~6800 baris x 288x/hari
// ≈ 58 juta write/bulan) → kuota free plan habis, write diblokir server-side.
// Sekarang: hash konten tiap tabel lokal (murah, CPU lokal saja), push HANYA tabel yang
// berubah sejak push sukses terakhir. Hari tanpa aktivitas = 0 write. Hari aktif pun
// hanya tabel yang benar-benar berubah yang ditulis. State di deploy/mirror-state.json.
// Semantik write-only archive tetap: DELETE lokal tidak pernah menghapus baris mirror.
const Database = require('libsql');
const crypto = require('crypto');
const fs = require('fs');

const url = process.env.TURSO_URL, tok = process.env.TURSO_TOKEN || '';
if (!url) { console.log('[backup] TURSO_URL kosong — skip'); process.exit(0); }

const db = new Database('data/couple.db', { readonly: true });
db.exec('PRAGMA busy_timeout=5000');
const rem = new Database(url, { authToken: tok });

// Snapshot lokal harian — independen dari Turso. Kuota remote habis pun data tetap
// punya rotasi 7 hari di data/backups/. VACUUM INTO = konsisten walau db sedang live.
try {
  fs.mkdirSync('data/backups', { recursive: true });
  const today = new Date().toISOString().slice(0, 10);
  const snap = `data/backups/couple-${today}.db`;
  if (!fs.existsSync(snap)) {
    db.exec(`VACUUM INTO '${snap}'`);
    const keep = fs.readdirSync('data/backups').filter(f => f.startsWith('couple-') && f.endsWith('.db')).sort();
    while (keep.length > 7) { try { fs.unlinkSync('data/backups/' + keep.shift()); } catch { break; } }
    console.log('[backup] snapshot lokal harian:', snap);
  }
} catch (e) { console.log('[backup] snapshot lokal gagal:', String(e.message).slice(0, 90)); }

const STATE_FILE = 'deploy/mirror-state.json';
let state = {};
try { state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch {}
if (!state.hash) state.hash = {};

const hashRows = rows => crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex').slice(0, 16);

(async () => {
  const t0 = Date.now();
  let pushed = 0, scanned = 0;
  try {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(t => t.name);
    // schema hanya disync SEKALI per proses — tapi karena proses ini ephemeral, tetap perlu.
    // hemat roundtrip: gabung semua DDL dalam satu exec string
    const schema = db.prepare("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%'").all();
    try { rem.exec(schema.map(s => s.sql).join(';\n')); } catch {}

    // fingerprint lokal dulu — nol roundtrip remote untuk tabel yang tak berubah
    const changed = [];
    for (const t of tables) {
      let rows;
      try { rows = db.prepare(`SELECT * FROM "${t}"`).all(); } catch { continue; }
      scanned++;
      if (!rows.length) continue;
      const h = hashRows(rows);
      if (state.hash[t] === h) continue;
      changed.push({ t, rows, h });
    }
    if (!changed.length) {
      console.log(`[backup] mirror skip — tidak ada tabel berubah (${scanned} tabel discan), ${Date.now() - t0}ms`);
      process.exit(0);
    }

    const failed = [];
    for (const { t, rows, h } of changed) {
      try {
        const cols = Object.keys(rows[0]).filter(c => c !== '_metadata');
        const colList = cols.map(c => `"${c}"`).join(',');
        for (let i = 0; i < rows.length; i += 200) {
          const chunk = rows.slice(i, i + 200);
          const ph = chunk.map(() => `(${cols.map(() => '?').join(',')})`).join(',');
          const args = chunk.flatMap(r => cols.map(c => r[c] === undefined ? null : r[c]));
          rem.prepare(`INSERT OR REPLACE INTO "${t}" (${colList}) VALUES ${ph}`).run(...args);
          pushed += chunk.length;
        }
        state.hash[t] = h; // tandai hanya kalau push tabel ini sukses penuh
      } catch (e) {
        failed.push(t);
        console.log(`[backup] tabel ${t}:`, String(e.message).slice(0, 90));
      }
    }
    try { fs.writeFileSync(STATE_FILE, JSON.stringify(state)); } catch {}
    console.log(`[backup] mirror OK — ${pushed} baris di ${changed.length - failed.length}/${changed.length} tabel berubah, ${Date.now() - t0}ms`);
  } catch (e) { console.log('[backup] gagal:', String(e.message).slice(0, 120)); }
  process.exit(0);
})();
