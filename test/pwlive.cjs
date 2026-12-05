// Verifikasi visual AI Live overlay — state machine listening/thinking/speaking
const { chromium } = require('playwright');
const Database = require('libsql');
(async () => {
  const db = new Database('data/couple.db', {});
  const tk = db.prepare("SELECT token FROM users WHERE name='Rio' AND pair_id LIKE '88fb6de7%'").get().token;
  db.close();
  const b = await chromium.launch();
  const pg = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await pg.addInitScript(t => {
    localStorage.setItem('cw_token', t); localStorage.setItem('cw_toured', '1'); localStorage.setItem('cw_gskip', '1'); localStorage.setItem('cw_setup_done', '1');
    // mock SpeechRecognition — headless chromium tak punya implementasi asli
    window.SpeechRecognition = class {
      constructor() { this.continuous = false; this.interimResults = false; }
      start() { this._on = true; }
      stop() { this._on = false; this.onend?.(); }
      abort() {}
    };
  }, tk);
  for (let a = 0; a < 4; a++) { try { await pg.goto('http://127.0.0.1:3000', { waitUntil: 'domcontentloaded', timeout: 10000 }); break; } catch (e) { if (a === 3) throw e; await pg.waitForTimeout(1500); } }
  await pg.waitForFunction(() => typeof show === 'function', { timeout: 15000 });
  await pg.evaluate(() => show('ai'));
  await pg.waitForTimeout(1200);
  // masuk live mode
  await pg.evaluate(() => enterLive());
  await pg.waitForTimeout(600);
  const st1 = await pg.evaluate(() => ({ overlay: !!document.querySelector('#aiLive'), state: document.querySelector('#alstate')?.textContent || '-', orbClass: document.querySelector('#alorb')?.className || '-' }));
  console.log('overlay muncul:', st1.overlay ? 'YA ✓' : 'TIDAK ✗', '| state:', st1.state, '| orb:', st1.orbClass);
  await pg.screenshot({ path: 'test/shot-live-listen.png' });
  // simulasi user ngomong → thinking
  await pg.evaluate(() => { liveInterim('lagi ngapain nih'); });
  await pg.waitForTimeout(300);
  await pg.evaluate(() => { document.querySelector('#altrans').textContent = '"lagi ngapain nih bestie?"'; setLiveState('thinking', 'Bestie mikir…'); });
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: 'test/shot-live-think.png' });
  // simulasi speaking + reply stream
  await pg.evaluate(() => {
    setLiveState('speaking', 'Bestie ngomong…');
    const rp = document.querySelector('#alreply'); if (rp) rp.textContent = 'Woy! Lagi rebahan sambil mikirin kamu nih, kamu sendiri ngapain? Jangan bilang kerja terus 😏';
  });
  await pg.waitForTimeout(500);
  await pg.screenshot({ path: 'test/shot-live-speak.png' });
  // interupsi via tap orb → balik listening
  await pg.evaluate(() => document.querySelector('#alorb').click());
  await pg.waitForTimeout(300);
  const st2 = await pg.evaluate(() => document.querySelector('#alorb')?.className || '-');
  console.log('interupsi orb → state:', st2.includes('listening') ? 'listening ✓' : st2 + ' ✗');
  // exit
  await pg.evaluate(() => document.querySelector('#alx').click());
  await pg.waitForTimeout(300);
  const gone = await pg.evaluate(() => !document.querySelector('#aiLive'));
  console.log('exit bersih:', gone ? 'YA ✓' : 'TIDAK ✗');
  await b.close();
})().catch(e => { console.log('ERR:', e.message.slice(0, 140)); process.exit(1); });
