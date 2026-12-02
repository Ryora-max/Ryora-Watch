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
  await p.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 15000 });
  for (let i = 0; i < 8; i++) {
    await new Promise(r => setTimeout(r, 500));
    await p.evaluate(() => document.querySelectorAll('button').forEach(b => { if (/nanti aja|lewati/i.test(b.textContent)) b.click(); }));
  }
  // uang
  await p.evaluate(() => document.querySelector('nav button[data-t="uang"]')?.click());
  await new Promise(r => setTimeout(r, 2000));
  await p.screenshot({ path: 'test/sw-uang.png' });
  console.log('uang ok');
  // chat + sticker panel
  await p.evaluate(() => document.querySelector('nav button[data-t="chat"]')?.click());
  await new Promise(r => setTimeout(r, 1500));
  await p.evaluate(() => document.querySelector('#cmStk')?.click());
  await new Promise(r => setTimeout(r, 800));
  await p.screenshot({ path: 'test/sw-sticker.png' });
  console.log('stk ok');
  await b.close();
})().catch(e => console.log('ERR:', e.message));
