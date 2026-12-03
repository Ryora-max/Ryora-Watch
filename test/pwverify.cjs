// Verifikasi visual reusable — playwright (stabil, gantiin puppeteer flaky)
const { chromium } = require('playwright');
const Database = require('libsql');

(async () => {
  const db = new Database('data/couple.db', {});
  const u = db.prepare("SELECT token FROM users WHERE name='Rio'").get();
  db.close();
  const tk = u.token;
  const browser = await chromium.launch();
  const pg = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  pg.on('pageerror', e => errs.push('PAGE: ' + e.message));
  pg.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text().slice(0, 120)); });
  await pg.addInitScript(t => localStorage.setItem('cw_token', t), tk);
  await pg.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 20000 });
  await pg.waitForTimeout(3500);
  // dismiss onboarding/modal yang nutupin: klik Nanti aja / skip / close berulang
  for (let i = 0; i < 4; i++) {
    await pg.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(x => /nanti aja|skip|lewati|tutup/i.test(x.textContent));
      if (b) b.click();
    });
    await pg.waitForTimeout(700);
  }

  const target = process.argv[2] || 'home';

  if (target === 'letter') {
    await pg.evaluate(() => show('miss'));
    await pg.waitForTimeout(1200);
    const btn = await pg.evaluate(() => { const b = document.querySelector('#lwrite'); if (b) { b.click(); return 'clicked'; } return null; });
    console.log('letter trigger:', btn);
    await pg.waitForTimeout(1200);
  } else if (target === 'secret') {
    await pg.evaluate(() => show('kita'));
    await pg.waitForTimeout(1500);
    await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /nanti aja/i.test(x.textContent)); if (b) b.click(); });
    await pg.waitForTimeout(600);
    await pg.evaluate(() => { const el = document.querySelector('.secsetup,[class*=sec]'); el?.scrollIntoView({block:'center'}); document.querySelector('#view')?.scrollTo(0,99999); window.scrollTo(0,99999); });
    await pg.waitForTimeout(800);
  } else if (target === 'sticker') {
    await pg.evaluate(() => show('chat'));
    await pg.waitForTimeout(1000);
    await pg.evaluate(() => document.querySelector('#stkBtn,[id*=stk]')?.click());
    await pg.waitForTimeout(800);
  }

  await pg.screenshot({ path: `test/pw-${target}.png`, fullPage: target==='secret' });
  console.log('shot saved, errors:', errs.length ? errs.slice(0, 3).join(' | ') : 'NONE');
  await browser.close();
})();
