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
  for (let i = 0; i < 8; i++) {
    await new Promise(r => setTimeout(r, 500));
    await p.evaluate(() => document.querySelectorAll('button').forEach(b => { if (/nanti aja|lewati/i.test(b.textContent)) b.click(); }));
  }
  // games — scroll ke playgrid
  await p.evaluate(() => document.querySelector('nav button[data-t="miss"]')?.click());
  await new Promise(r => setTimeout(r, 1600));
  await p.evaluate(() => document.querySelector('.playgrid')?.scrollIntoView({ block: 'center' }));
  await new Promise(r => setTimeout(r, 500));
  await p.screenshot({ path: 'test/v-games.png' });
  // uang
  await p.evaluate(() => document.querySelector('nav button[data-t="uang"]')?.click());
  await new Promise(r => setTimeout(r, 1700));
  await p.screenshot({ path: 'test/v-uang.png' });
  // ai
  await p.evaluate(() => document.querySelector('nav button[data-t="ai"]')?.click());
  await new Promise(r => setTimeout(r, 1600));
  await p.screenshot({ path: 'test/v-ai.png' });
  // login — buka tanpa token
  const p2 = await b.newPage();
  await p2.setViewport({ width: 400, height: 860 });
  await p2.setRequestInterception(true);
  p2.on('request', r => r.url().includes('fonts.g') ? r.abort() : r.continue());
  await p2.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 12000 });
  await new Promise(r => setTimeout(r, 2500));
  await p2.screenshot({ path: 'test/v-login.png' });
  console.log('done');
  await b.close();
})().catch(e => console.log('ERR:', e.message));
