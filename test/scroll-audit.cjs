// scroll audit — scroll inner tab containers
const puppeteer = require('puppeteer');
const B = 'http://localhost:3000';
const J = r => r.json();
const post = (p, b, t) => fetch(B + p, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-token': t }, body: JSON.stringify(b || {}) }).then(J);
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const ua = await post('/api/register', { name: 'Rio' });
  const ub = await post('/api/register', { name: 'Ara' });
  const pc = await post('/api/pair/create', {}, ua.token);
  await post('/api/pair/join', { code: pc.code }, ub.token);
  const b = await puppeteer.launch({ headless: 'new', timeout: 180000, protocolTimeout: 240000 });
  const p = await b.newPage(); p.setDefaultNavigationTimeout(150000);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.evaluateOnNewDocument(t => { localStorage.cw_setup_done = '1'; localStorage.cw_token = t; localStorage.cw_toured = '1'; }, ua.token);
  await p.setViewport({ width: 390, height: 844 });
  await p.goto(B, { waitUntil: 'load' });
  await p.waitForFunction('typeof goTab==="function"&&document.querySelector(".hcard")', { timeout: 90000 });
  await sleep(5000);
  const kill = () => p.evaluate(() => document.querySelectorAll('.aitip,.toast').forEach(e => e.remove()));
  const TABS = { home: '.home', chat: '#msgs', map: null, sched: '.list', uang: '.list', miss: '.misspage', ai: '#aimsgs', kita: '.list' };
  for (const [t, sel] of Object.entries(TABS)) {
    await p.evaluate(tt => goTab(tt), t); await sleep(1800);
    // scroll to bottom via inner container
    const scrolled = await p.evaluate(s => {
      const el = s && document.querySelector(s);
      if (!el || el.scrollHeight <= el.clientHeight + 30) return 0;
      el.scrollTop = el.scrollHeight * 0.52; return 1;
    }, sel);
    if (scrolled) { await sleep(900); await kill(); await p.screenshot({ path: 'test/tmp/s-' + t + '-mid.png' }); }
    await p.evaluate(s => { const el = s && document.querySelector(s); if (el) el.scrollTop = el.scrollHeight }, sel);
    await sleep(900); await kill(); await p.screenshot({ path: 'test/tmp/s-' + t + '-end.png' });
    await p.evaluate(s => { const el = s && document.querySelector(s); if (el) el.scrollTop = 0 }, sel);
  }
  console.log('done errors:', errs.length ? errs.slice(0, 5) : 'none');
  await b.close(); process.exit(0);
})().catch(e => { console.error('FATAL', e.message); process.exit(1); });
