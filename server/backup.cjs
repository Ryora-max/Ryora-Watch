// Backup mirror Turso — child process TERPISAH dari event loop server.
// libsql sync call ke remote = ~400ms freeze per roundtrip; di dalam proses utama
// itu membekukan SEMUA request/socket. Di sini beku pun nggak ngaruh.
const Database = require('libsql');

const url = process.env.TURSO_URL, tok = process.env.TURSO_TOKEN || '';
if (!url) { console.log('[backup] TURSO_URL kosong — skip'); process.exit(0); }

const db = new Database('data/couple.db', { readonly: true });
db.exec('PRAGMA busy_timeout=5000');
const rem = new Database(url, { authToken: tok });

(async () => {
  const t0 = Date.now();
  let pushed = 0;
  try {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(t => t.name);
    // schema hanya disync SEKALI per proses — tapi karena proses ini ephemeral, tetap perlu.
    // hemat roundtrip: gabung semua DDL dalam satu exec string
    const schema = db.prepare("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%'").all();
    try { rem.exec(schema.map(s => s.sql).join(';\n')); } catch {}
    for (const t of tables) {
      try {
        const rows = db.prepare(`SELECT * FROM "${t}"`).all();
        if (!rows.length) continue;
        const cols = Object.keys(rows[0]).filter(c => c !== '_metadata');
        const colList = cols.map(c => `"${c}"`).join(',');
        for (let i = 0; i < rows.length; i += 200) {
          const chunk = rows.slice(i, i + 200);
          const ph = chunk.map(() => `(${cols.map(() => '?').join(',')})`).join(',');
          const args = chunk.flatMap(r => cols.map(c => r[c] === undefined ? null : r[c]));
          rem.prepare(`INSERT OR REPLACE INTO "${t}" (${colList}) VALUES ${ph}`).run(...args);
          pushed += chunk.length;
        }
      } catch (e) { console.log(`[backup] tabel ${t}:`, String(e.message).slice(0, 90)); }
    }
    console.log(`[backup] mirror OK — ${pushed} baris, ${Date.now() - t0}ms`);
  } catch (e) { console.log('[backup] gagal:', String(e.message).slice(0, 120)); }
  process.exit(0);
})();
