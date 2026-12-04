const { chromium } = require('playwright');
const Database = require('libsql');
(async () => {
  const db = new Database('data/couple.db', {});
  const tk = db.prepare("SELECT token FROM users WHERE name='Rio' AND pair_id IS NOT NULL ORDER BY created_at DESC LIMIT 1").get().token;
  db.close();
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
  await pg.addInitScript(t => { localStorage.setItem('cw_token',t); localStorage.setItem('cw_toured','1'); localStorage.setItem('cw_gskip','1'); localStorage.setItem('cw_setup_done','1'); }, tk);
  await pg.goto('http://127.0.0.1:3000', { waitUntil: 'domcontentloaded', timeout: 25000 });
  await pg.waitForFunction(() => typeof show === 'function', { timeout: 20000 });
  await pg.evaluate(() => show('chat'));
  await pg.waitForTimeout(2500);
  await pg.fill('#cmIn', 'pagi sayanggg');
  await pg.click('#cmSend');
  console.log('pesan terkirim di hari ke-30 — nunggu milestone chime...');
  let chime = false;
  for (let i = 0; i < 25; i++) {
    await pg.waitForTimeout(1000);
    chime = await pg.evaluate(() => !!document.querySelector('.cmsg.aimsg:not(.aitpx)'));
    if (chime) break;
  }
  const txt = await pg.evaluate(() => document.querySelector('.cmsg.aimsg:not(.aitpx) .cbub')?.textContent?.slice(0, 140) || '-');
  console.log('milestone chime:', chime ? 'YA ✓✓' : 'tidak ✗');
  console.log('isinya:', txt);
  await pg.screenshot({ path: 'test/shot-mile.png' });
  await b.close();
})();
