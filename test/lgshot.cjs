const puppeteer = require('puppeteer');
(async () => {
  const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  // LOGIN (tanpa token)
  const p = await b.newPage();
  await p.setViewport({ width: 400, height: 860 });
  await p.setRequestInterception(true);
  p.on('request', r => r.url().includes('fonts.g') ? r.abort() : r.continue());
  await p.goto('http://localhost:3000/couple-love.png', { waitUntil: 'domcontentloaded', timeout: 8000 }).catch(() => {});
  await p.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await new Promise(r => setTimeout(r, 2800));
  await p.screenshot({ path: 'test/sw-login.png' });
  console.log('login ok');
  // SURAT write modal
  const p2 = await b.newPage();
  await p2.setViewport({ width: 400, height: 860 });
  await p2.setRequestInterception(true);
  p2.on('request', r => r.url().includes('fonts.g') ? r.abort() : r.continue());
  const Database = require('libsql');
  const tok = new Database('data/couple.db', { readonly: true }).prepare('SELECT token FROM users WHERE name=?').get('Rio').token;
  await p2.evaluateOnNewDocument(t => { localStorage.setItem('cw_token', t); localStorage.setItem('cw_gskip', '1'); }, tok);
  await p2.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 15000 });
  for (let i = 0; i < 8; i++) {
    await new Promise(r => setTimeout(r, 500));
    await p2.evaluate(() => document.querySelectorAll('button').forEach(b => { if (/nanti aja|lewati/i.test(b.textContent)) b.click(); }));
  }
  // buka letter write — cari tombol surat di kita atau trigger langsung
  await p2.evaluate(() => document.querySelector('nav button[data-t="kita"]')?.click());
  await new Promise(r => setTimeout(r, 1500));
  await p2.evaluate(() => {
    // trigger letterWrite via tombol surat kalau ada
    const btns = [...document.querySelectorAll('button')];
    const lb = btns.find(b => /surat/i.test(b.textContent) && !/rekap/i.test(b.textContent));
    if (lb) lb.click();
  });
  await new Promise(r => setTimeout(r, 900));
  await p2.screenshot({ path: 'test/sw-letter.png' });
  console.log('letter ok');
  await b.close();
})().catch(e => console.log('ERR:', e.message));
