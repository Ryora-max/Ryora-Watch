// AUTO-DEPLOY watcher — poll GitHub, pull, restart server.
// RESILIENT: semua operasi git/network async + timeout — event loop tak pernah beku,
// jadi handler exit server selalu keproses instan (dulu execSync hang = watcher mati rasa).
//
// PELAJARAN FREEZE 9 Des 2026 — jangan pernah tulis ke console interaktif:
// server/watcher/loop.bat semua stdio:'inherit' ke SATU jendela console. Di Windows
// console-write itu SINKRON — kalau jendelanya masuk mode select/mark (atau macet),
// console.log pertama membekukan proses SELAMANYA (0 CPU, bukan crash — watchdog exit
// tak pernah bisa mendeteksinya). Karena itu SEMUA output di sini ke FILE, dan server
// di-spawn dengan file descriptor log — bukan inherit console.
const { execSync, spawn, exec } = require('node:child_process');
const { promisify } = require('node:util');
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const ROOT = path.resolve(__dirname, '..');
const POLL = 60e3; // cek tiap 60 detik
const execP = promisify(exec);

const sh = async (cmd, timeout = 20000) => (await execP(cmd, { cwd: ROOT, timeout, maxBuffer: 1024 * 1024 })).stdout.trim();
// sync cuma buat operasi lokal cepat di startup (netstat/taskkill — bukan network)
const shSync = (cmd, opts = {}) => execSync(cmd, { cwd: ROOT, stdio: 'pipe', timeout: 10000, ...opts }).toString().trim();
let server = null, stopping = false, spawnedAt = 0, fastDeaths = 0;

// --- LOGGING KE FILE (rotasi sederhana saat watcher start) ---
for (const f of ['server.log', 'watch.log']) {
  try {
    const p = path.join(ROOT, 'deploy', f);
    if (fs.existsSync(p) && fs.statSync(p).size > 1500 * 1024) {
      try { fs.unlinkSync(p + '.old'); } catch {}
      fs.renameSync(p, p + '.old');
    }
  } catch {}
}
const wlogStream = fs.createWriteStream(path.join(ROOT, 'deploy', 'watch.log'), { flags: 'a' });
const wlog = (...a) => wlogStream.write(new Date().toLocaleString('id-ID') + ' ' + a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ') + '\n');
// fd log server — dipakai sebagai stdout+stderr anak server (bukan console!)
const srvFd = fs.openSync(path.join(ROOT, 'deploy', 'server.log'), 'a');

// watcher TIDAK BOLEH mati — kalau dia mati, nggak ada yang jagain server.
process.on('uncaughtException', e => wlog('[deploy] err-dicegah:', String(e.message || e).slice(0, 150)));
process.on('unhandledRejection', e => wlog('[deploy] rej-dicegah:', String(e?.message || e).slice(0, 150)));

// bebaskan :3000 dari proses orphan (server lama yang pegang port tapi bukan anak kita)
const freePort = () => {
  try {
    shSync('netstat -ano').split('\n').forEach(l => {
      const m = l.match(/^\s*TCP\s+\S+:3000\s+\S+\s+LISTENING\s+(\d+)/);
      if (m && m[1] !== String(server?.pid)) {
        try { execSync(`taskkill /PID ${m[1]} /F`, { stdio: 'pipe', timeout: 8000 }); wlog('[deploy] :3000 direbut dari pid', m[1]); } catch {}
      }
    });
  } catch {}
};

const start = () => {
  if (server && server.exitCode === null && !server.killed) return; // masih hidup — JANGAN dobel spawn
  freePort();
  spawnedAt = Date.now();
  // stdio fd file — console window TIDAK PERNAH disentuh server. Kalau jendela loop.bat
  // ke-select/macet, server tetap jalan normal.
  const child = spawn('node', ['--env-file-if-exists=.env', 'server/boot.js'], { cwd: ROOT, stdio: ['ignore', srvFd, srvFd] });
  server = child;
  child.on('exit', () => {
    // PENTING: cuma proses AKTIF yang boleh memicu respawn.
    // Dulu handler proses lama (yang sudah digantikan) ikut spawn pengganti —
    // dua instance hidup bersamaan → saling bunuh di :3000 → crash-loop abadi.
    if (stopping || server !== child) return;
    fastDeaths = Date.now() - spawnedAt > 60e3 ? 1 : fastDeaths + 1;
    const wait = fastDeaths >= 4 ? 30e3 : 3e3;
    wlog(`[deploy] server mati — restart ${wait / 1000}d`);
    setTimeout(start, wait);
  });
  wlog('[deploy] server jalan (pid', child.pid + ')');
};
const restart = () => {
  const child = server;
  if (!child || child.exitCode !== null) { start(); return; }
  stopping = true;
  // tunggu kematian BETULAN — dulu cuma nebak 800ms, dan kalau proses mati
  // lebih lambat (zombie-kill instance baru / flush SQLite), exit handler-nya
  // mengira crash lalu spawn instance ekstra → double-instance loop.
  child.once('exit', () => setTimeout(() => { stopping = false; start(); }, 400));
  try { child.kill(); } catch {}
  // fallback: kalau 6 detik tak mati juga, paksa lewat taskkill
  setTimeout(() => {
    if (stopping && server === child) {
      try { execSync(`taskkill /F /PID ${child.pid}`, { stdio: 'pipe', timeout: 8000 }); } catch {}
      setTimeout(() => { stopping = false; start(); }, 400);
    }
  }, 6000);
};

// --- HEALTH WATCHDOG — deteksi server BEKU (proses hidup, HTTP hang) ---
// Freeze total tak pernah memicu exit event, jadi watcher lama buta terhadapnya.
// 3x gagal berturut (±90 detik) = pasti macet, bukan GC pause — restart paksa.
let healthFails = 0;
const ping = () => new Promise(res => {
  const req = http.get({ host: '127.0.0.1', port: 3000, path: '/healthz', timeout: 4000 }, r => {
    r.resume();
    res(r.statusCode === 200);
  });
  req.on('error', () => res(false));
  req.on('timeout', () => { req.destroy(); res(false); });
});
const health = async () => {
  if (stopping) return;
  if (!server || server.exitCode !== null) return; // mati beneran — itu urusan exit handler
  if (Date.now() - spawnedAt < 90000) return; // masa boot — jangan keburu dihukum
  if (await ping()) { healthFails = 0; return; }
  healthFails++;
  wlog(`[deploy] health gagal ${healthFails}x`);
  if (healthFails >= 3) {
    healthFails = 0;
    wlog('[deploy] server BEKU — restart paksa');
    restart();
  }
};
setInterval(health, 30000);

let bootHash = null;
let checking = false;
const check = async () => {
  if (checking) return; // poll sebelumnya belum kelar — jangan numpuk
  checking = true;
  try {
    await sh('git fetch origin main', 25000);
    let local = await sh('git rev-parse HEAD');
    const remote = await sh('git rev-parse origin/main');
    if (local !== remote) {
      const ahead = await sh(`git rev-list --count ${local}..${remote}`);
      wlog(`[deploy] ${ahead} commit baru → pull ${remote.slice(0, 7)}`);
      await sh('git pull --ff-only origin main', 30000);
      const changed = await sh(`git diff --name-only ${local} ${remote}`);
      if (/package(-lock)?\.json/.test(changed)) {
        wlog('[deploy] npm install…');
        try { await execP('npm install', { cwd: ROOT, timeout: 240000, maxBuffer: 1024 * 1024 }); }
        catch (e) { wlog('[deploy] npm install gagal/timeout — lanjut aja, server tetap di-restart'); }
      }
      local = remote;
    }
    if (bootHash === null) { bootHash = local; return; } // baru nyala — jangan restart
    if (local !== bootHash) {
      wlog('[deploy] versi beda → restart ke', local.slice(0, 7));
      restart();
      bootHash = local;
      wlog('[deploy] live di', local.slice(0, 7), '✓');
    }
  } catch (e) {
    const msg = String(e.stderr || e.message || '').slice(0, 160);
    if (!/Could not resolve|network|timed out|ff-only|TIMEOUT/i.test(msg)) wlog('[deploy] skip:', msg.split('\n')[0]);
  } finally { checking = false; }
};

// heartbeat — bukti watcher hidup, juga deteksi event-loop-freeze pas debugging
setInterval(() => wlog('[deploy] ♥', new Date().toLocaleTimeString('id-ID')), 10 * 60e3);

wlog('[deploy] watcher aktif — poll tiap', POLL / 1000 + 'd');
start();
check();
setInterval(check, POLL);
