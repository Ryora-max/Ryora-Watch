const { chromium } = require('playwright');
const Database = require('libsql');
const db = new Database('data/couple.db');
const tok = db.prepare("SELECT token FROM users WHERE name='Sky' AND pair_id='577ffae0983e3370'").get().token;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true });
  const pg = await ctx.newPage();
  await pg.addInitScript(t => { localStorage.setItem('cw_token', t); localStorage.setItem('cw_setup_done', '1'); }, tok);
  await pg.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await sleep(3500);
  await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Lewati')); if (b) b.click(); });
  // home day — pet di kebun
  await pg.evaluate(() => { document.documentElement.dataset.theme = ''; goTab('home'); });
  await sleep(1400);
  await pg.evaluate(() => document.querySelector('.garden')?.scrollIntoView({ block: 'center' }));
  await sleep(400);
  await pg.screenshot({ path: 'test/survey14/audit-home-day.png' });
  // home night
  await pg.evaluate(() => { document.documentElement.dataset.theme = 'night'; });
  await sleep(700);
  await pg.screenshot({ path: 'test/survey14/audit-home-night.png' });
  await browser.close();
  console.log('shots ok');
  process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
