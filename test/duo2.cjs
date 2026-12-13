// Verifikasi sync memory dalam jendela terbuka (< 950ms setelah flip kedua)
const { chromium } = require('playwright');
const Database = require('libsql');
const PID = '577ffae0983e3370';
const db = new Database('data/couple.db');
const tok = {};
for (const nm of ['Sky', 'Sora']) tok[nm] = db.prepare("SELECT token FROM users WHERE name=? AND pair_id=?").get(nm, PID).token;
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();
  const mk = async (name) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true });
    const pg = await ctx.newPage();
    await pg.addInitScript(t => { localStorage.setItem('cw_token', t); localStorage.setItem('cw_setup_done', '1'); }, tok[name]);
    await pg.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await sleep(3000);
    await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Lewati')); if (b) b.click(); goTab('miss'); });
    await sleep(900);
    return pg;
  };
  const A = await mk('Sky'), B = await mk('Sora');
  // mulai game baru (main lagi kalau masih ada state)
  const stA = await A.evaluate(() => document.querySelector('#memBtn')?.style.display);
  await A.evaluate(() => document.querySelector('#memBtn')?.click());
  await sleep(1300);
  // pastikan giliran Sky — kalau tidak, klik tetap valid hanya saat gilirannya
  const turn = await A.evaluate(() => document.querySelector('#memState')?.textContent);
  console.log('state awal:', JSON.stringify(turn));
  // flip dua kartu, ukur CEPAT di kedua browser
  await A.evaluate(() => document.querySelectorAll('#memBoard .memcell')[2]?.click());
  await sleep(250);
  await A.evaluate(() => document.querySelectorAll('#memBoard .memcell')[9]?.click());
  await sleep(450); // masih dalam jendela 950ms
  const [oA, oB] = await Promise.all([A, B].map(pg => pg.evaluate(() => ({
    open: [...document.querySelectorAll('#memBoard .memcell.on')].length,
    faces: [...document.querySelectorAll('#memBoard .mempix')].length,
  }))));
  console.log('dalam jendela — Sky:', JSON.stringify(oA), 'Sora:', JSON.stringify(oB));
  await A.screenshot({ path: 'test/survey14/duo-mem-window.png' });
  // tunggu resolve — cek state lanjutan
  await sleep(1400);
  const after = await B.evaluate(() => ({
    st: document.querySelector('#memState')?.textContent,
    matched: [...document.querySelectorAll('#memBoard .memcell.done')].length,
  }));
  console.log('setelah resolve — Sora:', JSON.stringify(after));
  await browser.close();
  console.log('selesai');
  process.exit(0);
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
