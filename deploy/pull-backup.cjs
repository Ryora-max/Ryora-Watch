// Backup puller laptop — peran baru laptop pasca-migrasi: BUKAN server lagi,
// tapi penarik cadangan. Tiap laptop hidup, script ini menarik snapshot database
// dari server Railway (endpoint /api/dbexport berkunci) dan simpan rotasi harian
// di data/backups-cloud/. Data kalian tetap punya copy di mesin sendiri.
// Dijalankan manual/terjadwal — aman diulang kapan saja (idempotent per-hari).
const fs = require('fs');
const path = require('path');

const KEY = process.env.DBEXPORT_KEY;
const BASE = process.env.CLOUD_URL || 'https://ryora-watch-production.up.railway.app';
if (!KEY) { console.log('[pull] DBEXPORT_KEY tidak diset — skip'); process.exit(0); }

(async () => {
  try {
    const dir = path.join(__dirname, '..', 'data', 'backups-cloud');
    fs.mkdirSync(dir, { recursive: true });
    const today = new Date().toISOString().slice(0, 10);
    const out = path.join(dir, `cloud-${today}.db`);
    if (fs.existsSync(out)) { console.log('[pull] hari ini sudah ada — skip'); process.exit(0); }
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), 60000);
    const r = await fetch(`${BASE}/api/dbexport?key=${KEY}`, { signal: ctl.signal });
    clearTimeout(to);
    if (!r.ok) { console.log('[pull] status', r.status, '— server mungkin tidur/mati'); process.exit(1); }
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 100 || buf.slice(0, 15).toString('latin1') !== 'SQLite format 3') {
      console.log('[pull] bukan sqlite valid — batal simpan'); process.exit(1);
    }
    fs.writeFileSync(out, buf);
    // rotasi 14 hari
    const keep = fs.readdirSync(dir).filter(f => f.startsWith('cloud-') && f.endsWith('.db')).sort();
    while (keep.length > 14) { try { fs.unlinkSync(path.join(dir, keep.shift())); } catch { break; } }
    console.log(`[pull] OK — ${(buf.length / 1048576).toFixed(1)}MB tersimpan di ${out}`);
  } catch (e) { console.log('[pull] gagal:', String(e.message || e).slice(0, 100)); process.exit(1); }
  process.exit(0);
})();
