// Simulasi race reconnect: socket baru connect DULUAN, zombie lama disconnect belakangan.
// Sebelum fix: status partner jadi offline permanen (bug). Sesudah: tetap online.
const Database = require('libsql');
const { io } = require('socket.io-client');
const BASE = 'http://127.0.0.1:3000';
(async () => {
  const db = new Database('data/couple.db', {});
  const tkAra = db.prepare("SELECT token FROM users WHERE name='Ara' AND pair_id IS NOT NULL ORDER BY created_at DESC LIMIT 1").get()?.token;
  const tkRio = db.prepare("SELECT token FROM users WHERE name='Rio' AND pair_id IS NOT NULL ORDER BY created_at DESC LIMIT 1").get()?.token;
  const pairAra = db.prepare('SELECT pair_id FROM users WHERE token=?').get(tkAra)?.pair_id;
  const pairRio = db.prepare('SELECT pair_id FROM users WHERE token=?').get(tkRio)?.pair_id;
  db.close();
  if (!tkAra || !tkRio || pairAra !== pairRio) { console.log('SKIP: Rio/Ara generasi sekarang beda pair'); process.exit(0); }
  console.log('pair sama:', pairAra.slice(0, 8), '— test race presence...');
  const waitConnect = s => new Promise(r => s.on('connect', r));
  // koneksi awal (HP Rio)
  const s1 = io(BASE, { auth: { token: tkRio }, transports: ['websocket'] });
  await waitConnect(s1);
  // RACE: reconnect cepat — socket BARU connect duluan sebelum zombie lama mati
  const s2 = io(BASE, { auth: { token: tkRio }, transports: ['websocket'] });
  await waitConnect(s2);
  await new Promise(r => setTimeout(r, 300));
  // zombie lama baru mati sekarang — ini urutan kejadian aslinya di HP
  s1.disconnect();
  await new Promise(r => setTimeout(r, 900));
  // mata Ara: Rio masih online?
  const me = await fetch(BASE + '/api/me', { headers: { 'x-token': tkAra } }).then(r => r.json());
  console.log('Rio online setelah zombie mati:', me.online, me.online === true ? '✓ FIX BEKERJA' : '✗ MASIH BUG');
  // kontrol: semua socket mati → harus offline
  s2.disconnect();
  await new Promise(r => setTimeout(r, 900));
  const me2 = await fetch(BASE + '/api/me', { headers: { 'x-token': tkAra } }).then(r => r.json());
  console.log('Rio offline setelah semua mati:', !me2.online, me2.online === false ? '✓ benar' : '✗ hantu');
  process.exit(0);
})();
