// Entry point — probe port 3000 SEBELUM load app+DB.
// libsql embedded replica nggak tahan dibuka banyak proses (wal_insert_begin / SQLITE_BUSY).
// Tanpa ini, instance kedua buka replica.db → sync bentrok → hang, baru mati pas bind.
import net from 'node:net';

const probe = net.createServer();
probe.once('error', () => {
  console.log('[boot] port 3000 udah dipake — exit SEBELUM buka DB');
  process.exit(1);
});
probe.once('listening', () => {
  probe.close(() => import('./index.js'));
});
probe.listen(3000);
