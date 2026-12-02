const puppeteer = require('puppeteer');
(async () => {
  const b = await Promise.race([
    puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'] }),
    new Promise((_, rej) => setTimeout(() => rej(new Error('launch-timeout')), 12000))
  ]);
  const p = await b.newPage();
  await p.setViewport({ width: 400, height: 860 });
  await p.setRequestInterception(true);
  p.on('request', r => r.url().includes('fonts.g') ? r.abort() : r.continue());
  const Database = require('libsql');
  const tok = new Database('data/couple.db', { readonly: true }).prepare('SELECT token FROM users WHERE name=?').get('Rio').token;
  await p.evaluateOnNewDocument(t => { localStorage.setItem('cw_token', t); }, tok);
  const errs = [];
  p.on('pageerror', e => errs.push('PAGE: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('CON: ' + m.text().slice(0, 90)); });
  await p.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 12000 });
  await new Promise(r => setTimeout(r, 3000));
  await p.evaluate(() => document.querySelectorAll('button').forEach(b => { if (/nanti aja|lewati/i.test(b.textContent)) b.click(); }));
  await new Promise(r => setTimeout(r, 700));
  // audit tiap tab
  const out = {};
  for (const tab of ['home', 'main', 'chat', 'uang', 'sched', 'kita', 'map', 'ai']) {
    await p.evaluate(t => document.querySelectorAll('[data-t]').forEach(x => { if (x.dataset.tab === t) x.click(); }), tab);
    await new Promise(r => setTimeout(r, 1600));
    out[tab] = await p.evaluate(() => document.querySelector('#view')?.innerHTML.length || 0);
  }
  // shot kita hero + games
  await p.evaluate(() => document.querySelectorAll('[data-t]').forEach(x => { if (x.dataset.tab === 'kita') x.click(); }));
  await new Promise(r => setTimeout(r, 1800));
  await p.screenshot({ path: 'test/kita-hero.png' });
  await p.evaluate(() => document.querySelectorAll('[data-t]').forEach(x => { if (x.dataset.tab === 'main') x.click(); }));
  await new Promise(r => setTimeout(r, 1500));
  await p.evaluate(() => document.querySelectorAll('.msect')[3]?.scrollIntoView({ block: 'start' }));
  await new Promise(r => setTimeout(r, 500));
  await p.screenshot({ path: 'test/games-new.png' });
  console.log('tabs:', JSON.stringify(out));
  console.log('errors:', errs.length ? errs.slice(0, 4).join(' | ') : 'NONE');
  await b.close();
})().catch(e => { console.log('ERR:', e.message); process.exit(1); });
