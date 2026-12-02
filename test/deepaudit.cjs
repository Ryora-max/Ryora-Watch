const puppeteer = require('puppeteer');
(async () => {
  const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  const p = await b.newPage();
  await p.setViewport({ width: 400, height: 860 });
  await p.setRequestInterception(true);
  p.on('request', r => r.url().includes('fonts.g') ? r.abort() : r.continue());
  const Database = require('libsql');
  const tok = new Database('data/couple.db', { readonly: true }).prepare('SELECT token FROM users WHERE name=?').get('Rio').token;
  await p.evaluateOnNewDocument(t => { localStorage.setItem('cw_token', t); }, tok);
  const errs = [];
  p.on('pageerror', e => errs.push('PAGE: ' + e.message.slice(0, 120)));
  await p.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 12000 });
  await new Promise(r => setTimeout(r, 3000));
  await p.evaluate(() => document.querySelectorAll('button').forEach(b => { if (/nanti aja|lewati/i.test(b.textContent)) b.click(); }));
  await new Promise(r => setTimeout(r, 700));
  const out = {};
  for (const tab of ['home', 'miss', 'chat', 'uang', 'sched', 'kita', 'map', 'ai']) {
    const r = await p.evaluate(async t => {
      const btn = document.querySelector(`nav button[data-t="${t}"]`);
      if (!btn) return { err: 'no nav btn' };
      btn.click();
      await new Promise(r2 => setTimeout(r2, 1500));
      const v = document.querySelector('#view');
      return { len: v.innerHTML.length, head: v.innerHTML.slice(0, 90).replace(/\n/g, ' '), cur: window.currentTab };
    }, tab);
    out[tab] = r;
  }
  console.log(JSON.stringify(out, null, 1).slice(0, 2400));
  console.log('errors:', errs.length ? errs.join(' | ') : 'NONE');
  await b.close();
})().catch(e => console.log('ERR:', e.message));
