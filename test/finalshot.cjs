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
  // preload couple-love biar pasti ke-decode
  await p.goto('http://localhost:3000/couple-love.png', { waitUntil: 'domcontentloaded', timeout: 10000 }).catch(() => {});
  await p.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 15000 });
  for (let i = 0; i < 8; i++) {
    await new Promise(r => setTimeout(r, 500));
    await p.evaluate(() => document.querySelectorAll('button').forEach(b => { if (/nanti aja|lewati/i.test(b.textContent)) b.click(); }));
  }
  await p.evaluate(() => document.querySelector('nav button[data-t="kita"]')?.click());
  await new Promise(r => setTimeout(r, 3500));
  const heroInfo = await p.evaluate(() => {
    const img = document.querySelector('.kitahero img');
    return img ? { cls: img.className, nat: img.naturalWidth, vis: img.getBoundingClientRect().width } : 'no-img';
  });
  console.log('hero:', JSON.stringify(heroInfo));
  await p.screenshot({ path: 'test/final-kita2.png' });
  console.log('shot ok');
  await b.close();
})().catch(e => console.log('ERR:', e.message));
