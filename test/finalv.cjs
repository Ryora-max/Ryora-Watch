const puppeteer = require('puppeteer');
(async () => {
  const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  const p = await b.newPage();
  await p.setViewport({ width: 400, height: 860 });
  await p.setRequestInterception(true);
  p.on('request', r => r.url().includes('fonts.g') ? r.abort() : r.continue());
  const Database = require('libsql');
  const tok = new Database('data/couple.db', { readonly: true }).prepare('SELECT token FROM users WHERE name=?').get('Rio').token;
  await p.evaluateOnNewDocument(t => { localStorage.setItem('cw_token', t); localStorage.setItem('cw_gskip', '1'); }, tok);
  const errs = [];
  p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
  await p.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 15000 });
  for (let i = 0; i < 8; i++) {
    await new Promise(r => setTimeout(r, 500));
    await p.evaluate(() => document.querySelectorAll('button').forEach(b => { if (/nanti aja|lewati/i.test(b.textContent)) b.click(); }));
  }
  // kita — verify hero fallback couple-love (gender NULL)
  await p.evaluate(() => document.querySelector('nav button[data-t="kita"]')?.click());
  await new Promise(r => setTimeout(r, 1600));
  const hero = await p.evaluate(() => document.querySelector('.kitahero img')?.getAttribute('src'));
  const khdayVis = await p.evaluate(() => {
    const el = document.querySelector('.khday');
    if (!el) return 'no-el';
    const cs = getComputedStyle(el);
    return cs.color; // harus solid, bukan transparent
  });
  await p.screenshot({ path: 'test/final-kita.png' });
  // games shot
  await p.evaluate(() => document.querySelector('nav button[data-t="miss"]')?.click());
  await new Promise(r => setTimeout(r, 1500));
  await p.evaluate(() => document.querySelector('.playgrid')?.scrollIntoView({ block: 'center' }));
  await new Promise(r => setTimeout(r, 400));
  await p.screenshot({ path: 'test/final-games.png' });
  // login shot
  const p2 = await b.newPage();
  await p2.setViewport({ width: 400, height: 860 });
  await p2.setRequestInterception(true);
  p2.on('request', r => r.url().includes('fonts.g') ? r.abort() : r.continue());
  await p2.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 12000 });
  await new Promise(r => setTimeout(r, 2200));
  await p2.screenshot({ path: 'test/final-login.png' });
  console.log('hero img:', hero, '| khday color:', khdayVis, '| errors:', errs.length ? errs.join('|') : 'NONE');
  await b.close();
})().catch(e => console.log('ERR:', e.message));
