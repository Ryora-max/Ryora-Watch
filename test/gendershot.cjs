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
  await p.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 12000 });
  // skip semua modal yang muncul berurutan, polling tiap 600ms selama 6 detik
  for (let i = 0; i < 10; i++) {
    await new Promise(r => setTimeout(r, 600));
    await p.evaluate(() => document.querySelectorAll('button').forEach(b => { if (/nanti aja|lewati/i.test(b.textContent)) b.click(); }));
  }
  await new Promise(r => setTimeout(r, 800));
  await p.screenshot({ path: 'test/home-gender.png' });
  await p.evaluate(() => document.querySelector('nav button[data-t="kita"]')?.click());
  await new Promise(r => setTimeout(r, 1800));
  await p.screenshot({ path: 'test/kita-hero.png' });
  // chat dengan tombol stiker
  await p.evaluate(() => document.querySelector('nav button[data-t="chat"]')?.click());
  await new Promise(r => setTimeout(r, 1500));
  await p.evaluate(() => document.querySelector('#cmStk')?.click());
  await new Promise(r => setTimeout(r, 700));
  await p.screenshot({ path: 'test/chat-stk.png' });
  console.log('done');
  await b.close();
})().catch(e => console.log('ERR:', e.message));
