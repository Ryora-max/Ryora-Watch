const { chromium } = require('playwright');
const Database = require('libsql');
(async () => {
  const db = new Database('data/couple.db', {});
  const tk = db.prepare("SELECT token FROM users WHERE name='Rio' AND pair_id LIKE '88fb6de7%'").get().token;
  const before = db.prepare('SELECT COUNT(*) c FROM push_subs').get().c;
  db.close();
  console.log('subs sebelum:', before);
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, permissions: ['notifications'] });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 130)));
  await pg.addInitScript(t => { localStorage.setItem('cw_token', t); localStorage.setItem('cw_toured', '1'); localStorage.setItem('cw_gskip', '1'); localStorage.setItem('cw_setup_done', '1'); }, tk);
  for (let a = 0; a < 4; a++) { try { await pg.goto('http://127.0.0.1:3000', { waitUntil: 'domcontentloaded', timeout: 10000 }); break; } catch (e) { if (a === 3) throw e; await pg.waitForTimeout(1500); } }
  await pg.waitForFunction(() => typeof show === 'function', { timeout: 15000 });
  await pg.waitForTimeout(3500);
  const card = await pg.evaluate(() => !!document.querySelector('.pushask'));
  console.log('kartu pushask muncul:', card ? 'YA ✓' : 'tidak ✗ (permission mungkin sudah granted di context ini)');
  // izin sudah granted via context — subscribe boot path harusnya jalan otomatis
  await pg.waitForTimeout(3000);
  const db2 = new Database('data/couple.db', {});
  const after = db2.prepare('SELECT COUNT(*) c FROM push_subs').get().c;
  console.log('subs sesudah:', after, after > before ? '✓✓ SUBSCRIBE JALAN — endpoint menerima!' : '(belum — headless mungkin nggak support push beneran)');
  db2.close();
  await pg.screenshot({ path: 'test/shot-pushask.png' });
  await b.close();
})();
