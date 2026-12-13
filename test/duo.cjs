// Test multiplayer dua-browser sungguhan: suit round penuh + memory sync
// Sky (A) vs Sora (B) — pair test 577ffae0983e3370
const { chromium } = require('playwright');
const Database = require('libsql');

const PID = '577ffae0983e3370';
const db = new Database('data/couple.db');
const tok = {};
for (const nm of ['Sky', 'Sora']) {
  const u = db.prepare("SELECT token FROM users WHERE name=? AND pair_id=?").get(nm, PID);
  if (!u) { console.error('no token for', nm); process.exit(1); }
  tok[nm] = u.token;
}

const shot = async (pg, nm) => pg.screenshot({ path: `test/survey14/duo-${nm}.png` });
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();
  const mk = async (name) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true });
    const pg = await ctx.newPage();
    pg.on('pageerror', e => console.log(`[${name} PAGEERROR]`, String(e).slice(0, 140)));
    await pg.addInitScript(t => {
      localStorage.setItem('cw_token', t);
      localStorage.setItem('cw_setup_done', '1');
    }, tok[name]);
    await pg.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 20000 });
    await sleep(3500);
    // skip tour kalau muncul
    await pg.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Lewati'));
      if (b) b.click();
    });
    return pg;
  };

  console.log('loading two browsers...');
  const A = await mk('Sky');
  const B = await mk('Sora');
  const stateA = await A.evaluate(() => document.querySelector('.home') ? 'home' : 'other');
  const stateB = await B.evaluate(() => document.querySelector('.home') ? 'home' : 'other');
  console.log('A:', stateA, '| B:', stateB);

  // dua-duanya ke tab miss
  for (const pg of [A, B]) {
    await pg.evaluate(() => goTab('miss'));
    await sleep(900);
  }

  // --- SUIT: Sky pilih rock, Sora harus lihat invite state, lalu pilih paper ---
  console.log('\n== SUIT ==');
  await A.evaluate(() => { document.querySelector('.suit[data-h="✊"]')?.click(); });
  await sleep(1200);
  const bInv = await B.evaluate(() => document.querySelector('#suitState')?.textContent || 'none');
  console.log('Sora lihat setelah Sky milih:', JSON.stringify(bInv));
  await B.evaluate(() => { document.querySelector('.suit[data-h="✋"]')?.click(); });
  await sleep(2500); // janken shake 3x + reveal
  const ovA = await A.evaluate(() => {
    const ov = document.querySelector('.nobarOv');
    if (!ov) return null;
    const imgs = [...ov.querySelectorAll('.jhand img')].map(i => i.src.split('/').pop());
    const txt = ov.querySelector('#jtxt')?.textContent || '';
    return { imgs, txt: txt.slice(0, 60) };
  });
  const ovB = await B.evaluate(() => {
    const ov = document.querySelector('.nobarOv');
    if (!ov) return null;
    const imgs = [...ov.querySelectorAll('.jhand img')].map(i => i.src.split('/').pop());
    return { imgs };
  });
  console.log('overlay Sky:', JSON.stringify(ovA));
  console.log('overlay Sora:', JSON.stringify(ovB));
  await shot(A, 'suit-sky');
  await shot(B, 'suit-sora');

  // tutup overlay
  for (const pg of [A, B]) await pg.evaluate(() => document.querySelector('.nobarOv')?.remove());

  // --- MEMORY: Sky mulai, dua-duanya harus lihat board ---
  console.log('\n== MEMORY ==');
  await A.evaluate(() => { document.querySelector('#memBtn')?.click(); });
  await sleep(1500);
  const memA = await A.evaluate(() => ({
    cells: document.querySelectorAll('#memBoard .memcell').length,
    disp: document.querySelector('#memBoard')?.style.display,
  }));
  const memB = await B.evaluate(() => ({
    cells: document.querySelectorAll('#memBoard .memcell').length,
    disp: document.querySelector('#memBoard')?.style.display,
    st: document.querySelector('#memState')?.textContent,
  }));
  console.log('board Sky:', JSON.stringify(memA), '| board Sora:', JSON.stringify(memB));

  if (memA.cells === 16) {
    // Sky buka 2 kartu pertama — cek sinkronisasi ke Sora
    await A.evaluate(() => {
      const cells = document.querySelectorAll('#memBoard .memcell');
      cells[0]?.click();
    });
    await sleep(900);
    await A.evaluate(() => {
      const cells = document.querySelectorAll('#memBoard .memcell');
      cells[5]?.click();
    });
    await sleep(1500);
    const syncB = await B.evaluate(() => {
      const open = [...document.querySelectorAll('#memBoard .memcell.on, #memBoard .memcell.done')].length;
      const faces = [...document.querySelectorAll('#memBoard .mempix')].length;
      return { open, faces };
    });
    console.log('Sora lihat kartu terbuka:', JSON.stringify(syncB));
    await shot(A, 'mem-sky');
    await shot(B, 'mem-sora');
  }

  await browser.close();
  console.log('\nduo test selesai');
  process.exit(0);
})().catch(e => { console.error('DUO FAIL:', e.message); process.exit(1); });
