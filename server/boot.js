// Entry point — disiplin proses tunggal + safety net
import net from 'node:net';
import { execSync } from 'node:child_process';

// bersihkan zombie listener :3000 (crash lama yang event loop-nya gantung)
try {
  if (process.platform === 'win32') {
    const out = execSync('netstat -ano -p tcp').toString();
    const pids = new Set();
    for (const line of out.split('\n')) {
      if (line.includes(':3000') && line.includes('LISTENING')) {
        const pid = line.trim().split(/\s+/).pop();
        if (pid && +pid !== process.pid) pids.add(pid);
      }
    }
    for (const pid of pids) {
      try { execSync('taskkill /F /PID ' + pid, { stdio: 'ignore' }); console.log('[boot] zombie ' + pid + ' dibersihkan'); } catch {}
    }
  }
} catch {}

// safety net — uptime lebih penting dari crash-correctness buat app 2-user
process.on('uncaughtException', (e) => {
  if (String(e.message).includes('EADDRINUSE')) { console.log('[fatal] port bentrok — exit'); process.exit(1); }
  console.log('[selamat] uncaught:', String(e.message || e).slice(0, 160));
});
process.on('unhandledRejection', (e) => {
  console.log('[selamat] rejection:', String(e && e.message || e).slice(0, 160));
});

const probe = net.createServer();
probe.once('error', () => {
  console.log('[boot] port 3000 udah dipake — exit SEBELUM buka DB');
  process.exit(1);
});
probe.once('listening', () => {
  probe.close(() => import('./index.js'));
});
probe.listen(3000);
