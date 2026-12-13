const { chromium } = require('playwright');
const Database = require('libsql');
const db = new Database('data/couple.db');
const tok = db.prepare("SELECT token FROM users WHERE name='Sky' AND pair_id='577ffae0983e3370'").get().token;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e).slice(0, 100)));
  await pg.addInitScript(t => { localStorage.setItem('cw_token', t); localStorage.setItem('cw_setup_done', '1'); }, tok);
  await pg.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await sleep(3500);
  await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Lewati')); if (b) b.click(); });
  // tunggu renderHome selesai — refreshPet didefinisikan di dalamnya
  await pg.waitForFunction(() => typeof window.refreshPet === 'function', null, { timeout: 12000 }).catch(() => console.log('WARN: refreshPet tak pernah ada'));
  // night: zzz + sleep
  await pg.evaluate(() => { document.documentElement.dataset.theme = 'night'; window._petCache = null; refreshPet(); });
  await sleep(900);
  await pg.evaluate(() => document.querySelector('.garden')?.scrollIntoView({ block: 'center' }));
  await sleep(2600); // tunggu zzz muncul di siklus animasi
  await pg.screenshot({ path: 'test/survey14/pet-night-zzz.png' });
  const night = await pg.evaluate(() => ({
    zzz: document.querySelectorAll('.petzzz').length,
    sleep: !!document.querySelector('.petimg.petsleep'),
  }));
  console.log('night:', JSON.stringify(night));
  // day: tap hop + modal tetap kebuka
  await pg.evaluate(() => { document.documentElement.dataset.theme = ''; window._petCache = null; refreshPet(); });
  await sleep(600);
  await pg.evaluate(() => document.querySelector('#petSpot')?.click());
  await sleep(120);
  const hop = await pg.evaluate(() => !!document.querySelector('.petimg.petjoy'));
  await sleep(700);
  const modal = await pg.evaluate(() => !!document.querySelector('.petmodal'));
  console.log('hop:', hop, '| modal setelah hop:', modal);
  console.log('errors:', errs.length, errs.slice(0, 2));
  await browser.close();
  process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
