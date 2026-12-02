const puppeteer = require('puppeteer');
(async () => {
  const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-extensions'], timeout: 20000 });
  const p = await b.newPage();
  await p.setViewport({ width: 400, height: 860 });
  await p.setRequestInterception(true);
  p.on('request', r => r.url().includes('fonts.g') ? r.abort() : r.continue());
  const Database = require('libsql');
  const db = new Database('data/couple.db', { readonly: true });
  const tok = db.prepare('SELECT token FROM users WHERE name=?').get('Rio').token;
  await p.evaluateOnNewDocument(t => { localStorage.setItem('cw_token', t); }, tok);
  await p.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await new Promise(r => setTimeout(r, 2500));
  // skip onboarding/tour
  await p.evaluate(() => {
    document.querySelectorAll('button').forEach(b => { if (/nanti aja|lewati/i.test(b.textContent)) b.click(); });
  });
  await new Promise(r => setTimeout(r, 800));
  // ke tab main/miss
  await p.evaluate(() => {
    document.querySelectorAll('[data-tab]').forEach(b => { if (['main','miss'].includes(b.dataset.tab)) b.click(); });
  });
  await new Promise(r => setTimeout(r, 2000));
  await p.evaluate(() => document.querySelector('.msect:nth-of-type(3)')?.scrollIntoView());
  await new Promise(r => setTimeout(r, 600));
  await p.screenshot({ path: 'test/main-games.png' });
  console.log('shot ok');
  await b.close();
})().catch(e => console.log('err:', e.message));
