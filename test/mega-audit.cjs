// MEGA AUDIT — seed data real + screenshot semua layar
const puppeteer = require('puppeteer');
const B = 'http://localhost:3000';
const J = r => r.json();
const post = (p, b, t) => fetch(B + p, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-token': t }, body: JSON.stringify(b || {}) }).then(J);
const get = (p, t) => fetch(B + p, { headers: { 'x-token': t } }).then(J);
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const ua = await post('/api/register', { name: 'Rio' });
  const ub = await post('/api/register', { name: 'Ara' });
  const pc = await post('/api/pair/create', {}, ua.token);
  await post('/api/pair/join', { code: pc.code }, ub.token);
  console.log('paired');

  // ---- SEED dari dua sisi ----
  const seed = async (t, n) => {
    await post('/api/mood', { mood: ['😊', '🥰', '😴', '🥺'][n % 4] }, t);
    await post('/api/love', { pct: n ? 88 : 72 }, t);
    await post('/api/msg', { text: n ? 'udah makan belum sayang?' : 'pagi sayangku 🥰' }, t);
    await sleep(900);
    await post('/api/msg', { text: n ? 'udah dong, kamu jangan lupa ya' : 'lagi ngapain?' }, t);
    await post('/api/note', { text: n ? 'jangan lupa minum air' : 'nanti malem call ya' }, t);
    await post('/api/habit', { name: n ? 'minum air 2L' : 'olahraga 15 mnt' }, t);
    await post('/api/expense', { kind: 'out', amount: n ? 25000 : 15000, note: n ? 'boba' : 'nasi padang' }, t);
    await post('/api/expense', { kind: 'in', amount: 100000, note: 'gajian' }, t);
    await post('/api/expense', { kind: 'in', amount: n ? 50000 : 75000, pot: 'saving' }, t);
    await post('/api/letter', { title: 'buat kamu', text: n ? 'makasih udah sabar sama aku 💗' : 'aku kangen banget hari ini sayang' }, t);
  };
  await seed(ua.token, 0); await seed(ub.token, 1);
  await post('/api/schedules', { title: 'call malam', start: Date.now() + 7200e3, repeat: 'daily' }, ua.token);
  await post('/api/schedules', { title: 'nonton bareng', start: Date.now() + 864e5 }, ub.token);
  await post('/api/goal', { name: 'nabung jepang', amount: 5000000 }, ua.token);
  await post('/api/bucket', { text: 'ke pantai bareng' }, ua.token);
  await post('/api/pin', { name: 'rumah kita nanti', lat: -6.2, lng: 106.82 }, ua.token);
  console.log('seeded');

  const b = await puppeteer.launch({ headless: 'new', timeout: 180000, protocolTimeout: 240000 });
  const p = await b.newPage(); p.setDefaultNavigationTimeout(150000);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.evaluateOnNewDocument(t => { localStorage.cw_setup_done = '1'; localStorage.cw_token = t; localStorage.cw_toured = '1'; }, ua.token);
  await p.setViewport({ width: 390, height: 844 });
  await p.goto(B, { waitUntil: 'load' });
  await p.waitForFunction('typeof goTab==="function"&&document.querySelector(".hcard")', { timeout: 90000 });
  await sleep(6000);
  const kill = () => p.evaluate(() => document.querySelectorAll('.aitip,.toast,.nbadge').forEach(e => e.remove()));

  const shot = async (name) => { await kill(); await p.screenshot({ path: 'test/tmp/m-' + name + '.png' }); };
  const tabShots = async (t) => {
    await p.evaluate(tt => goTab(tt), t); await sleep(2000); await shot(t + '-a');
    await p.evaluate(() => { const v = document.querySelector('#view'); v.scrollTop = v.scrollHeight * 0.5 }); await sleep(800); await shot(t + '-b');
    await p.evaluate(() => { const v = document.querySelector('#view'); v.scrollTop = v.scrollHeight }); await sleep(800); await shot(t + '-c');
    await p.evaluate(() => { document.querySelector('#view').scrollTop = 0 });
  };
  for (const t of ['home', 'chat', 'map', 'sched', 'uang', 'miss', 'ai', 'kita']) await tabShots(t);

  // ---- modal-modal ----
  await p.evaluate(() => goTab('kita')); await sleep(1200);
  await p.evaluate(() => document.getElementById('bell')?.click()); await sleep(1400); await shot('m-notif');
  await p.evaluate(() => document.querySelector('.nwrap')?.remove());
  await p.evaluate(() => document.getElementById('gear')?.click()); await sleep(1200); await shot('m-gear');
  await p.evaluate(() => document.querySelector('.settings')?.remove());
  await p.evaluate(() => quizMenu()); await sleep(1300); await shot('m-quiz');
  await p.evaluate(() => document.querySelector('.settings')?.remove());
  await p.evaluate(() => goTab('miss')); await sleep(800);
  await p.evaluate(() => document.getElementById('lwrite')?.click()); await sleep(900); await shot('m-letter');
  console.log('errors:', errs.length ? errs.slice(0, 6) : 'none');
  await b.close(); process.exit(0);
})().catch(e => { console.error('FATAL', e.message); process.exit(1); });
