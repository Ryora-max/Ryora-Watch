// Audit komprehensif pasca batch 28-32: overflow + broken img + error di semua tab x 2 tema
const { chromium } = require('playwright');
const Database = require('libsql');
const db = new Database('data/couple.db');
const tok = db.prepare("SELECT token FROM users WHERE name='Sky' AND pair_id='577ffae0983e3370'").get().token;
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e).slice(0, 120)));
  await pg.addInitScript(t => { localStorage.setItem('cw_token', t); localStorage.setItem('cw_setup_done', '1'); }, tok);
  await pg.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await sleep(3500);
  await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Lewati')); if (b) b.click(); });

  const scanTab = async (tab, theme) => {
    await pg.evaluate(([t, th]) => {
      document.documentElement.dataset.theme = th;
      goTab(t);
    }, [tab, theme]);
    await sleep(1100);
    return await pg.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const bad = [];
      document.querySelectorAll('#view *').forEach(el => {
        const r = el.getBoundingClientRect();
        if (!r.width || r.width < 4) return;
        // overflow horizontal nyata: keluar viewport > 6px, dan BUKAN di dalam scroller/map
        if (r.right > vw + 6 || r.left < -6) {
          const inMap = el.closest('.leaflet-container, .wxsky, .critters');
          if (!inMap) {
            const cls = (el.className && typeof el.className === 'string') ? el.className.split(' ')[0] : el.tagName;
            bad.push(`${cls} r${Math.round(r.right - vw)}`);
          }
        }
      });
      const imgs = [...document.querySelectorAll('#view img')].filter(i => i.src && !(i.complete && i.naturalWidth > 0)).map(i => i.src.split('/').pop());
      return { bad: [...new Set(bad)].slice(0, 8), imgs: [...new Set(imgs)] };
    });
  };

  const tabs = ['home', 'chat', 'map', 'sched', 'uang', 'miss', 'ai', 'kita'];
  const report = {};
  for (const theme of ['', 'night']) {
    for (const tab of tabs) {
      const r = await scanTab(tab, theme);
      const key = `${tab}${theme ? '/night' : ''}`;
      if (r.bad.length || r.imgs.length) report[key] = r;
    }
  }
  console.log('OVERFLOW/IMG:', JSON.stringify(report, null, 1));
  console.log('PAGE ERRORS:', errs.length, errs.slice(0, 3));
  await browser.close();
  process.exit(0);
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
