// AUTO-DEPLOY watcher — poll GitHub, pull, restart server.
// Jalanin: node deploy/watch.cjs   (start-ryora.bat udah pakai ini)
const { execSync, spawn } = require('node:child_process');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const POLL = 60e3; // cek tiap 60 detik

const sh = (cmd, opts = {}) => execSync(cmd, { cwd: ROOT, stdio: 'pipe', ...opts }).toString().trim();
let server = null, stopping = false;

const start = () => {
  server = spawn('node', ['--env-file-if-exists=.env', 'server/index.js'], { cwd: ROOT, stdio: 'inherit' });
  server.on('exit', () => { if (!stopping) { console.log('[deploy] server mati — restart 3d'); setTimeout(start, 3000); } });
  console.log('[deploy] server jalan (pid', server.pid + ')');
};
const restart = () => {
  stopping = true;
  try { server?.kill(); } catch {}
  setTimeout(() => { stopping = false; start(); }, 800);
};

const check = () => {
  try {
    sh('git fetch origin main');
    const local = sh('git rev-parse HEAD');
    const remote = sh('git rev-parse origin/main');
    if (local === remote) return;
    const ahead = sh(`git rev-list --count ${local}..${remote}`);
    console.log(`[deploy] ${ahead} commit baru → pull ${remote.slice(0, 7)}`);
    sh('git pull --ff-only origin main');
    // deps berubah? install dulu sebelum restart
    const changed = sh(`git diff --name-only ${local} ${remote}`);
    if (/package(-lock)?\.json/.test(changed)) { console.log('[deploy] npm install…'); execSync('npm install', { cwd: ROOT, stdio: 'inherit' }); }
    restart();
    console.log('[deploy] live di', remote.slice(0, 7), '✓');
  } catch (e) {
    const msg = String(e.stderr || e.message || '').slice(0, 160);
    if (!/Could not resolve|network|timed out/i.test(msg)) console.log('[deploy] skip:', msg.split('\n')[0]);
  }
};

console.log('[deploy] watcher aktif — poll tiap', POLL / 1000 + 'd');
start();
check();
setInterval(check, POLL);
