// AUTO-DEPLOY watcher — poll GitHub, pull, restart server.
// RESILIENT: semua operasi git/network async + timeout — event loop tak pernah beku,
// jadi handler exit server selalu keproses instan (dulu execSync hang = watcher mati rasa).
const { execSync, spawn, exec } = require('node:child_process');
const { promisify } = require('node:util');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const POLL = 60e3; // cek tiap 60 detik
const execP = promisify(exec);

const sh = async (cmd, timeout = 20000) => (await execP(cmd, { cwd: ROOT, timeout, maxBuffer: 1024 * 1024 })).stdout.trim();
// sync cuma buat operasi lokal cepat di startup (netstat/taskkill — bukan network)
const shSync = (cmd, opts = {}) => execSync(cmd, { cwd: ROOT, stdio: 'pipe', timeout: 10000, ...opts }).toString().trim();
let server = null, stopping = false, spawnedAt = 0, fastDeaths = 0;

// watcher TIDAK BOLEH mati — kalau dia mati, nggak ada yang jagain server.
process.on('uncaughtException', e => console.log('[deploy] err-dicegah:', String(e.message || e).slice(0, 150)));
process.on('unhandledRejection', e => console.log('[deploy] rej-dicegah:', String(e?.message || e).slice(0, 150)));

// bebaskan :3000 dari proses orphan (server lama yang pegang port tapi bukan anak kita)
const freePort = () => {
  try {
    shSync('netstat -ano').split('\n').forEach(l => {
      const m = l.match(/^\s*TCP\s+\S+:3000\s+\S+\s+LISTENING\s+(\d+)/);
      if (m && m[1] !== String(server?.pid)) {
        try { execSync(`taskkill /PID ${m[1]} /F`, { stdio: 'pipe', timeout: 8000 }); console.log('[deploy] :3000 direbut dari pid', m[1]); } catch {}
      }
    });
  } catch {}
};

const start = () => {
  if (server && server.exitCode === null && !server.killed) return; // masih hidup — JANGAN dobel spawn
  freePort();
  spawnedAt = Date.now();
  const child = spawn('node', ['--env-file-if-exists=.env', 'server/boot.js'], { cwd: ROOT, stdio: 'inherit' });
  server = child;
  child.on('exit', () => {
    // PENTING: cuma proses AKTIF yang boleh memicu respawn.
    // Dulu handler proses lama (yang sudah digantikan) ikut spawn pengganti —
    // dua instance hidup bersamaan → saling bunuh di :3000 → crash-loop abadi.
    if (stopping || server !== child) return;
    fastDeaths = Date.now() - spawnedAt > 60e3 ? 1 : fastDeaths + 1;
    const wait = fastDeaths >= 4 ? 30e3 : 3e3;
    console.log(`[deploy] server mati — restart ${wait / 1000}d`);
    setTimeout(start, wait);
  });
  console.log('[deploy] server jalan (pid', child.pid + ')');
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
      console.log(`[deploy] ${ahead} commit baru → pull ${remote.slice(0, 7)}`);
      await sh('git pull --ff-only origin main', 30000);
      const changed = await sh(`git diff --name-only ${local} ${remote}`);
      if (/package(-lock)?\.json/.test(changed)) {
        console.log('[deploy] npm install…');
        try { await execP('npm install', { cwd: ROOT, timeout: 240000, maxBuffer: 1024 * 1024 }); }
        catch (e) { console.log('[deploy] npm install gagal/timeout — lanjut aja, server tetap di-restart'); }
      }
      local = remote;
    }
    if (bootHash === null) { bootHash = local; return; } // baru nyala — jangan restart
    if (local !== bootHash) {
      console.log('[deploy] versi beda → restart ke', local.slice(0, 7));
      restart();
      bootHash = local;
      console.log('[deploy] live di', local.slice(0, 7), '✓');
    }
  } catch (e) {
    const msg = String(e.stderr || e.message || '').slice(0, 160);
    if (!/Could not resolve|network|timed out|ff-only|TIMEOUT/i.test(msg)) console.log('[deploy] skip:', msg.split('\n')[0]);
  } finally { checking = false; }
};

// heartbeat — bukti watcher hidup, juga deteksi event-loop-freeze pas debugging
setInterval(() => console.log('[deploy] ♥', new Date().toLocaleTimeString('id-ID')), 10 * 60e3);

console.log('[deploy] watcher aktif — poll tiap', POLL / 1000 + 'd');
start();
check();
setInterval(check, POLL);
