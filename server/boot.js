// Entry point — disiplin proses tunggal + safety net
import net from 'node:net';
import http from 'node:http';
import { execSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PORT = +(process.env.PORT || 3000);

// safety net — uptime lebih penting dari crash-correctness buat app 2-user
process.on('uncaughtException', (e) => {
  if (String(e.message).includes('EADDRINUSE')) { console.log('[fatal] port bentrok — exit'); process.exit(1); }
  console.log('[selamat] uncaught:', String(e.message || e).slice(0, 160));
});
process.on('unhandledRejection', (e) => {
  console.log('[selamat] rejection:', String(e && e.message || e).slice(0, 160));
});

// siapa pid yang listen di :3000? (win32)
const listenerPid = () => {
  if (process.platform !== 'win32') return null;
  try {
    const out = execSync('netstat -ano -p tcp', { timeout: 8000 }).toString();
    for (const line of out.split('\n')) {
      if (line.includes(':' + PORT + ' ') && line.includes('LISTENING')) {
        const pid = line.trim().split(/\s+/).pop();
        if (pid && +pid !== process.pid) return pid;
      }
    }
  } catch {}
  return null;
};

// listener-nya beneran hidup (jawab HTTP) atau zombie gantung?
// RESPONS APAPUN = proses sehat — jangan dibunuh!
const isHealthy = () => new Promise(res => {
  const req = http.get({ host: '127.0.0.1', port: PORT, path: '/', timeout: 2500 }, r => {
    r.resume();
    res(true);
  });
  req.on('error', () => res(false));
  req.on('timeout', () => { req.destroy(); res(false); });
});

const boot = async () => {
  const pid = listenerPid();
  if (pid) {
    if (await isHealthy()) {
      // instance sehat sudah melayani — MINGGIR, jangan bunuh dia!
      // (dulu: taskkill buta → dua instance saling bunuh tanpa henti = crash-loop)
      console.log('[boot] :' + PORT + ' sudah dilayani instance sehat (pid ' + pid + ') — exit sopan');
      process.exit(0);
    }
    // tak respons HTTP = zombie beneran — baru boleh dibersihkan
    try { execSync('taskkill /F /PID ' + pid, { stdio: 'ignore', timeout: 8000 }); console.log('[boot] zombie ' + pid + ' dibersihkan'); } catch {}
    await new Promise(r => setTimeout(r, 800));
  }
  const probe = net.createServer();
  probe.once('error', () => {
    console.log('[boot] port ' + PORT + ' udah dipake — exit SEBELUM buka DB');
    process.exit(1);
  });
  probe.once('listening', () => {
    probe.close(async () => {
      // restore-on-boot (Render/disk ephemeral): kalau users kosong & mirror Turso ada,
      // tarik seluruh data dulu SEBELUM server melayani. Child sync-process supaya
      // freeze roundtrip remote tidak menyentuh loop utama. Di laptop produksi:
      // users terisi → cek ini cuma baca 1 baris lokal, <50ms, lalu lanjut normal.
      try {
        if (process.env.TURSO_URL) {
          const { mkdirSync } = await import('node:fs');
          mkdirSync('data', { recursive: true });
          const { default: Database } = await import('libsql');
          const chk = new Database('data/couple.db', {});
          let n = 0;
          try { n = chk.prepare('SELECT COUNT(*) c FROM users').get().c; } catch {}
          try { chk.close(); } catch {}
          if (n <= 2) {
            console.log('[boot] DB lokal kosong — restore dari mirror Turso dulu...');
            const r = spawnSync(process.execPath, [fileURLToPath(new URL('./restore.cjs', import.meta.url))], {
              env: { ...process.env }, stdio: 'inherit', timeout: 240000,
            });
            console.log('[boot] restore selesai (status ' + r.status + ') — lanjut boot');
          }
        }
      } catch (e) { console.log('[boot] restore-check gagal (lanjut boot normal):', String(e.message || e).slice(0, 120)); }
      import('./index.js');
    });
  });
  probe.listen(PORT);
};
boot();
