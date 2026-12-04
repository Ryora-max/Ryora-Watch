const { chromium } = require('playwright');
const Database = require('libsql');
(async () => {
  const db = new Database('data/couple.db', {});
  db.exec('PRAGMA busy_timeout=5000');
  const tk = db.prepare("SELECT token FROM users WHERE name='Rio' AND pair_id IS NOT NULL ORDER BY created_at DESC LIMIT 1").get().token;
  db.close();
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
  await pg.addInitScript(t => { localStorage.setItem('cw_token',t); localStorage.setItem('cw_toured','1'); localStorage.setItem('cw_gskip','1'); localStorage.setItem('cw_setup_done','1'); }, tk);
  await pg.goto('http://127.0.0.1:3000', { waitUntil: 'domcontentloaded', timeout: 25000 });
  await pg.waitForFunction(() => typeof show === 'function', { timeout: 20000 });
  await pg.evaluate(() => show('chat')); await pg.waitForTimeout(2500);
  await pg.waitForSelector('#cmIn', { timeout: 10000 });
  await pg.fill('#cmIn', 'hei sayang, udah makan?');
  await pg.click('#cmSend');
  console.log('pesan biasa terkirim (tanpa /ai) — nunggu bestie nimbrung...');
  let chime = false;
  for (let i = 0; i < 25; i++) {
    await pg.waitForTimeout(1000);
    chime = await pg.evaluate(() => !!document.querySelector('.cmsg.aimsg:not(.aitpx)'));
    if (chime) break;
  }
  const txt = await pg.evaluate(() => document.querySelector('.cmsg.aimsg:not(.aitpx) .cbub')?.textContent?.slice(0, 100) || '-');
  console.log('bestie nimbrung TANPA dipanggil:', chime ? 'YA ✓✓' : 'tidak ✗');
  console.log('komentarnya:', txt);
  await pg.screenshot({ path: 'test/shot-chime.png' });
  await b.close();
})();
