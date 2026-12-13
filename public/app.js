const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const todayKey = () => new Date().toISOString().slice(0, 10);
const REACTS = ['❤️', '😂', '😭', '👍'];
const reactRow = (type, reacts = [], tid) => {
  const groups = {};
  reacts.forEach(r => { (groups[r.emoji] = groups[r.emoji] || { n: 0, mine: false }).n++; if (r.mine) groups[r.emoji].mine = true; });
  return `<div class="hreact" data-t="${type}"${tid ? ` data-tid="${tid}"` : ''}>` + REACTS.map(e => `<button data-e="${e}" class="${groups[e]?.mine ? 'on' : ''}">${e}${groups[e]?.n ? `<i>${groups[e].n}</i>` : ''}</button>`).join('') + '</div>';
};
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICONS = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  home: '<path d="M4.5 11 12 4.5 19.5 11"/><path d="M6.5 10v9.5h11V10"/><path d="M10 19.5v-5h4v5"/>',
  chat: '<path d="M5 6.5h14v10H9.5L5 20z"/><path d="M8.5 10h7M8.5 13h4.5"/>',
  radar: '<circle cx="12" cy="12" r="2.1" fill="currentColor" stroke="none"/><path d="M8.7 15.3a4.7 4.7 0 0 1 0-6.6M15.3 8.7a4.7 4.7 0 0 1 0 6.6"/><path d="M6.2 17.8a8.2 8.2 0 0 1 0-11.6M17.8 6.2a8.2 8.2 0 0 1 0 11.6"/>',
  cal: '<rect x="4.5" y="5.5" width="15" height="14.5" rx="2.5"/><path d="M8 3.8v3.5M16 3.8v3.5M4.5 10h15"/>',
  money: '<path d="M4 8h13.5A2.5 2.5 0 0 1 20 10.5v6A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z"/><path d="M4 8V7a2 2 0 0 1 2-2h10.5"/><path d="M15.2 11.7H20v4h-4.8a2 2 0 0 1 0-4Z"/><circle cx="16.8" cy="13.7" r=".7" fill="currentColor" stroke="none"/>',
  game: '<path d="M7.5 8h9c2.8 0 4.5 2.1 4.5 5.2 0 2.1-1.1 3.8-2.8 3.8-1 0-1.8-.5-2.5-1.4l-1-1.2H9.3l-1 1.2c-.7.9-1.5 1.4-2.5 1.4-1.7 0-2.8-1.7-2.8-3.8C3 10.1 4.7 8 7.5 8Z"/><path d="M8 11v4M6 13h4M16.2 11.5h.1M18.2 13.5h.1"/>',
  spark: '<path d="M12 3.8 13.8 10 20 12l-6.2 2L12 20.2 10.2 14 4 12l6.2-2z"/><path d="M18.5 3.5v3M17 5h3"/>',
  heart: '<path fill="currentColor" stroke="none" d="M12 20.2C7.2 16.7 4 13.7 4 10.4 4 8 5.9 6 8.3 6c1.5 0 2.8.8 3.7 2 .9-1.2 2.2-2 3.7-2C18.1 6 20 8 20 10.4c0 3.3-3.2 6.3-8 9.8Z"/>',
  bell: '<path d="M6.5 16.5v-5a5.5 5.5 0 0 1 11 0v5l1.5 2.5H5z"/><path d="M10 19a2 2 0 0 0 4 0"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.8v2.2M12 18v2.2M4.2 12h2.2M17.6 12h2.2M6.2 6.2l1.5 1.5M16.3 16.3l1.5 1.5M17.8 6.2l-1.5 1.5M7.7 16.3l-1.5 1.5"/>',
  search: '<circle cx="10.8" cy="10.8" r="6"/><path d="m15.5 15.5 4.5 4.5"/>',
  download: '<path d="M12 4v10M8.5 10.5 12 14l3.5-3.5"/><path d="M5 17.5v2h14v-2"/>',
  camera: '<path d="M5 8h3l1.5-2h5L16 8h3v11H5z"/><circle cx="12" cy="13" r="3.2"/>',
  send: '<path d="M4.5 12 19.5 5 14 19.5l-2.7-5.8z"/><path d="M11.3 13.7 19.5 5"/>',
  pin: '<path d="M12 21s6-5.3 6-10.5A6 6 0 0 0 6 10.5C6 15.7 12 21 12 21Z"/><circle cx="12" cy="10.5" r="2"/>',
  target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.5M12 18.7v2.5M2.8 12h2.5M18.7 12h2.5"/>',
  bank: '<path d="M4 9.5 12 4l8 5.5"/><path d="M5.5 10h13M7 12v6M11 12v6M15 12v6M5 18.5h14"/>',
  receipt: '<path d="M6 4h12v16l-2-1.4-2 1.4-2-1.4L10 20l-2-1.4L6 20z"/><path d="M9 8.5h6M9 12h6M9 15.5h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  image: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.4"/><path d="m5.5 17 4.5-4.5 3 3 2.5-2.5 3 3"/>',
  music: '<path d="M9 18.5V6.8l10-2v11.7"/><circle cx="6.8" cy="18.5" r="2.2"/><circle cx="16.8" cy="16.5" r="2.2"/>',
  gift: '<rect x="5" y="9" width="14" height="11" rx="1.5"/><path d="M12 9v11M4.5 12.5h15M12 8.5c-1.8 0-4.5-.8-4.5-3 0-1.2 1-2 2.1-2 1.7 0 2.4 2.5 2.4 5Zm0 0c1.8 0 4.5-.8 4.5-3 0-1.2-1-2-2.1-2-1.7 0-2.4 2.5-2.4 5Z"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
  chart: '<path d="M4 19.5h16"/><path d="M6.5 16v-5M11 16V7M15.5 16v-7M20 16V9"/>',
  note: '<path d="M6 4.5h9l3 3V19.5H6z"/><path d="M14.5 4.5v3.5H18"/><path d="M8.8 12h6.4M8.8 15.5h5"/>',
  lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/><path d="M12 14v2"/>',
  palette: '<path d="M12 4a8 8 0 1 0 0 16c1.4 0 2-1 1.4-2.1-.7-1.3.1-2.4 1.5-2.4H17a3.5 3.5 0 0 0 3.5-3.5C20.5 7.4 16.6 4 12 4Z"/><circle cx="8" cy="9" r="1.1"/><circle cx="12" cy="7.5" r="1.1"/><circle cx="16" cy="9" r="1.1"/><circle cx="8.5" cy="13" r="1.1"/>',
  box: '<path d="M4.5 8 12 4l7.5 4v8.5L12 20.5 4.5 16.5z"/><path d="M4.5 8 12 11.5 19.5 8M12 11.5v9"/>',
  food: '<path d="M4.5 12h15"/><path d="M6 12c0 4 2.5 6.5 6 6.5s6-2.5 6-6.5"/><path d="M8.2 9.2c0-1.4 1-1.6 1-3M12.2 9.2c0-1.4 1-1.6 1-3M16.2 9.2c0-1.4 1-1.6 1-3"/>',
  drop: '<path d="M12 3.8C14.8 7 18 10.4 18 13.7a6 6 0 1 1-12 0C6 10.4 9.2 7 12 3.8Z"/><path d="M9.2 14.1a2.9 2.9 0 0 0 2.1 2.9"/>',
  hug: '<path d="M12 18.6c-4-2.7-6.2-5-6.2-7.4 0-1.8 1.4-3.2 3.2-3.2 1.1 0 2.2.5 3 1.5.8-1 1.9-1.5 3-1.5 1.8 0 3.2 1.4 3.2 3.2 0 2.4-2.2 4.7-6.2 7.4Z"/><path d="M3.8 11.5c1.1 2.3 2.6 4 4.4 5.1M20.2 11.5c-1.1 2.3-2.6 4-4.4 5.1"/>',
  sleep: '<path d="M18.8 14.7A7.2 7.2 0 1 1 9.3 4.7a5.8 5.8 0 0 0 9.5 10Z"/><path d="M14.7 4.2h4l-4 4h4"/>',
  mic: '<rect x="9" y="3.5" width="6" height="10.5" rx="3"/><path d="M6.5 10.5a5.5 5.5 0 0 0 11 0"/><path d="M12 16v4M8.8 20h6.4"/>',
  write: '<path d="m5 19 .9-3.7L15.5 5.7a2.1 2.1 0 0 1 3 3L8.9 18.1z"/><path d="m13.5 7.5 3 3"/>',
  dice: '<rect x="5" y="5" width="14" height="14" rx="3"/><circle cx="9" cy="9" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="9" r=".9" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r=".9" fill="currentColor" stroke="none"/><circle cx="9" cy="15" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="15" r=".9" fill="currentColor" stroke="none"/>',
  wheel: '<circle cx="12" cy="10" r="6.5"/><path d="M12 3.5v13M5.5 10h13M7.4 5.4l9.2 9.2M16.6 5.4l-9.2 9.2"/><path d="M12 16.5v4M8 20.5h8"/>',
  mosque: '<path d="M12 2.8v1.6"/><path d="M12 4.4c2.9 1.8 4.6 3.9 4.6 6.3H7.4c0-2.4 1.7-4.5 4.6-6.3Z"/><path d="M5.5 12.8v7.2h13v-7.2"/><path d="M9.5 20v-3.4a2.5 2.5 0 0 1 5 0V20"/><path d="M3.6 9.5V20M20.4 9.5V20M3 9.5h1.2M19.8 9.5H21"/>'
};
const icn = (n, cls = '') => `<svg class="svgi ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
// ilustrasi taman authored — enam tahap tumbuh, bukan emoji OS
const plantSvg = (stage = 0) => {
  const leaf = '<path d="M27 31C20 29 17 24 17 19c6 1 9 5 10 12Z" fill="#5fae67"/><path d="M29 31c7-2 10-7 10-12-6 1-9 5-10 12Z" fill="#74c47b"/>';
  const pot = '<path d="M17 38h22l-3 12H20Z" fill="#c9795f"/><path d="M15 35h26v6H15Z" fill="#de9072"/><path d="M22 43h12" stroke="#a85845" stroke-width="2" stroke-linecap="round"/>';
  const stem = (h = 16) => `<path d="M28 35V${35 - h}" stroke="#4d8d57" stroke-width="3" stroke-linecap="round"/>`;
  const bloom = '<circle cx="28" cy="15" r="5" fill="#e9567f"/><circle cx="23" cy="18" r="4.5" fill="#f2708f"/><circle cx="33" cy="18" r="4.5" fill="#f2708f"/><circle cx="28" cy="20" r="4" fill="#ffd1dd"/><circle cx="28" cy="18" r="2.2" fill="#f4b63f"/>';
  const bodies = [
    `${stem(8)}<path d="M28 29c-5-1-7-4-8-8 5 1 7 3 8 8Z" fill="#69b86f"/><path d="M28 29c5-1 7-4 8-8-5 1-7 3-8 8Z" fill="#82cc82"/>${pot}`,
    `${stem(13)}${leaf}${pot}`,
    `${stem(18)}${leaf}<path d="M28 24c-4-2-5-5-5-8 4 1 5 4 5 8Z" fill="#8ed08a"/><path d="M28 23c4-2 5-5 5-8-4 1-5 4-5 8Z" fill="#69b86f"/>${pot}`,
    `${stem(20)}${leaf}<path d="M28 15c-4-4-2-9 0-10 2 1 4 6 0 10Z" fill="#e9567f"/><path d="M28 15c-2-3-1-6 0-7 1 1 2 4 0 7Z" fill="#ffd1dd"/>${pot}`,
    `${stem(20)}${leaf}${bloom}${pot}`,
    `<path d="M28 36V22" stroke="#7a5141" stroke-width="4" stroke-linecap="round"/><circle cx="28" cy="16" r="10" fill="#67b86e"/><circle cx="20" cy="20" r="7" fill="#7bc87e"/><circle cx="36" cy="20" r="7" fill="#7bc87e"/><circle cx="25" cy="13" r="2" fill="#e9567f"/><circle cx="33" cy="18" r="2" fill="#e9567f"/>${pot}`
  ];
  return `<svg viewBox="0 0 56 56" aria-hidden="true">${bodies[Math.max(0, Math.min(5, stage))]}</svg>`;
};
let token = localStorage.getItem('cw_token');
let me = null, socket = null, map = null, markers = {}, trailLine = null, linkLine = null, midMark = null;
let currentTab = 'home', remindTimer = null, tapCount = 0, tapTimer = null;
let partnerLoc = null, myLoc = null, lastSync = null, schedCache = [], reminded = new Set(JSON.parse(localStorage.cw_reminded || '[]'));
let partnerOnline = false, partnerSeen = null, deferredInstall = null, homeLast = null;
// offset jam server — biar countdown bareng serentak walau jam HP beda
let clkOff = 0;
const srvNow = () => Date.now() + clkOff;
// "kangen balik" dari tombol di notifikasi push
let pendingMissBack = new URLSearchParams(location.search).get('missback') === '1';
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });

// a11y: tombol ikon-only (✕/×/+/emoji) tak terbaca screen reader — label dari title atau peta simbol
const A11Y = { '✕': 'tutup', '×': 'hapus', '+': 'tambah', '⬇': 'unduh', '↩': 'tarik', '🔒': 'kunci', '🔔': 'nyalakan notifikasi', '⚡': 'ketuk cepat' };
const a11yBtn = (b) => {
  if (b.getAttribute('aria-label')) return;
  const txt = (b.textContent || '').replace(/\s+/g, '');
  if (/[a-zA-ZÀ-ÿ]/.test(txt)) return; // ada teks terbaca — sudah aksesibel
  if (b.title) return b.setAttribute('aria-label', b.title);
  const sym = A11Y[txt] || A11Y[txt.replace(/️/g, '')];
  if (sym) b.setAttribute('aria-label', sym);
};
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
  if (n.nodeType !== 1) return;
  if (n.matches?.('button')) a11yBtn(n);
  n.querySelectorAll?.('button').forEach(a11yBtn);
}))).observe(document.body, { childList: true, subtree: true });
$$('button').forEach(a11yBtn);

function toast(t, ms = 2600) {
  document.querySelectorAll('.toast').forEach(x => x.remove()); // jangan numpuk — toast baru gantiin yang lama
  const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('aria-live', 'polite'); el.textContent = t;
  document.body.appendChild(el); setTimeout(() => el.remove(), ms);
}

const api = async (path, opts = {}) => {
  try {
    const r = await fetch('/api' + path, { ...opts, headers: { 'Content-Type': 'application/json', 'x-token': token, ...opts.headers }, body: opts.body ? JSON.stringify(opts.body) : undefined });
    if (r.status === 401) { localStorage.removeItem('cw_token'); location.reload(); }
    if (opts.method && opts.method !== 'GET') homeLast = null; // write apapun → home cache basi
    return await r.json();
  } catch { return { error: 'offline' }; } // mati sinyal — semua call site aman tanpa try masing-masing
};
// /api/schedules balikin {error} saat offline — cache JANGAN pernah ketimpa non-array (dulu bikin TypeError berulang tiap server restart)
const syncSched = async () => { try { const s = await api('/schedules'); if (Array.isArray(s)) schedCache = s; } catch {} };
const agoText = (ts) => { const m = Math.max(0, Math.round((srvNow() - ts) / 60000)); if (m < 1) return 'baru saja'; if (m < 60) return m + ' mnt lalu'; if (m < 1440) return Math.round(m / 60) + ' jam lalu'; return Math.round(m / 1440) + ' hari lalu'; };
const distM = () => {
  if (!myLoc || !partnerLoc || typeof L === 'undefined') return null;
  return L.latLng(myLoc.lat, myLoc.lng).distanceTo([partnerLoc.lat, partnerLoc.lng]);
};
const distText = () => {

  const m = distM();
  if (m == null) return '';
  const km = m / 1000;
  return km < 1 ? Math.round(km * 1000) + ' m' : km.toFixed(1) + ' km';
};
const together = () => { const m = distM(); return m != null && m < 150; };
// koordinat → nama daerah (Nominatim, gratis tanpa key; cache ~200m biar hemat request)
const geoNameCache = (() => { try { return JSON.parse(localStorage.cw_geon || '{}'); } catch { return {}; } })();
async function placeName(lat, lng) {
  const key = lat.toFixed(3) + ',' + lng.toFixed(3);
  if (geoNameCache[key]) return geoNameCache[key];
  try {
    const r = await fetch(`/api/geo/rev?lat=${lat}&lon=${lng}`, { headers: { 'x-token': localStorage.cw_token || '' } });
    const d = await r.json();
    const a = d.address || {};
    const area = a.village || a.neighbourhood || a.residential || a.quarter || a.hamlet;
    const city = a.suburb || a.city_district || a.district || a.town || a.city || a.county;
    const name = [area, city].filter(Boolean).join(', ') || (d.display_name || '').split(',').slice(0, 2).join(',').trim() || null;
    if (name) { geoNameCache[key] = name; try { localStorage.cw_geon = JSON.stringify(geoNameCache); } catch {} }
    return name;
  } catch { return null; }
}
const SICON = [['makan', '🍜'], ['kuliner', '🍜'], ['jajan', '🍜'], ['date', '💑'], ['jalan', '💑'], ['nonton', '🎬'], ['film', '🎬'], ['drakor', '📺'], ['belajar', '📚'], ['tugas', '📚'], ['kuliah', '📚'], ['sekolah', '📚'], ['ujian', '📝'], ['kerja', '💼'], ['rapat', '💼'], ['gym', '🏋️'], ['olahraga', '🏃'], ['lari', '🏃'], ['dokter', '💊'], ['sakit', '💊'], ['tidur', '😴'], ['belanja', '🛒'], ['game', '🎮'], ['main', '🎮'], ['gereja', '⛪'], ['ibadah', '🙏'], ['ketemu', '📍'], ['ultah', '🎂'], ['ulang tahun', '🎂'], ['libur', '🏖️'], ['travel', '✈️']];
const sicon = (t) => { const l = (t || '').toLowerCase(); return (SICON.find(([k]) => l.includes(k)) || [0, '📌'])[1]; };
const updateSeen = () => {
  const el = $('#seen');
  if (el) el.textContent = partnerOnline ? 'online' : partnerSeen ? 'aktif ' + agoText(partnerSeen) : 'offline';
};
const paintDot = (state) => {
  const d = $('#dot'); if (!d) return;
  d.textContent = '';
  d.className = 'sdot ' + (state || (partnerOnline ? 'on' : 'off'));
};
let wasTogether = null;
const updateTogether = () => {
  const t = together();
  const el = $('#together');
  if (el) el.style.display = t ? '' : 'none';
  // "dia sampai" — selebrasi pas transisi jadi bareng (bukan saat app baru load)
  if (wasTogether === false && t) {
    heartRain(40); ding('miss'); navigator.vibrate?.([200, 100, 200, 100, 400]);
    toast(`💚 ${pname()} udah deket — kalian bareng sekarang!`, 6000);
  }
  wasTogether = t;
};
const mkIcon = (c, letter = '') => L.divIcon({ html: `<div style="width:20px;height:20px;background:${c};border:3px solid #fff;border-radius:50%;box-shadow:0 0 10px ${c};display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px;font-weight:800;font-family:sans-serif">${letter}</div>`, iconSize: [20, 20], iconAnchor: [10, 10], className: '' });
// pin maskot die-cut ala Zenly — lynx-nya yang nongol di peta, fallback dot huruf kalau gender belum diisi
const mkPin = (u, c, letter = '') => u?.gender
  ? L.divIcon({ html: `<img class="mapmasc" src="/m-${u.gender}-wave.png" alt="">`, iconSize: [46, 46], iconAnchor: [23, 43], className: '' })
  : mkIcon(c, letter);

// ---------- AUTH ----------
function authScreen() {
  const urlCode = new URLSearchParams(location.search).get('join');
  app.innerHTML = `<div class="screen"><div class="floathearts"><i><img src="/doodle-heart.png" alt=""></i><i><img src="/doodle-heart.png" alt=""></i><i><img src="/doodle-heart.png" alt=""></i><i><img src="/doodle-heart.png" alt=""></i><i><img src="/doodle-heart.png" alt=""></i></div><img class="logo lgimg lgart loginmascot" src="/couple-love.png" alt="LYNX LIFE"><h1 class="loginh1">LYNX LIFE</h1><div class="byryo">ruang rahasia kalian berdua <img class="txtheart" src="/doodle-heart.png" alt=""></div>
  <div class="card logincard"><input id="name" type="text" autocomplete="off" spellcheck="false" placeholder="nama kamu" maxlength="30"><button id="go">Masuk</button>
  <button class="ghost" id="rstBtn" style="margin-top:10px">${icn('lock', 'inline')}Masuk dengan kode cadangan</button>
  <div id="rstBox" style="display:none;margin-top:10px"><input id="rstIn" type="text" autocomplete="off" spellcheck="false" placeholder="Tempel kode cadanganmu"><button id="rstGo" class="mini">Pulihkan akun</button></div>
  ${urlCode ? `<p class="muted">Kode undangan <b>${esc(urlCode)}</b> akan dipakai otomatis</p>` : ''}</div></div>`;
  $('#rstBtn').onclick = () => { $('#rstBox').style.display = ''; $('#rstIn').focus(); };
  $('#rstGo').onclick = async () => {
    const code = $('#rstIn').value.trim(); if (!code) return;
    const r = await fetch('/api/restore', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
    const d = await r.json();
    if (d.token) { token = d.token; localStorage.setItem('cw_token', token); toast('Akun dipulihkan! 🔑'); boot(); }
    else toast(d.error || 'Kode salah');
  };
  const go = async () => {
    if (!$('#name').value.trim()) return toast('Isi namamu dulu ya');
    const r = await fetch('/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: $('#name').value }) });
    const d = await r.json();
    if (d.token) {
      token = d.token; localStorage.setItem('cw_token', token);
      if (urlCode) {
        const j = await api('/pair/join', { method: 'POST', body: { code: urlCode } });
        if (!j.sealed) toast(j.error || 'Kode tidak valid');
      }
      history.replaceState({}, '', '/'); boot();
    } else toast(d.error || 'Gagal masuk');
  };
  $('#go').onclick = go;
  $('#name').onkeydown = e => { if (e.key === 'Enter') go(); };
  $('#name').focus();
}

let pairPoll = null;
function pairScreen(inviteCode) {
  clearInterval(pairPoll); pairPoll = null;
  if (inviteCode) {
    // Mode menunggu — auto-masuk begitu pasangan pakai kodenya
    app.innerHTML = `<div class="screen"><img class="logo lgimg lgart pairmascot" src="/couple-wave.png" alt="LYNX LIFE"><h1>LYNX LIFE</h1><div class="byryo">by Ryora <img class="txtheart" src="/doodle-heart.png" alt=""></div>
    <div class="card"><p class="muted">Kode undanganmu — kirim ke pasanganmu:</p>
      <div class="code" id="codeText">${inviteCode}</div>
      <button class="ghost" id="share">${icn('send', 'inline')}Bagikan link undangan</button>
      <div class="waitrow"><span class="wdots"><i></i><i></i><i></i></span> Menunggu pasanganmu masuk…</div>
      <button class="ghost" id="backPair">‹ Ganti cara lain</button></div></div>`;
    const link = location.origin + '/?join=' + inviteCode;
    $('#share').onclick = async () => {
      if (navigator.share) return navigator.share({ url: link }).catch(() => {});
      try { await navigator.clipboard.writeText(link); toast('Link disalin 📋'); }
      catch { prompt('Salin link ini:', link); }
    };
    $('#backPair').onclick = () => pairScreen();
    pairPoll = setInterval(async () => {
      const d = await api('/me');
      if (d?.pair?.status === 'sealed' && d?.partner) {
        clearInterval(pairPoll); me = d; toast('💞 Terhubung!'); boot();
      }
    }, 3000);
    return;
  }
  app.innerHTML = `<div class="screen"><img class="logo lgimg lgart pairmascot" src="/couple-wave.png" alt="LYNX LIFE"><h1>LYNX LIFE</h1><div class="byryo">by Ryora <img class="txtheart" src="/doodle-heart.png" alt=""></div>
  <p class="muted">Hubungkan dengan pasanganmu</p>
  <div class="card"><button id="create">${icn('spark', 'inline')}Buat kode undangan</button>
  <div class="muted">— atau punya kode? —</div>
  <input id="code" type="text" autocomplete="off" spellcheck="false" inputmode="text" placeholder="Kode pasangan (AAA-BBB)" style="text-transform:uppercase">
  <button class="ghost" id="join">Hubungkan</button></div></div>`;
  $('#create').onclick = async () => { const d = await api('/pair/create', { method: 'POST' }); if (d.code) pairScreen(d.code); else toast(d.error || 'gagal'); };
  const join = async () => {
    const code = $('#code').value.trim();
    if (!code) return toast('Isi kode dari pasanganmu');
    const d = await api('/pair/join', { method: 'POST', body: { code } });
    if (d.sealed) { toast('💞 Terhubung!'); boot(); } else toast(d.error || 'kode salah');
  };
  $('#join').onclick = join;
  $('#code').onkeydown = e => { if (e.key === 'Enter') join(); };
}

// ---------- MAIN ----------
async function boot() {
  clearInterval(pairPoll);
  me = await api('/me');
  if (!me || me.error) {
    // server restart/mati sinyal BUKAN berarti token salah — jangan pura-pura logout.
    // tiap deploy ada window ~10 detik; user jangan sampai lihat layar login.
    if (me?.error === 'offline' && token) {
      app.innerHTML = `<div class="screen"><img src="/robot.png" alt="" style="width:84px;height:84px;object-fit:contain"><h1 style="margin:10px 0 4px">nyambungin…</h1><p class="muted">server lagi bangun, sebentar ya ✦</p></div>`;
      setTimeout(boot, 4000);
      return;
    }
    return authScreen();
  }
  if (!me.pair || me.pair.status !== 'sealed' || !me.partner) return pairScreen(me.pair?.code);
  if (!me.user.ai_name && !localStorage.cw_setup_done) return setupScreen();
  mainUI();
}

// ---------- ONBOARDING: siapin bestie sebelum mulai ----------
function setupScreen() {
  let gender = 'cewe';
  app.innerHTML = `<div class="screen"><img class="setupmasc" src="/robot.png" alt=""><h1>Siapin Bestie Kamu</h1>
  <div class="card"><p class="muted">Kamu dapat AI companion yang nemenin di app & jam. Kasih nama & pilih dia cowo atau cewe:</p>
    <input id="ainame" placeholder="Nama bestie (contoh: Bintang)" maxlength="20">
    <div class="moodrow" style="justify-content:center">
      <button class="mood on gsetup" data-g="cewe"><img src="/m-cewe-wave.png" alt=""><span>Cewe</span></button>
      <button class="mood gsetup" data-g="cowo"><img src="/m-cowo-wave.png" alt=""><span>Cowo</span></button>
    </div>
    <button id="start">Mulai</button>
    <button class="ghost" id="skip">Nanti aja</button></div></div>`;
  app.querySelectorAll('.mood').forEach(b => b.onclick = () => { gender = b.dataset.g; app.querySelectorAll('.mood').forEach(x => x.classList.toggle('on', x === b)); });
  $('#start').onclick = async () => {
    const name = $('#ainame').value.trim();
    if (!name) return toast('Kasih nama dulu ya');
    await api('/ai/prefs', { method: 'POST', body: { name, gender } });
    me.user.ai_name = name; me.user.ai_gender = gender;
    localStorage.cw_pitch = gender === 'cowo' ? VOICE_PITCH.cowo : VOICE_PITCH.cewe;
    mainUI();
  };
  $('#skip').onclick = () => { localStorage.cw_setup_done = '1'; mainUI(); };
  $('#ainame').focus();
}

// ---------- STATUS KONEKSI — transparan, selalu kelihatan ----------
// Putus-nyambung singkat (<4d) itu normal di HP (sinyal, doze, pindah wifi↔data) dan
// socket.io otomatis nyambung lagi + catchUp resync — jangan bikin cemas dengan bar kuning
// untuk hal yang tak terasa efeknya. Bar cuma muncul kalau putusnya beneran lama.
let connT, connArmT, connShown = false;
function conn(state) {
  const b = $('#connBar'); if (!b) return;
  clearTimeout(connT); clearTimeout(connArmT);
  if (state === 'ok') {
    paintDot();
    if (!connShown) return; // bar tak pernah muncul — reconnect diam-diam, tak perlu selebrasi
    connShown = false;
    b.className = 'ok'; b.textContent = '✅ Tersambung'; b.style.display = '';
    connT = setTimeout(() => { b.style.display = 'none'; }, 1800);
  } else {
    paintDot('warn');
    const show = () => {
      connShown = true;
      b.className = 'warn'; b.style.display = '';
      b.textContent = state === 'net' ? '📴 Kamu offline — cek internet' : '🔄 Koneksi ke server putus — menyambung ulang…';
    };
    if (state === 'net') show(); else connArmT = setTimeout(show, 4000); // offline user = langsung; putus socket = tunggu 4d
  }
}
window.addEventListener('offline', () => conn('net'));
window.addEventListener('online', () => conn('off'));

// pull-to-refresh — tarik dari puncak scroll >90px → catch-up, gesture yang udah biasa di HP
let ptrY = null, ptrEl = null, ptrInd = null, ptrReady = false;
document.addEventListener('touchstart', e => {
  ptrY = null; ptrEl = null;
  const t = e.target.closest('.tab, .cmlist, .list');
  if (t && t.scrollTop <= 0 && e.touches.length === 1) { ptrY = e.touches[0].clientY; ptrEl = t; }
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (ptrY == null || !ptrEl) return;
  const dy = e.touches[0].clientY - ptrY;
  if (dy <= 0 || ptrEl.scrollTop > 0) { if (ptrInd) { ptrInd.remove(); ptrInd = null; } return; }
  if (!ptrInd) { ptrInd = document.createElement('div'); ptrInd.className = 'ptr-ind'; ptrInd.textContent = '🐾'; document.body.appendChild(ptrInd); }
  const p = Math.min(1, dy / 90);
  ptrReady = p >= 1;
  ptrInd.style.opacity = p;
  ptrInd.style.transform = `translate(-50%,${Math.min(60, dy * .55)}px) rotate(${p * 220}deg) scale(${0.7 + p * .45})`;
}, { passive: true });
document.addEventListener('touchend', () => {
  if (ptrInd) { ptrInd.remove(); ptrInd = null; if (ptrReady) { navigator.vibrate?.(25); catchUp(true); toast('🔄 nyusul yang kelewat…', 1500); } }
  ptrY = null; ptrEl = null; ptrReady = false;
}, { passive: true });
document.addEventListener('touchcancel', () => { if (ptrInd) { ptrInd.remove(); ptrInd = null; } ptrY = null; ptrEl = null; ptrReady = false; }, { passive: true });
// tahan bubble chat 550ms → salin teksnya (bukan foto)
let lpT = null;
document.addEventListener('touchstart', e => {
  clearTimeout(lpT);
  const b = e.target.closest('.cbub');
  if (!b || b.querySelector('img')) return;
  lpT = setTimeout(() => {
    const txt = b.childNodes[0]?.textContent || '';
    if (txt) navigator.clipboard?.writeText(txt).then(() => { navigator.vibrate?.(25); toast('📋 Pesan disalin'); }).catch(() => {});
  }, 550);
}, { passive: true });
['touchmove', 'touchend', 'touchcancel'].forEach(ev => document.addEventListener(ev, () => clearTimeout(lpT), { passive: true }));

async function mainUI() {
  app.innerHTML = `
  <div id="col">
  <header>
    <button id="burger" class="iconbtn hdr-burger" aria-label="menu">${icn('menu')}</button>
    <div class="who">${avHtml(me.partner)}
      <div class="whoinfo"><div class="pname">${esc(pname())}${me.partner.mood ? ' ' + esc(me.partner.mood) : ''} <span id="dot" class="sdot off"></span><span id="pbatt"></span><span id="together" class="tbadge" style="display:none">💚 bareng</span></div>
      <div class="muted" id="missStat"><span id="daystat">💕 hari ke-${daysTogether()}</span> · <span id="seen">…</span> <span id="pstatus" class="stag">${esc(me.partner.status || '')}</span></div></div>
    </div>
    <div class="hdr-right"><button id="nbell" class="iconbtn nbell" aria-label="notifikasi">${icn('bell')}<i id="nbadge" style="display:none"></i></button><span id="clock" class="clock"></span><button id="gear" class="iconbtn" aria-label="pengaturan">${icn('gear')}</button></div>
  </header>
  <div id="connBar" style="display:none"></div>
  <div id="view"></div>
  </div>
  <div id="drawer" style="display:none"><div class="dw-bg"></div><div class="dw-in">
    <div class="dw-hd"><img class="dw-logo" src="/couple-love.png" alt=""><div><b>LYNX LIFE</b><span>kamu &amp; ${esc(pname())}</span></div></div>
    <button class="dw-item on" data-t="home"><i>${icn('home')}</i>Home</button>
    <button class="dw-item" data-t="chat"><i>${icn('chat')}</i>Chat</button>
    <button class="dw-item" data-t="map"><i>${icn('radar')}</i>Live</button>
    <button class="dw-item" data-t="sched"><i>${icn('cal')}</i>Jadwal</button>
    <button class="dw-item" data-t="uang"><i>${icn('money')}</i>Uang</button>
    <button class="dw-item" data-t="miss"><i>${icn('game')}</i>Main</button>
    <button class="dw-item" data-t="ai"><i><img class="mini-masc" src="/robot.png" alt=""></i>AI</button>
    <button class="dw-item" data-t="kita"><i>${icn('heart')}</i>Kita</button>
    <div class="dw-ft"><img class="dw-masc" src="/mascot-${me.user.gender || 'cewe'}.png" alt=""><span>💕 hari ke-${daysTogether()}</span></div>
  </div></div>
  <nav>
    <button data-t="home" class="on">${icn('home')}<span>Home</span></button>
    <button data-t="chat">${icn('chat')}<span>Chat</span></button>
    <button data-t="map">${icn('radar')}<span>Live</span></button>
    <button data-t="sched">${icn('cal')}<span>Jadwal</span></button>
    <button data-t="uang">${icn('money')}<span>Uang</span></button>
    <button data-t="miss">${icn('game')}<span>Main</span></button>
    <button data-t="ai"><img class="navmasc" src="/robot.png" alt=""><span>AI</span></button>
    <button data-t="kita">${icn('heart')}<span>Kita</span></button>
  </nav>`;
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => goTab(b.dataset.t));
  const drawer = $('#drawer');
  const dwClose = () => { drawer.style.display = 'none'; };
  $('#burger').onclick = () => {
    drawer.style.display = 'block';
    if (G) { G.fromTo(drawer.querySelector('.dw-in'), { x: '-100%' }, { x: 0, duration: .32, ease: 'power3.out' }); G.fromTo(drawer.querySelector('.dw-bg'), { opacity: 0 }, { opacity: 1, duration: .25 }); }
  };
  drawer.querySelector('.dw-bg').onclick = dwClose;
  drawer.querySelectorAll('.dw-item').forEach(b => b.onclick = () => { dwClose(); goTab(b.dataset.t); });
  $('#gear').onclick = settings;
  $('#nbell').onclick = openNotif;
  partnerOnline = !!me.online; partnerSeen = me.partnerLastSeen;
  paintDot();
  if (me.partnerBattery != null) $('#pbatt').textContent = ` ${me.partnerBattery}%`;
  await syncSched();
  refreshNotif();
  api('/ai/history').then(h => { if (h?.length && !chatMsgs.length) chatMsgs = h.map(m => ({ role: m.role === 'model' ? 'ai' : 'me', text: m.text, ts: m.ts })); }).catch(() => {});
  // sapaan bestie sekali per hari
  if (localStorage.cw_greeted !== new Date().toDateString()) {
    localStorage.cw_greeted = new Date().toDateString();
    api('/ai/greeting', { method: 'POST' }).then(g => {
      if (g?.greeting) {
        chatMsgs.push({ role: 'ai', text: g.greeting, ts: Date.now() });
        const gt = g.greeting.length > 84 ? g.greeting.slice(0, 84).replace(/\s+\S*$/, '') + '…' : g.greeting; // potong di batas kata, bukan tengah kata
        toast(`✦ ${aiName()}: ${gt}`, 5000);
      }
    }).catch(() => {});
  }
  const clockEl = $('#clock'), tickClock = () => { if (clockEl) clockEl.textContent = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }); };
  tickClock(); setInterval(tickClock, 5000);
  connectSocket(); show('home'); refreshMissStat(); shareBattery(); startGeo(); updateSeen(); updateTogether();
  // gender prompt — one-time, unlock mascot di mana-mana. skip kalau udah pernah dijawab/di-skip
  if (!me.user.gender && !localStorage.cw_gskip) setTimeout(() => {
    if (document.querySelector('.wmodal,.chatmodal')) return; // jangan tumpuk modal lain
    const el = document.createElement('div'); el.className = 'wmodal';
    el.innerHTML = `<div class="card gpickcard">
      <div class="gpickttl">kamu yang mana? 🐾</div>
      <div class="hsub" style="text-align:center;margin-bottom:4px">biar lynx kamu bisa muncul di mana-mana!</div>
      <div class="gpickrow">
        <button class="gpickbig" data-g="cewe"><img src="/m-cewe-love.png" alt="cewe"><b>Cewe</b></button>
        <button class="gpickbig" data-g="cowo"><img src="/m-cowo-love.png" alt="cowo"><b>Cowo</b></button>
      </div>
      <button class="gpickskip ghost">nanti aja</button></div>`;
    document.body.appendChild(el);
    el.onclick = e => { if (e.target === el) { localStorage.cw_gskip = 1; el.remove(); } };
    el.querySelector('.gpickskip').onclick = () => { localStorage.cw_gskip = 1; el.remove(); };
    el.querySelectorAll('.gpickbig').forEach(b => b.onclick = async () => {
      const g = b.dataset.g;
      el.remove();
      navigator.vibrate?.(40);
      const r = await api('/profile', { method: 'POST', body: { gender: g } });
      if (!r.error) {
        me.user.gender = g;
        toast(g === 'cewe' ? 'Lynx pink kamu udah siap! 🎀' : 'Lynx ungu kamu udah siap! ⚡');
        show(currentTab); // repaint — mascot langsung muncul
      }
    });
  }, 2600);
  // bestie proaktif — check-in random tiap ~45-95 menit selama app kebuka
  const pingLoop = () => setTimeout(async () => {
    try {
      const hr = new Date().getHours();
      if (!document.hidden && hr >= 7 && hr < 22) { // quiet hours — jangan ganggu malam-malam
        const r = await api('/ai/ping', { method: 'POST' });
        if (r?.greeting) {
          toast(`✦ ${aiName()}: ${r.greeting}`, 8000);
          chatMsgs.push({ role: 'ai', text: r.greeting, ts: Date.now() });
          if (currentTab === 'ai') renderMsgs();
        }
      }
    } catch {}
    pingLoop();
  }, (45 + Math.random() * 50) * 60000);
  pingLoop();
  tour();
  // Web Push — subscribe kalau notif udah diizinin
  subscribePush();
  if (location.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(location.hostname))
    banner('⚠️ GPS butuh HTTPS — buka via localhost atau tunnel (cloudflared/ngrok)');
  clearInterval(remindTimer);
  remindTimer = setInterval(() => { checkReminders(); updateSeen(); }, 20000);
  checkReminders();
}

function banner(t) {
  const b = document.createElement('div'); b.className = 'banner'; b.textContent = t;
  app.prepend(b); setTimeout(() => b.remove(), 12000);
}

// ---------- CATCH-UP SYNC ----------
// Socket putus-nyambung di HP itu biasa (sinyal, background). Event yang kelewat selama putus
// hilang permanen — ini yang bikin dua HP keliatan "nggak sinkron". Tiap reconnect / balik ke app,
// ambil ulang state dari server: partner online/mood/status, chat baru, jadwal — lalu render ulang
// cuma kalau ada yang berubah (biar nggak ganggu yang lagi ngetik).
let bootSynced = false;
async function catchUp(force = false) {
  if (!me) return; // reconnect/visibilitychange bisa kebutulan boot — me masih null
  const prevMood = me.partner?.mood, prevStatus = me.partner?.status, prevOnline = partnerOnline, prevMsgs = chatCache.length;
  try {
    const d = await api('/me');
    if (d?.partner) {
      me.partner = d.partner; if (d.pair) me.pair = d.pair;
      partnerOnline = !!d.online;
      if (d.partnerLastSeen) partnerSeen = d.partnerLastSeen;
      const pb = $('#pbatt'); if (pb && d.partnerBattery != null) pb.textContent = ` ${d.partnerBattery}%`;
      paintDot();
      const cs = $('#cpStat'); if (cs) cs.textContent = partnerOnline ? 'online' : 'aktif ' + agoText(partnerSeen);
      const hs = $('#hstatus'); if (hs) hs.textContent = me.partner.status || '';
      updateSeen();
    }
    // lokasi terakhir dia ikut ditarik — peta nggak basi
    if (d?.loc?.lat != null) { partnerLoc = d.loc; lastSync = Date.now(); try { updatePartnerMarkers(d.loc); } catch {} }
  } catch {}
  await syncSched();
  let newPartnerMsg = false;
  try {
    const msgs = await api('/msgs');
    if (Array.isArray(msgs)) {
      const known = new Set(chatCache.map(m => m.id));
      const news = msgs.filter(m => m.id && !known.has(m.id));
      // msg:del yang kelewat pas putus: cache di dalam window fetch tapi id-nya
      // hilang dari server → hapus. Di luar window (lebih tua) tetap disimpan.
      // Window kosong berarti server kosong → semua cache lokal usang.
      const fetched = new Set(msgs.map(m => m.id));
      const floor = msgs.length ? msgs[0].ts : Infinity;
      const kept = chatCache.filter(m => !m.id || m.ts < floor || fetched.has(m.id));
      if (news.length || kept.length !== chatCache.length) {
        chatCache = [...kept, ...news].sort((a, b) => a.ts - b.ts);
        renderChatPrev();
        newPartnerMsg = news.some(m => !(m.mine ?? (m.user_id === me?.user?.id)));
      }
    }
  } catch {}
  try { refreshMissStat(); } catch {}
  try { loadLetters(); loadVoices(); } catch {}
  const changed = force || newPartnerMsg || chatCache.length !== prevMsgs || me.partner?.mood !== prevMood || me.partner?.status !== prevStatus || partnerOnline !== prevOnline;
  if (!changed) return;
  if (newPartnerMsg) { ding(); navigator.vibrate?.(100); }
  const draft = $('#cmIn')?.value; // selamatkan ketikan sebelum re-render
  if (currentTab === 'home') renderHome($('#view'));
  else if (currentTab === 'chat') { renderChatTab($('#view')); const ci = $('#cmIn'); if (ci && draft) { ci.value = draft; ci.focus(); } }
  else if (currentTab === 'sched') { try { loadSchedules(); loadBucket(); } catch {} }
  else if (currentTab === 'uang') show('uang');
  else if (currentTab === 'miss') { try { loadMissTab(); } catch {} }
}
// balik ke app (dari background) → sambungin socket kalau putus + catch-up
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (socket && !socket.connected) socket.connect();
  catchUp();
});
// safety poll tiap 4 mnt — cover celah aneh yang lolos dari reconnect+visibility
setInterval(() => { if (document.visibilityState === 'visible') catchUp(); }, 4 * 60000);

// ---------- SOCKET ----------
function connectSocket() {
  socket?.disconnect();
  socket = io({ auth: { token } });
  socket.on('connect', () => {
    if (myLoc) socket.emit('location:update', myLoc);
    conn('ok');
    const t0 = Date.now();
    socket.emit('time:ping', t0, (srv) => { clkOff = srv - Math.round((t0 + Date.now()) / 2); });
    if (pendingMissBack) { pendingMissBack = false; socket.emit('miss:send', { pattern: 1 }); toast('💓 kangen dibales!'); history.replaceState({}, '', '/'); }
    if (bootSynced) catchUp(true); else bootSynced = true; // reconnect = ambil ulang yang kelewat
  });
  socket.on('disconnect', () => conn('off'));
  socket.on('connect_error', () => conn('off'));
  socket.on('partner:status', ({ online, lastSeen }) => {
    const wasOffline = !partnerOnline;
    partnerOnline = !!online; if (!online) partnerSeen = lastSeen || Date.now();
    paintDot(online ? 'on' : 'off'); updateSeen();
    const cs = $('#cpStat'); if (cs) cs.textContent = online ? 'online' : 'aktif ' + agoText(partnerSeen);
    // selebrasi — dia baru online! hearts burst + toast (momen LDR paling ditunggu)
    if (online && wasOffline && !document.hidden) {
      toast(`💕 ${pname()} online!`, 3500);
      ding('miss');
      heartsBurst();
    }
  });
  socket.on('partner:battery', ({ level }) => { $('#pbatt').textContent = ` ${level}%`; });
  socket.on('schedules:changed', async () => {
    await syncSched();
    refreshMissStat();
    if (currentTab === 'sched') loadSchedules();

  });
  socket.on('location:update', (l) => { partnerLoc = l; lastSync = Date.now(); updatePartnerMarkers(l); trailLine?.addLatLng([l.lat, l.lng]); updateTogether(); });
  socket.on('miss:receive', ({ from, pattern }) => {
    if (isQuiet()) { toast(`💓 ${from} kangen kamu — lagi jam tenang 🔕`, 3000); refreshMissStat(); return; }
    navigator.vibrate?.(Array(pattern).fill([250, 120]).flat());
    ding();
    try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification('LYNX LIFE', { body: `${from} kangen kamu 💓` }); } catch {}
    $('#missText').textContent = `${from} kangen kamu${pattern > 1 ? ` (kode ×${pattern})` : ''} 💓`;
    heartRain(Math.min(pattern * 6, 40));
    $('#missOverlay').classList.remove('hidden');
    setTimeout(() => $('#missOverlay').classList.add('hidden'), 3500);
    refreshMissStat();
  });
  socket.on('miss:sent', () => { navigator.vibrate?.(80); toast('💓 terkirim!'); refreshMissStat(); if (currentTab === 'miss') loadMissTab(); });
  // debounce — 5 write beruntun cuma 1 refresh, nggak fetch/render 5x
  let hcT = null;
  // batch 28: pasangan nyiram tanaman — kebun terasa hidup dua arah
  socket.on('garden:watered', (ev) => {
    if (!ev || ev.uid === me?.user?.id) return; // siramanku sendiri (dari device lain) — diam saja
    toast(`💧 ${esc(ev.by || 'dia')} baru nyiram tanaman kalian!`, 3600);
    homeLast = null;
    if (currentTab === 'home') {
      const gs = document.getElementById('gStage');
      if (gs) { try { waterAnim(gs); } catch {} }
      clearTimeout(window._gwT);
      window._gwT = setTimeout(() => { try { renderHome($('#view')); } catch {} }, 1600);
    }
  });
  // batch 30: peliharaan bareng — aksi pasangan (atau device lain) langsung kelihatan
  socket.on('pet:update', (ev) => {
    if (ev.uid !== me?.user?.id) {
      if (ev.grew) { toast(`🎉 ${ev.by} ngasih makan — peliharaan kalian TUMBUH!`, 4500); heartRain(18); ding(); }
      else if (ev.renamed) toast(`🐾 ${ev.by} menamai peliharaan kalian: ${ev.renamed}!`);
      else toast(`🍖 ${ev.by} baru ngasih makan peliharaan kalian!`);
    }
    window._petCache = null;
    refreshPet();
    if ($('.petmodal')) renderPetModal();
  });
  socket.on('home:changed', () => {
    homeLast = null;
    clearTimeout(hcT);
    hcT = setTimeout(async () => {
      try { const d = await api('/me'); if (d?.partner) { me.partner = d.partner; me.pair = d.pair; } } catch {}
      if (currentTab === 'home') renderHome($('#view'));
      else if (currentTab === 'uang') show('uang');
      const hn = $('.whoinfo .pname'); if (hn) hn.childNodes[0].textContent = pname() + (me.partner.mood ? ' ' + me.partner.mood : '') + ' ';
    }, 350);
  });
  socket.on('bucket:changed', () => { if (currentTab === 'sched') loadBucket(); });
  socket.on('partner:statustext', ({ text, uid }) => {
    if (uid === me.user.id) return;
    me.partner.status = text;
    const el = $('#pstatus'); if (el) el.textContent = text;
    const el2 = $('#hstatus'); if (el2) el2.textContent = text;
  });
  socket.on('voice:new', ({ from, dur }) => {
    ding('care');
    try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification('LYNX LIFE', { body: `🎤 ${from} kirim pesan suara (${dur}s)` }); } catch {}
    toast(`🎤 ${from} kirim pesan suara (${dur}s)`);
    loadVoices();
  });
  socket.on('care:receive', ({ from, kind }) => {
    if (isQuiet()) { toast(`💓 ${from} mikirin kamu — lagi jam tenang 🔕`, 3000); return; }
    navigator.vibrate?.([200, 100, 200]);
    ding('care');
    const label = { makan: '🍚 "Udah makan belum?"', minum: '💧 "Minum air ya!"', peluk: '🤗 peluk virtual', tidur: '😴 "Istirahat dulu ya"' }[kind] || kind;
    try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification('LYNX LIFE', { body: `${from}: ${label}` }); } catch {}
    toast(`${from} — ${label}`, 4000);
    if (kind === 'peluk' && !document.hidden) heartsBurst(); // peluk virtual = hati beterbangan
  });
  // "lagi apa?" — dia minta foto live darimu
  socket.on('photo:ask', ({ from }) => {
    ding(); navigator.vibrate?.([200, 100, 200]);
    const mp = document.createElement('div'); mp.className = 'moodprompt card';
    mp.innerHTML = `<span>📸 ${esc(from)} mau lihat kamu lagi apa</span><button id="paGo" class="mini">📷 Kirim</button><button id="paNo" class="mini">✕</button>`;
    document.body.appendChild(mp);
    setTimeout(() => mp.remove(), 30000);
    mp.querySelector('#paNo').onclick = () => mp.remove();
    mp.querySelector('#paGo').onclick = () => {
      mp.remove();
      const inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/*'; inp.capture = 'user';
      inp.onchange = () => {
        const f = inp.files[0]; if (!f) return;
        const img = new Image();
        img.onload = () => {
          const s = Math.min(1, 640 / Math.max(img.width, img.height));
          const c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s;
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          const data = c.toDataURL('image/jpeg', .62);
          api('/photo', { method: 'POST', body: { img: data, caption: '⚡ lagi apa' } }).then(r => toast(r.ok ? 'Foto terkirim 📸' : 'gagal kirim'));
          URL.revokeObjectURL(img.src);
        };
        img.src = URL.createObjectURL(f);
      };
      inp.click();
    };
  });
  // fokus bareng — timer sinkron dua HP
  socket.on('focus:go', ({ from, at, dur }) => {
    const el = document.createElement('div'); el.className = 'nobarOv';
    el.innerHTML = `<div class="nobx"><b>📵 FOKUS BARENG</b><img class="nobmasc foc" src="${mascotFor(me.user, 'phone')}" alt=""><div class="focring"><span class="nbn" id="focT"></span></div><i>mulai sama ${esc(from)} — hp diemin dulu ya</i><button class="mini ghost" id="focOut" style="width:auto;padding:8px 20px">keluar</button></div>`;
    document.body.appendChild(el);
    ding(); navigator.vibrate?.([300, 100, 300]);
    const t = el.querySelector('#focT');
    const end = at + dur;
    const tick = setInterval(() => {
      const now = srvNow();
      if (now < at) { t.textContent = Math.ceil((at - now) / 1000); return; }
      const left = Math.max(0, end - now);
      const m = Math.floor(left / 60000), s = Math.floor(left % 60000 / 1000);
      t.textContent = `${m}:${String(s).padStart(2, '0')}`;
      if (left <= 0) { clearInterval(tick); ding(); t.textContent = '🎉'; el.querySelector('i').textContent = 'selesai! balik ngobrol yuk'; setTimeout(() => el.remove(), 8000); }
    }, 300);
    el.querySelector('#focOut').onclick = () => { clearInterval(tick); el.remove(); };
  });
  socket.on('touch:partner', ({ on }) => {
    const el = $('#touchState'); if (el) el.textContent = on ? `${pname()} juga nyentuh… 👀` : '';
  });
  socket.on('touch:match', () => {
    navigator.vibrate?.([400, 150, 400]);
    ding(); heartRain(30);
    const el = $('#touchState'); if (el) el.textContent = '💞 NYENTUH BARENG!';
    toast('💞 Kalian nyentuh bareng!');
  });
  // batch 31: tangan suit pixel — mapping key emoji (dipakai server) ke sprite
  const suitSprite = h => h === '✊' ? 'rock' : h === '✋' ? 'paper' : 'scissors';
  window.suitHandHtml = (h, cls = 'suitpix') => `<img class="${cls}" src="/pixel/suit-${suitSprite(h)}.png" alt="${h}">`;
  socket.on('suit:invite', ({ from }) => {
    suitWaiting = true;
    ding();
    const el = $('#suitState'); if (el) el.textContent = `${from} udah milih — giliran kamu! 👀`;
    toast(`${from} ngajak adu suit! ✊✋✌️`);
    navigator.vibrate?.(150);
  });
  socket.on('suit:result', ({ winner, names, picks }) => {
    suitWaiting = false;
    const myHand = picks[me.user.id], theirHand = Object.entries(picks).find(([id]) => id !== me.user.id)?.[1];
    const msg = winner === 'draw' ? `Seri! ${myHand} vs ${theirHand} 🤝`
      : winner === me.user.id ? `KAMU MENANG! ${myHand} vs ${theirHand} 🎉`
      : `${names[winner]} menang — ${theirHand} vs ${myHand} 😭`;
    // janken overlay — tangan goyang 3x "yo-ko-sho!" baru reveal, dua HP lihat bersamaan
    const ov = document.createElement('div'); ov.className = 'nobarOv';
    ov.innerHTML = `<div class="nobx"><b>✊✋✌️ SUIT!</b>
      <div class="janken"><span class="jside"><img class="jmasc" src="${mascotFor(me.user, 'love')}" alt=""><span class="jhand me" id="jme"><img class="suitpix big" src="/pixel/suit-rock.png" alt=""></span></span><span class="jvs">VS</span><span class="jside"><span class="jhand them" id="jthem"><img class="suitpix big" src="/pixel/suit-rock.png" alt=""></span><img class="jmasc" src="${mascotFor(me.partner, 'love')}" alt=""></span></div>
      <span class="nbn nbsub" id="jtxt">satu… dua… tiga!</span></div>`;
    document.body.appendChild(ov);
    if (G) {
      G.to('#jme', { y: -34, duration: .3, yoyo: true, repeat: 5, ease: 'power1.inOut' });
      G.to('#jthem', { y: -34, duration: .3, yoyo: true, repeat: 5, ease: 'power1.inOut', delay: .1 });
    }
    setTimeout(() => {
      if (!document.body.contains(ov)) return;
      ov.querySelector('#jme').innerHTML = suitHandHtml(myHand || '✊', 'suitpix big');
      ov.querySelector('#jthem').innerHTML = suitHandHtml(theirHand || '✊', 'suitpix big');
      ov.querySelector('#jtxt').innerHTML = `<span class="nbfinal nmed">${esc(msg)}</span>`;
      fxPop(ov.querySelector('.nbfinal'));
      ding('win');
      if (winner === me.user.id) { heartRain(15); navigator.vibrate?.([300, 100, 300]); } else navigator.vibrate?.(150);
      setTimeout(() => ov.remove(), 3400);
      ov.onclick = () => ov.remove();
    }, 1050);
    const el = $('#suitState'); if (el) el.textContent = msg;
    suitMyPick = null;
    $$('.suit').forEach(x => x.classList.remove('on'));
  });
  // "dia lagi ngetik…" — muncul di header chat, auto-hilang
  let typingT = null;
  socket.on('partner:typing', ({ name }) => {
    const cs = $('#cpStat'); if (!cs) return;
    cs.textContent = '💬 lagi ngetik…'; cs.classList.add('typing');
    clearTimeout(typingT);
    typingT = setTimeout(() => { cs.classList.remove('typing'); cs.textContent = partnerOnline ? 'online' : 'aktif ' + agoText(partnerSeen); }, 4500);
  });
  socket.on('ai:chunk', (d) => {
    const i = chatMsgs.findIndex(m => m.typing);
    if (i >= 0) { chatMsgs[i].text = d.text; renderMsgs(); }
  });
  socket.on('ai:done', (d) => {
    const i = chatMsgs.findIndex(m => m.typing);
    if (i >= 0) chatMsgs.splice(i, 1, { role: 'ai', text: d.text, ts: Date.now() });
    else chatMsgs.push({ role: 'ai', text: d.text, ts: Date.now() });
    renderMsgs();
    if (liveMode !== 'off') { liveFlush(d.text); }
    else if (me.user?.ai_enabled) speak(d.text, () => {
      if (voiceMode && currentTab === 'ai') {
        try { aiRec?.start(); } catch {}
      }
    });
  });
  socket.on('ai:gchunk', (d) => {
    const bub = document.querySelector('.aitpx .aibub');
    if (bub) bub.innerHTML = esc(d.text) + '<span class="ai-cursor">▍</span>';
    if (liveMode !== 'off') liveFeed(d.text);
  });
  socket.on('ai:typing', (d) => {
    const list = $('#cmlist'); if (!list) return;
    if (d.stop) { list.querySelector('.aitpx')?.remove(); return; }
    const nm = `<b class="ainm">${esc(d.who || 'Bestie')}</b>`;
    const ex = list.querySelector('.aitpx');
    if (!ex) {
      list.insertAdjacentHTML('beforeend', `<div class="cmsg aimsg aitpx"><div class="aiava"><img src="/robot.png" alt=""></div><div class="cbub aibub">${nm}<span class="dots"><i></i><i></i><i></i></span></div></div>`);
      list.scrollTop = list.scrollHeight;
    } else {
      // ganti persona yang ngetik (banter AI↔AI) — update nama + reset isi ke dots
      const nmEl = ex.querySelector('.ainm');
      if (nmEl && nmEl.textContent !== (d.who || 'Bestie')) {
        nmEl.textContent = d.who || 'Bestie';
        const bub = ex.querySelector('.aibub');
        if (bub && !bub.querySelector('.dots')) bub.innerHTML = nm + '<span class="dots"><i></i><i></i><i></i></span>';
      }
    }
    clearTimeout(window._aitpxT);
    window._aitpxT = setTimeout(() => document.querySelector('.aitpx')?.remove(), 12000);
  });
  socket.on('msg:new', (m) => {
    if (m.uid === 'ai') document.querySelector('.aitpx')?.remove();
    chatCache.push(m);
    if (chatCache.length > 400) chatCache.splice(0, chatCache.length - 400); // ikut batas server
    const cs = $('#cpStat'); if (cs && m.uid !== me?.user?.id) { cs.classList.remove('typing'); clearTimeout(typingT); cs.textContent = partnerOnline ? 'online' : 'aktif ' + agoText(partnerSeen); }
    renderChatPrev();
    const list = $('#cmlist');
    if (list) {
      const nearBottom = list.scrollTop + list.clientHeight > list.scrollHeight - 90;
      const empty = list.querySelector('.cpempty, .hsub'); if (empty) empty.remove();
      const prev = chatCache[chatCache.length - 2];
      if (!prev || new Date(prev.ts).toDateString() !== new Date(m.ts).toDateString()) list.insertAdjacentHTML('beforeend', cdateRow(m.ts));
      list.insertAdjacentHTML('beforeend', cmsgRow(m));
      if (nearBottom || m.uid === me.user.id) list.scrollTop = list.scrollHeight;
      else {
        // lagi baca chat lama — kasih pill "pesan baru" buat loncat ke bawah
        let jp = list.parentElement.querySelector('.newmsg');
        if (!jp) {
          jp = document.createElement('button'); jp.className = 'newmsg'; jp.textContent = '⬇ pesan baru';
          jp.onclick = () => { list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' }); jp.remove(); };
          list.parentElement.appendChild(jp);
        }
      }
    }
    if (m.uid !== me.user.id) {
      ding(m.kind === 'stk' ? 'stk' : 'chat'); navigator.vibrate?.(m.kind === 'stk' ? [40, 50, 40] : 120);
      if (!list) { // nggak lagi di chat → titik merah di tombol 💬 + toast
        document.querySelectorAll('[data-t="chat"]').forEach(x => x.classList.add('unread'));
        toast(m.kind === 'img' ? `📷 ${m.from} kirim foto` : m.kind === 'stk' ? `😽 ${m.from} kirim stiker` : `💬 ${m.from}: ${m.text.slice(0, 60)}`, 3500);
      }
    }
  });
  socket.on('msg:del', ({ id }) => {
    chatCache = chatCache.filter(x => x.id !== id);
    document.querySelectorAll(`.cmsg[data-mid="${id}"]`).forEach(e => e.remove());
    renderChatPrev();
  });
  socket.on('letter:new', ({ from }) => {
    ding('letter'); navigator.vibrate?.([250, 100, 250]);
    try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification('LYNX LIFE', { body: `💌 ${from} nulis surat buat kamu` }); } catch {}
    toast(`💌 ${from} nulis surat buat kamu!`, 5000);
    loadLetters();
  });
  // XOXO — invite & state
  socket.on('ttt:invite', ({ from }) => {
    ding(); navigator.vibrate?.(150);
    const mp = document.createElement('div'); mp.className = 'moodprompt card';
    mp.innerHTML = `<span>⭕ ${esc(from)} ngajak main XOXO!</span><button id="ttA" class="mini">Gas!</button><button id="ttN" class="mini">✕</button>`;
    document.body.appendChild(mp);
    setTimeout(() => mp.remove(), 30000);
    mp.querySelector('#ttA').onclick = () => { socket.emit('ttt:accept'); mp.remove(); };
    mp.querySelector('#ttN').onclick = () => mp.remove();
  });
  socket.on('ttt:start', ({ x }) => {
    tttMark = x === me.user.id ? 'x' : 'o';
    if (currentTab !== 'miss') { document.querySelectorAll('nav button').forEach(b => b.classList.remove('on')); document.querySelector('[data-t="miss"]')?.classList.add('on'); show('miss'); }
    toast(`⭕ XOXO mulai — kamu ${tttMark === 'x' ? '❌ jalan duluan' : '⭕'}!`, 4000);
  });
  socket.on('ttt:state', (g) => { tttG = g; renderTtt(g); });
  // ⚡ adu cepat + 💞 dua hati
  socket.on('tap:state', (g) => {
    if (g.phase === 'wait' && currentTab !== 'miss') { document.querySelectorAll('nav button').forEach(b => b.classList.remove('on')); document.querySelector('[data-t="miss"]')?.classList.add('on'); show('miss'); toast(`⚡ ${g.by} ngajak adu cepat!`, 3000); }
    renderTap(g);
  });
  socket.on('match:state', (g) => {
    if (g.phase === 'pick' && currentTab !== 'miss' && !window._matchG) { toast(`💞 ${g.by || 'Dia'} ngajak main Dua Hati!`, 3000); document.querySelector('[data-t="miss"]')?.click(); }
    if (g.phase === 'done') { if (g.match && g.mine?.[me.user.id]) heartRain(25); }
    renderMatch(g);
  });
  socket.on('mem:state', (g) => {
    if (!window._memG && !g.done && g.turn !== me.user.id && currentTab !== 'miss') { toast('🃏 Dia ngajak Memory Emoji!', 3000); document.querySelector('[data-t="miss"]')?.click(); }
    renderMem(g);
  });
  socket.on('dnum:state', (g) => {
    if (g.phase === 'pick' && !window._dnumG && currentTab !== 'miss') { toast('🔢 Dia ngajak Duel Angka!', 3000); document.querySelector('[data-t="miss"]')?.click(); }
    renderDnum(g);
  });
  socket.on('pins:changed', () => { if (map) loadPins(); });
  socket.on('ulta:state', (s) => {
    if (s.end) { ultaState = null; ultaShown = {}; ultaLastSeen = null; ultaWinDone = false; $('.ultamodal')?.remove(); toast('🐍 Ular tangga ditutup'); return; }
    const fresh = !ultaState && s.turn !== me.user.id;
    ultaState = s;
    if (fresh) { ding('game'); navigator.vibrate?.(150); toast('🐍 Dia ngajak main Ular Tangga!'); }
    ultaOpen();
  });
  socket.on('rand:result', ({ result, from, label, tool }) => {
    randShow(tool, result, from, label);
  });
function randShow(tool, result, from, label) {
  const el = document.createElement('div'); el.className = 'nobarOv';
  const head = `<b>🎲 ${esc(from)} ${esc(label || 'ngacak')}</b>`;
  const tail = `<img class="nobmasc" src="${mascotFor(me.user, 'wave')}" alt=""><i>hasil sama di dua HP — fair!</i>`;
  document.body.appendChild(el);
  const kill = () => { el.dataset.dead = '1'; el.remove(); };
  el.onclick = () => { if (el.dataset.done) kill(); };
  const settle = (html, ms) => setTimeout(() => {
    if (el.dataset.dead) return;
    el.querySelector('.nobx').innerHTML = head + html + tail;
    el.dataset.done = '1';
    fxPop(el.querySelector('.nbfinal'));
    ding(); navigator.vibrate?.([150, 80, 150]);
    setTimeout(kill, 3600);
  }, ms);

  if (tool === 'coin') {
    const angka = /ANGKA/.test(result);
    el.innerHTML = `<div class="nobx">${head}
      <div class="coinstage"><div class="coin3d" id="rcoin"><div class="rcface front">🔢</div><div class="rcface back">🦅</div></div></div>
      <span class="nbn nbsub">muter…</span></div>`;
    const coin = el.querySelector('#rcoin');
    if (G) {
      // flip cepat 5x lalu mendarat di sisi hasil — ease out bikin melambat natural
      G.fromTo(coin, { rotationY: 0, y: -40 }, { rotationY: angka ? 1800 : 1980, y: 0, duration: 1.6, ease: 'power3.out' });
    }
    settle(`<span class="nbn nbfinal nbig">${esc(result)}</span>`, 1750);
  } else if (tool === 'dice') {
    el.innerHTML = `<div class="nobx">${head}
      <div class="rdice" id="rdice">🎲</div>
      <span class="nbn nbsub">guling-guling…</span></div>`;
    const d = el.querySelector('#rdice');
    const FACES = ['⚀','⚁','⚂','⚃','⚄','⚅'];
    let fi = 0;
    const cyc = setInterval(() => {
      if (el.dataset.dead) return clearInterval(cyc);
      d.textContent = FACES[fi++ % 6];
    }, 75);
    if (G) G.fromTo(d, { rotation: -25, scale: .7 }, { rotation: 25, scale: 1.1, duration: .18, yoyo: true, repeat: 7, ease: 'sine.inOut' });
    setTimeout(() => clearInterval(cyc), 1000);
    settle(`<span class="nbn nbfinal nhuge">${esc(result)}</span>`, 1150);
  } else if (tool === 'dspin') {
    const IDEAS = ['🍜 makan malam bareng','🎬 nonton film bareng','🛵 jalan sore','☕ ngopi cantik','🧋 hunting boba','🍳 masak bareng','🎮 main game bareng','🌅 liat sunset','🛍️ jalan mall','🎤 karaokean','📸 photobox date','🍦 es krim date','🎡 pasar malam','🧺 piknik','🌃 night ride','🍢 angkringan','🍕 pizza night'];
    el.innerHTML = `<div class="nobx">${head}
      <div class="rslot"><span id="rslotxt">❓</span></div>
      <span class="nbn nbsub">roda muter…</span></div>`;
    const txt = el.querySelector('#rslotxt');
    let si = 0;
    const cyc = setInterval(() => {
      if (el.dataset.dead) return clearInterval(cyc);
      txt.textContent = IDEAS[si++ % IDEAS.length];
    }, 65);
    setTimeout(() => clearInterval(cyc), 1300);
    settle(`<span class="nbn nbfinal nmed">${esc(result)}</span>`, 1450);
  } else {
    el.innerHTML = `<div class="nobx">${head}<span class="nbn" style="font-size:44px">${esc(result)}</span>${tail}</div>`;
    el.dataset.done = '1';
    ding(); navigator.vibrate?.([150, 80, 150]);
    setTimeout(kill, 4000);
  }
}
  socket.on('tod:card', ({ mode, text, from }) => {
    ding(); navigator.vibrate?.(200);
    const el = $('#todState');
    if (el) {
      el.style.display = '';
      el.innerHTML = `<b>${mode === 'dare' ? '😈 DARE' : '😇 TRUTH'}</b><span>${esc(text)}</span><i>dari ${esc(from)}</i>`;
    }
    toast(`${mode === 'dare' ? '😈 Dare' : '😇 Truth'} dari ${from}!`, 4000);
  });
  socket.on('partner:mood', ({ mood, uid }) => {
    if (uid === me.user.id) return;
    me.partner.mood = mood;
    const pn = $('.pname');
    if (pn) pn.innerHTML = `${esc(pname())}${mood ? ' ' + esc(mood) : ''} <span id="dot" class="sdot ${partnerOnline ? 'on' : 'off'}"></span><span id="pbatt">${$('#pbatt')?.textContent || ''}</span><span id="together" class="tbadge" style="display:${together() ? '' : 'none'}">💚 bareng</span>`;

    toast(`${pname()} lagi ${mood}`);
    // mood sedih/lelah → tawaran peluk satu tap
    if (['🥺', '😤', '🤒'].includes(mood)) {
      const mp = document.createElement('div'); mp.className = 'moodprompt card';
      mp.innerHTML = `<span>${esc(pname())} lagi ${esc(mood)}</span><button id="mpHug" class="mini">🤗 Peluk dia</button><button id="mpNo" class="mini">✕</button>`;
      document.body.appendChild(mp);
      setTimeout(() => mp.remove(), 25000);
      mp.querySelector('#mpHug').onclick = () => { socket.emit('care:send', { kind: 'peluk' }); toast(`Peluk terkirim ke ${pname()} 🤗`); mp.remove(); };
      mp.querySelector('#mpNo').onclick = () => mp.remove();
    }
  });
  // badge notif refresh di SEMUA event pasangan (kecuali yang high-freq / bukan feed)
  socket.onAny(ev => { if (!/^(connect|disconnect|location|partner:battery|partner:status|partner:typing|touch:|focus:go)/.test(ev)) bumpNotif(); });
  // dia reset data → device ini ikut refresh biar nggak nampilin data hantu
  socket.on('data:reset', d => {
    toast(`🧹 ${esc(d?.by || 'Dia')} reset ${d?.cats?.includes('ai') || d?.cats?.length >= 12 ? 'semua data' : (d?.cats || []).join(', ')} — me-refresh…`, 2500);
    setTimeout(() => location.reload(), 2600);
  });
  // geofence — dia sampai di salah satu pin kalian
  socket.on('partner:geo', d => { toast(`📍 ${esc(d?.name || 'Dia')} sampai ${esc(d?.pin || 'tempat kalian')} 🏠`); ding('pin'); });
  // love meter — dia update kadar kangennya live
  socket.on('partner:love', d => {
    ding('miss');
    toast(`💗 ${esc(d?.name || 'Dia')} kangen kamu ${d?.value ?? '?'}% hari ini`, 4000);
    if (currentTab === 'home') renderHome($('#view'));
  });
}

let suitMyPick = null, suitWaiting = false;
let actx = null;
// bunyi notif — motif beda per event biar kerasa "mana yang dateng"
function ding(kind = 'chat') {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const t = actx.currentTime;
    const MOTIF = {
      chat:   [[880, 0], [1174.7, .1]],
      miss:   [[523.3, 0], [659.3, .13], [784, .26], [1046.5, .4]],
      letter: [[1046.5, 0], [783.9, .15], [987.8, .3]],
      win:    [[659.3, 0], [784, .1], [1046.5, .22], [1318.5, .36]],
      care:   [[987.8, 0], [880, .14]],
      game:   [[784, 0], [987.8, .11], [1174.7, .22]],
      pin:    [[659.3, 0], [987.8, .12]],
      stk:    [[698.5, 0], [1046.5, .07], [1396.9, .15]],
    };
    const VOL = isSleepy() ? 0.35 : 1; // mode tidur — nada pelan
    (MOTIF[kind] || MOTIF.chat).forEach(([f, at]) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = f; o.type = 'sine';
      g.gain.setValueAtTime(0.0001, t + at);
      g.gain.exponentialRampToValueAtTime(0.2 * VOL, t + at + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.55);
      o.connect(g).connect(actx.destination);
      o.start(t + at); o.stop(t + at + 0.6);
    });
  } catch {}
}

// ---------- GSAP polish layer (semua di-guard biar aman tanpa gsap) ----------
const G = window.gsap;
function fxCards(v) {
  if (!G || !v) return;
  const els = v.querySelectorAll('.hcard,.playbox,.msect,.item,.hchip,.statcell,.expchip,.league,.randbtn,.garden,.pcard,.mfold,.settings,.geocard,.locpanel,.mascot,.sbtn');
  if (!els.length) return;
  G.fromTo(els, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .5, stagger: .04, ease: 'power3.out', clearProps: 'opacity,transform', overwrite: 'auto' });
}
function fxNum(el, to, fmt = v => Math.round(v)) {
  if (!G || !el) return;
  const o = { v: 0 };
  G.to(o, { v: to, duration: .9, ease: 'power2.out', onUpdate: () => el.textContent = fmt(o.v) });
}
function fxPop(el, big = false) {
  if (!G || !el) return;
  G.fromTo(el, { scale: big ? .82 : .92, opacity: 0 }, { scale: 1, opacity: 1, duration: .5, ease: 'back.out(1.7)', clearProps: 'all' });
}
// modal auto-pop tiap ada .wmodal masuk DOM
if (G) new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
  if (n.nodeType === 1 && n.classList?.contains('wmodal')) {
    if (n.classList.contains('chatpage')) {
      G.fromTo(n.firstElementChild, { x: '100%' }, { x: 0, duration: .38, ease: 'power3.out', clearProps: 'all' });
      return;
    }
    G.fromTo(n, { opacity: 0 }, { opacity: 1, duration: .28 });
    const c = n.firstElementChild; if (c) fxPop(c, true);
  }
}))).observe(document.body, { childList: true });

function heartRain(n) {
  if (G) {
    for (let i = 0; i < n; i++) {
      const h = document.createElement('div');
      const hsz = Math.round(14 + Math.random() * 26);
      h.innerHTML = '<img src="/pixel/prop-heart.png" alt="" style="width:100%;height:100%;image-rendering:pixelated;display:block">';
      h.style.cssText = 'position:fixed;top:-44px;left:' + (Math.random() * 100) + 'vw;width:' + hsz + 'px;height:' + hsz + 'px;z-index:99999;pointer-events:none;filter:drop-shadow(0 2px 6px rgba(230,80,140,.4))';
      document.body.appendChild(h);
      G.to(h, { y: innerHeight + 90, x: '+=' + (Math.random() * 90 - 45), rotation: Math.random() * 100 - 50, duration: 2.3 + Math.random() * 1.7, delay: Math.random() * .8, ease: 'power1.in', onComplete: () => h.remove() });
      G.to(h, { opacity: 0, duration: .7, delay: 1.9 + Math.random() * 1.4 });
    }
    return;
  }
  for (let i = 0; i < n; i++) {
    const h = document.createElement('div');
    h.className = 'heartfall';
    const hsz = Math.round(14 + Math.random() * 26);
    h.innerHTML = '<img src="/pixel/prop-heart.png" alt="" style="width:100%;height:100%;image-rendering:pixelated;display:block">';
    h.style.left = Math.random() * 100 + 'vw';
    h.style.animationDelay = Math.random() * 1.2 + 's';
    h.style.width = hsz + 'px'; h.style.height = hsz + 'px';
    document.body.appendChild(h);
    setTimeout(() => h.remove(), 4500);
  }
}

const nextSchedText = () => {
  const n = schedCache.find(s => s.start_time > Date.now() - 60000);
  if (!n) return null;
  const t = new Date(n.start_time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  return `⏰ ${t} ${n.title.slice(0, 14)}`;
};
async function refreshMissStat() {
  const s = await api('/miss/stats');
  const el = $('#daystat');
  if (!el) return;
  const nxt = nextSchedText();
  el.textContent = `💕 hari ke-${daysTogether()}${nxt ? ' · ' + nxt : ''}`;
}

// ---------- KANGEN ----------
function missTap() {
  if (!socket?.connected) { toast('Belum terhubung ke server'); return; }
  tapCount = Math.min(tapCount + 1, 5);
  const tn = $('#tapN'); if (tn) tn.textContent = '×' + tapCount;
  const mb = $('#missBig');
  if (mb && G) G.fromTo(mb, { scale: .88 }, { scale: 1, duration: .55, ease: 'elastic.out(1.1,.38)', clearProps: 'transform' });
  if (mb) {
    const rp = document.createElement('span'); rp.className = 'ripple';
    mb.appendChild(rp); setTimeout(() => rp.remove(), 750);
    const hearts = ['💗','💕','💖','❤️'];
    for (let i = 0; i < Math.min(tapCount + 1, 4); i++) {
      const h = document.createElement('span'); h.className = 'miniheart';
      h.textContent = hearts[i % 4];
      h.style.setProperty('--x', (Math.random() * 76 - 38) + 'px');
      h.style.setProperty('--r', (Math.random() * 50 - 25) + 'deg');
      h.style.animationDelay = (i * 45) + 'ms';
      mb.appendChild(h); setTimeout(() => h.remove(), 1200);
    }
  }
  navigator.vibrate?.(40);
  clearTimeout(tapTimer);
  tapTimer = setTimeout(() => { socket.emit('miss:send', { pattern: tapCount }); tapCount = 0; const t2 = $('#tapN'); if (t2) t2.textContent = ''; loadMissTab(); }, 1200);
}

async function loadMissTab() {
  const [s, hist, suit] = await Promise.all([api('/miss/stats'), api('/miss/history'), api('/suit/stats')]);
  const sc = $('#suitScore');
  if (sc && suit) { const g = suit.suit; sc.textContent = g ? `skor: kamu ${g.w} · ${pname()} ${g.l}${g.d ? ' · seri ' + g.d : ''}` : ''; }
  const st = $('#missStats');
  if (st) {
    const z = n => n ? '' : ' class="zero"';
    const tot = (s.sent || 0) + (s.received || 0);
    st.innerHTML = `<div class="mstat"><b${z(s.sent||0)}>${s.sent || 0}</b><span>kamu kirim</span></div>
    <div class="mstat"><b${z(s.received||0)}>${s.received || 0}</b><span>dia kirim</span></div>
    <div class="mstat"><b${z(tot)}>${tot}</b><span>minggu ini</span></div>`;
  }
  const hh = $('#missHist');
  if (hh) hh.innerHTML = hist.length ? hist.slice(0, 30).map(e => {
    const isMe = e.from_user === me.user.id;
    return `<div class="histrow"><span class="hwho">${isMe ? 'Kamu' : esc(e.from_name || '?')}</span><span class="hpat">${'💓'.repeat(e.pattern)}</span><span class="hwhen">${agoText(e.ts)}</span></div>`;
  }).join('') : '<p class="muted">Belum ada riwayat — kirim 💓 pertama ke pasanganmu.</p>';
}

// ---------- GEO + BATTERY ----------
let geoState = 'off'; // off | on | denied | unsupported | paused
let geoOff = localStorage.cw_geo_off === '1', geoWatch = null;
function toggleGeo() {
  geoOff = !geoOff;
  if (geoOff) {
    localStorage.cw_geo_off = '1';
    if (geoWatch != null) navigator.geolocation.clearWatch(geoWatch);
    geoWatch = null; geoState = 'paused';
    toast('📍 Share lokasi dimatikan — hemat baterai');
  } else {
    delete localStorage.cw_geo_off;
    geoState = 'off'; startGeo();
    toast('📍 Share lokasi aktif lagi');
  }
  renderGeoCard();
}
function startGeo() {
  if (geoOff) { geoState = 'paused'; renderGeoCard(); return; }
  if (!navigator.geolocation) { geoState = 'unsupported'; return; }
  navigator.permissions?.query({ name: 'geolocation' }).then(p => {
    if (p.state === 'denied') geoState = 'denied';
    p.onchange = () => { if (p.state === 'denied') { geoState = 'denied'; renderGeoCard(); } };
  }).catch(() => {});
  geoWatch = navigator.geolocation.watchPosition(p => {
    geoState = 'on'; renderGeoCard();
    myLoc = { lat: p.coords.latitude, lng: p.coords.longitude };
    socket?.emit('location:update', myLoc);
    geoCheck();
    if (map) {
      if (!markers.me) { markers.me = L.marker([myLoc.lat, myLoc.lng], { icon: mkPin(me.user, '#4fd8c0', avMarker(me.user)) }).addTo(map); map.setView([myLoc.lat, myLoc.lng], 15); }
      else markers.me.setLatLng([myLoc.lat, myLoc.lng]);
    }
    fitBoth(); updateTogether();
  }, e => { if (e.code === 1) { geoState = 'denied'; renderGeoCard(); } }, { enableHighAccuracy: true, maximumAge: 30000 });
}

// geofence halus — masuk radius pin → server kabarin dia "kamu sampai X"
let pinsCache = null, pinsTs = 0; const geoInside = new Set();
async function geoCheck() {
  if (!myLoc || typeof L === 'undefined' || !me?.pair) return;
  if (!pinsCache || Date.now() - pinsTs > 300000) { pinsCache = await api('/pins').catch(() => []); pinsTs = Date.now(); }
  (pinsCache || []).forEach(p => {
    if (p.lat == null) return;
    const d = L.latLng(myLoc.lat, myLoc.lng).distanceTo([p.lat, p.lng]);
    if (d < 300 && !geoInside.has(p.id)) { geoInside.add(p.id); socket?.emit('geo:enter', { pin: p.name }); }
    else if (d > 800 && geoInside.has(p.id)) geoInside.delete(p.id);
  });
}

function askGeo() {
  navigator.geolocation?.getCurrentPosition(() => { geoState = 'on'; renderGeoCard(); },
    e => { if (e.code === 1) { geoState = 'denied'; renderGeoCard(); toast('Izin masih ditolak — aktifkan di pengaturan browser'); } },
    { enableHighAccuracy: true });
}

function renderGeoCard() {
  const c = $('#geoCard'); if (!c) return;
  if (geoState === 'on') { c.style.display = 'none'; return; }
  c.style.display = '';
  c.innerHTML = geoState === 'denied'
    ? `📍 <b>Lokasi ditolak</b><span>Aktifkan di ikon 🔒 di address bar browser</span>`
    : geoState === 'paused'
    ? `📍 <b>Share lokasi mati</b><span>Dia nggak lihat posisimu sekarang</span><button id="geoGo" class="mini">Nyalakan lagi</button>`
    : `📍 <b>Lokasi belum aktif</b><span>Biar ${esc(pname())} bisa lihat posisimu live</span><button id="geoGo" class="mini">Aktifkan lokasi</button>`;
  const g = $('#geoGo'); if (g) g.onclick = askGeo;
}

async function shareBattery() {
  try { const b = await navigator.getBattery(); const send = () => socket?.emit('battery:update', { level: Math.round(b.level * 100) }); send(); b.onlevelchange = send; } catch {}
}

function updatePartnerMarkers(l) {
  if (map) {
    if (!markers.p) markers.p = L.marker([l.lat, l.lng], { icon: mkPin(me.partner, '#5cc8ff', avMarker(me.partner)) }).addTo(map);
    else markers.p.setLatLng([l.lat, l.lng]);
  }
  fitBoth();
  const lb = $('#locpanel');
  if (lb) lb.innerHTML = `<img class="locmasc" src="${mascotFor(me.partner, 'wave')}" alt="">${avHtml(me.partner)}
    <div class="locinfo"><b>${esc(pname())}</b><span id="plocname" class="locname">…</span><span>${distText() ? distText() + ' · ' : ''}${agoText(l.ts)}</span></div>
    <button id="locCenter" class="iconbtn" aria-label="pusatkan peta">${icn('target')}</button>`;
  placeName(l.lat, l.lng).then(n => { const e = $('#plocname'); if (e && n) e.textContent = '📍 ' + n; else if (e) e.textContent = ''; });
  const lc = $('#locCenter');
  if (lc) lc.onclick = () => map?.fitBounds(L.latLngBounds(markers.me?.getLatLng() || [l.lat, l.lng], markers.p?.getLatLng() || [l.lat, l.lng]).pad(0.3));
}

let mapUserMoved = false;
function fitBoth() {
  if (mapUserMoved) return;
  if (!map || !markers.me || !markers.p) return;
  map.fitBounds(L.latLngBounds(markers.me.getLatLng(), markers.p.getLatLng()).pad(0.3));
  linkLine?.remove(); midMark?.remove();
  const a = markers.me.getLatLng(), b = markers.p.getLatLng();
  linkLine = L.polyline([a, b], { color: '#ff7fb0', weight: 3, opacity: .9, dashArray: '1 12', lineCap: 'round', className: 'loveline' }).addTo(map);
  midMark = L.marker([(a.lat + b.lat) / 2, (a.lng + b.lng) / 2], { icon: L.divIcon({ html: '<div class="lovefloat">💕</div>', iconSize: [22, 22], iconAnchor: [11, 11], className: '' }), interactive: false }).addTo(map);
}

// ---------- NOTIF BELL — aktivitas terbaru dari dia ----------
let notifRead = +localStorage.cw_notif_read || 0, notifCache = [], notifT = null;
async function refreshNotif() {
  if (!me?.pair) return;
  const f = await api('/feed');
  if (!Array.isArray(f)) return;
  notifCache = f;
  const n = f.filter(x => !x.mine && x.ts > notifRead).length;
  const b = $('#nbadge'); if (b) { b.textContent = n > 9 ? '9+' : n; b.style.display = n ? 'flex' : 'none'; }
}
const bumpNotif = () => { clearTimeout(notifT); notifT = setTimeout(refreshNotif, 1200); };
const NICO = { chat: '💬', miss: '💓', note: '📝', photo: '📸', mem: '🖼️', sched: '📅', habit: '🎯', bucket: '🌟', letter: '💌', voice: '🎤', pin: '📌', exp: '💰', sav: '🏦', game: '🎮', quiz: '💘', mood: '😊', goal: '🎯', capsule: '🎁' };
// notif type → tab tujuan pas diklik
const NGO = { chat: 'chat', miss: 'miss', game: 'miss', quiz: 'miss', sched: 'sched', habit: 'sched', exp: 'uang', sav: 'uang', goal: 'uang', pin: 'map', mood: 'home', letter: 'kita', capsule: 'kita', voice: 'kita', photo: 'kita', mem: 'kita', note: 'kita', bucket: 'kita' };
async function openNotif() {
  if ($('.notifpanel')) { $('.notifpanel').remove(); return; }
  await refreshNotif();
  const el = document.createElement('div'); el.className = 'notifpanel';
  el.innerHTML = `<div class="nphd"><b>🔔 Notifikasi</b><span>tap buat buka</span></div>
    <div class="nplist">${notifCache.length ? notifCache.map(x => `
      <div class="npitem ${x.mine ? 'mine' : ''} ${!x.mine && x.ts > notifRead ? 'new' : ''}" data-go="${NGO[x.type] || 'home'}"><i>${NICO[x.type] || '✨'}</i><div><span>${esc(x.text)}</span><em>${esc(x.who || '')} · ${agoText(x.ts)}</em></div><b class="npchev">›</b></div>`).join('')
      : '<div class="npempty">belum ada notif — kabar dari dia muncul di sini 💜</div>'}</div>`;
  document.body.appendChild(el);
  el.querySelectorAll('.npitem').forEach(it => it.onclick = () => { el.remove(); goTab(it.dataset.go || 'home'); });
  notifRead = Date.now(); localStorage.cw_notif_read = notifRead;
  const bd = $('#nbadge'); if (bd) bd.style.display = 'none';
  setTimeout(() => document.addEventListener('click', function c(e) {
    if (!el.contains(e.target) && !e.target.closest('#nbell')) { el.remove(); document.removeEventListener('click', c); }
  }), 10);
}

// ---------- TABS ----------
// hearts burst — overlay hati beterbangan bentar (selebrasi online/dsb)
function heartsBurst() {
  const el = document.createElement('div'); el.className = 'hburst';
  el.innerHTML = Array.from({ length: 14 }, (_, i) => `<i style="--x:${(Math.random() * 90 - 45).toFixed(0)}vw;--d:${(Math.random() * .7).toFixed(2)}s;--s:${(0.7 + Math.random() * 0.9).toFixed(2)}">${['💕','💗','🩷','💜','❤️'][i % 5]}</i>`).join('');
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}
const TAB_ORDER = ['home', 'chat', 'map', 'sched', 'uang', 'miss', 'ai', 'kita'];
const tabDirection = (next) => {
  const from = TAB_ORDER.indexOf(currentTab), to = TAB_ORDER.indexOf(next);
  if (from < 0 || to < 0 || from === to) return null;
  return to > from ? 'forward' : 'backward';
};
function goTab(t) {
  document.querySelectorAll('nav button,.dw-item').forEach(x => x.classList.toggle('on', x.dataset.t === t));
  if (t === 'chat') document.querySelectorAll('[data-t="chat"]').forEach(x => x.classList.remove('unread'));
  show(t);
}
function show(tab) {
  const vt = document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let updated = false;
  const update = () => { updated = true; _showTab(tab, true); };
  if (vt) {
    const dir = tabDirection(tab);
    let tr = null;
    try {
      tr = dir ? document.startViewTransition({ update, types: [dir] }) : document.startViewTransition(update);
    } catch {
      try { tr = document.startViewTransition(update); } catch {}
    }
    if (tr) {
      tr.updateCallbackDone?.catch(() => {});
      tr.ready?.catch(() => {});
      tr.finished?.catch(() => {});
    } else if (!updated) update();
  } else _showTab(tab);
  requestAnimationFrame(() => fxCards($('#view')));
}
function _showTab(tab, skipFx) {
  currentTab = tab;
  if (tab !== 'ai' && liveMode !== 'off') exitLive();
  try { vAudio?.pause(); vAudio = null; } catch {}
  try { map?.remove(); } catch {}
  map = null; delete markers.me; delete markers.p; trailLine = null; linkLine = null; midMark = null;
  const v = $('#view');
  if (!skipFx) { v.classList.remove('vfade'); void v.offsetWidth; v.classList.add('vfade'); clearTimeout(v._vt); v._vt = setTimeout(() => v.classList.remove('vfade'), 750); }
  if (tab === 'home') return renderHome(v);
  if (tab === 'chat') return renderChatTab(v);
  if (tab === 'map') {
    v.innerHTML = `<div id="map"></div><div class="locpanel" id="locpanel"><img class="locmasc" src="${mascotFor(me.partner, 'phone')}" alt="">${avHtml(me.partner)}<div class="locinfo"><b>${esc(pname())}</b><span>menunggu lokasi…</span></div></div><div class="mapstrips"><div class="strip-top"><div class="wxstrip" id="wxstrip"></div><div class="mapbtns"><button id="pinBtn" class="geotgl" title="Pin tempat favorit di sini" aria-label="pin tempat favorit">${icn('plus')}</button><button id="geoTgl" class="geotgl ${geoOff ? 'off' : ''}" title="Share lokasi" aria-label="share lokasi">${icn('pin')}</button></div></div><div class="prstrip" id="prstrip"></div><div class="geocard" id="geoCard" style="display:none"></div></div><div class="pinchips" id="pinChips"></div>`;
    $('#geoTgl').onclick = () => { toggleGeo(); show('map'); };
    $('#pinBtn').onclick = async () => {
      if (!myLoc) return toast('Lokasimu belum ada — nyalakan GPS dulu');
      const name = prompt('Nama tempat ini? (misal: first date kita 💕)');
      if (!name?.trim()) return;
      const r = await api('/pin', { method: 'POST', body: { name: name.trim(), lat: myLoc.lat, lng: myLoc.lng } });
      toast(r.ok ? `📌 "${name.trim()}" disimpan di peta kalian!` : 'gagal simpan');
      loadPins();
    };
    initMap(); renderGeoCard(); return;
  }
  if (tab === 'uang') {
    const bulan = new Date().toLocaleDateString('id-ID', { month: 'long' });
    v.innerHTML = `<div class="list">
      <div class="hcard ucard">
        <img class="uangart" src="${mascotFor(me.user, 'cal')}" alt="">
        <div class="hlabel"><em class="ic">${icn('bank')}</em> Tabungan bersama <span class="hsub">— pot bareng, buat target kalian</span></div>
        <div class="savtop" id="savTop"><div class="skl" style="width:45%;height:28px;margin:4px auto 8px"></div><div class="skl" style="width:80%;margin:0 auto"></div></div>
        <div id="goalBox"></div>
        <div id="goalForm" style="display:none"><div class="hqin"><input id="goalName" placeholder="target buat apa? (date, jalan-jalan)" maxlength="60"><input id="goalAmt" type="number" inputmode="numeric" placeholder="Rp target" style="max-width:110px"></div>
        <button id="goalSet" class="mini" style="margin-top:8px;width:100%">${icn('target', 'inline')}Pasang target</button></div>
        <div class="hqin" style="margin-top:10px"><input id="savAmt" type="number" inputmode="numeric" placeholder="Rp jumlah" min="1" max="999999999"></div>
        <div class="hqin" style="gap:8px">
          <button id="savInBtn" class="mini" style="flex:1">${icn('bank', 'inline')}Nabung</button>
          <button id="savOutBtn" class="mini ghost" style="flex:1">${icn('download', 'inline')}Ambil</button>
        </div>
        <div id="savList" style="margin-top:6px"></div>
      </div>
      <div class="hcard">
        <div class="hlabel"><em class="ic">${icn('money')}</em> Uang harian <span class="hsub">— masuk/keluar ${bulan} (pribadi, keliatan siapa catat)</span></div>
        <div class="expsum" id="expSum"><div class="skl" style="width:32%;height:38px"></div><div class="skl" style="width:32%;height:38px"></div><div class="skl" style="width:32%;height:38px"></div></div>
        <div id="perSum" style="margin-top:8px"></div>
        <div class="hqin" style="margin-top:10px"><input id="expAmt" type="number" inputmode="numeric" placeholder="Rp jumlah" min="1" max="999999999"></div>
        <input id="expNote" placeholder="buat apa? (makan, jajan, bensin)" maxlength="80">
        <div class="hqin" style="gap:8px;margin-top:8px">
          <button id="expInBtn" class="mini" style="flex:1">${icn('plus', 'inline')} Pemasukan</button>
          <button id="expOutBtn" class="mini ghost" style="flex:1">${icn('minus', 'inline')} Pengeluaran</button>
        </div>
      </div>
      <div class="msect"><b><em class="ic">${icn('receipt')}</em> Riwayat ${bulan}</b><div id="expList"><div class="skl" style="margin:8px 0"></div><div class="skl" style="margin:8px 0;width:88%"></div><div class="skl" style="margin:8px 0;width:70%"></div></div></div>
    </div>`;
    const rp = (n) => 'Rp ' + Math.round(n).toLocaleString('id-ID');
    const row = (e) => `<div class="exprow">
      <span class="expk ${e.kind}">${e.kind === 'in' ? '＋' : '−'}</span>
      <div class="expinfo"><b>${esc(e.note || (e.pot === 'saving' ? (e.kind === 'in' ? 'nabung' : 'ambil') : 'tanpa catatan'))}</b><span>${e.mine ? 'kamu' : esc(e.by_name)} · ${agoText(e.ts)}</span></div>
      <b class="expamt ${e.kind}">${rp(e.amount)}</b>
      ${e.mine ? `<b class="hdel expdel" data-id="${e.id}">×</b>` : ''}</div>`;
    const loadExp = async () => {
      const d = await api('/expenses').catch(() => null); if (!d) return;
      const savEl = $('#savTop'), sumEl = $('#expSum'), perEl = $('#perSum'), goalEl = $('#goalBox'), gf = $('#goalForm'), slEl = $('#savList'), listEl = $('#expList');
      if (!sumEl || !sumEl.isConnected) return;
      const s = d.daily || {}, sv = d.saving || {};
      savEl.innerHTML = `<div class="savbal" id="savBalN">Rp 0</div>
        <div class="savsplit"><span><img class="txtheart" src="/doodle-heart.png" alt=""> kamu nabung <b>${rp(sv.me || 0)}</b></span><span><img class="txtheart" src="/doodle-heart.png" alt=""> ${esc(pname())} nabung <b>${rp(sv.them || 0)}</b></span></div>`;
      fxNum($('#savBalN'), sv.balance || 0, v => rp(Math.round(v)));
      const rpK = n => 'Rp ' + (n >= 1e6 ? (+(n / 1e6).toFixed(1)) + 'jt' : n >= 1e3 ? Math.round(n / 1e3) + 'rb' : Math.round(n));
      sumEl.innerHTML = `<div class="expchip in"><em class="ic sm">${icn('plus')}</em><div><b>${rpK(s.in || 0)}</b><i>masuk</i></div></div>
        <div class="expchip out"><em class="ic sm">${icn('minus')}</em><div><b>${rpK(s.out || 0)}</b><i>keluar</i></div></div>
        <div class="expchip bal"><em class="ic sm">${icn('money')}</em><div><b>${rpK(s.balance || 0)}</b><i>sisa</i></div></div>`;
      perEl.innerHTML = `<div class="persplit"><span><img class="txtheart" src="/doodle-heart.png" alt=""> kamu <b class="up">+${rp(s.meIn || 0)}</b> <b class="down">−${rp(s.meOut || 0)}</b></span><span><img class="txtheart" src="/doodle-heart.png" alt=""> ${esc(pname())} <b class="up">+${rp(s.themIn || 0)}</b> <b class="down">−${rp(s.themOut || 0)}</b></span></div>`;
      // target nabung → progress dari saldo tabungan bersama
      if (goalEl && d.goal?.amount) {
        const pct = Math.min(100, Math.round((sv.balance || 0) / d.goal.amount * 100));
        goalEl.innerHTML = `<div class="goalbox"><div class="goaltop"><b>${icn('target', 'inline')}${esc(d.goal.name || 'Target nabung')}</b><span>${rp(sv.balance || 0)} / ${rp(d.goal.amount)} · ${pct}%</span></div>
          <div class="lgbar"><i style="width:${Math.max(0, pct)}%"></i></div>
          ${pct >= 100 ? '<div class="goalhit">🎉 TARGET TERCAPAI! Traktirannya gas 💕</div>' : ''}
          <button id="goalDel" class="mini ghost" style="margin-top:7px;width:100%">${icn('target', 'inline')}ganti target</button></div>`;
        goalEl.querySelector('#goalDel').onclick = async () => { await api('/goal', { method: 'DELETE' }); loadExp(); };
      } else if (goalEl) {
        goalEl.innerHTML = `<button id="goalOpen" class="mini ghost" style="width:100%;margin-top:8px">${icn('target', 'inline')}Pasang target nabung</button>`;
        goalEl.querySelector('#goalOpen').onclick = () => { gf.style.display = ''; goalEl.innerHTML = ''; };
      }
      slEl.innerHTML = (d.slist || []).length ? '<div class="hsub" style="margin:8px 0 2px">mutasi tabungan:</div>' + d.slist.slice(0, 5).map(row).join('') : '';
      slEl.querySelectorAll('.expdel').forEach(b => b.onclick = async () => { await api('/expense/' + b.dataset.id, { method: 'DELETE' }); loadExp(); });
      listEl.innerHTML = (d.list || []).length ? d.list.map(row).join('') : `<div class="uempty"><img src="${mascotFor(me.user, 'phone')}" alt=""><span>belum ada catatan harian bulan ini — catat yuk, biar kebaca bareng</span></div>`;
      listEl.querySelectorAll('.expdel').forEach(b => b.onclick = async () => { await api('/expense/' + b.dataset.id, { method: 'DELETE' }); loadExp(); });
    };
    const post = async (kind, pot, amtEl, noteEl) => {
      const amt = +amtEl.value;
      if (!amt || amt <= 0) return toast('Isi jumlahnya dulu');
      const r = await api('/expense', { method: 'POST', body: { kind, pot, amount: amt, note: noteEl?.value.trim() || '' } });
      if (r.ok) { amtEl.value = ''; if (noteEl) noteEl.value = ''; toast(pot === 'saving' ? (kind === 'in' ? `🏦 ${rp(amt)} masuk tabungan` : `↩︎ ${rp(amt)} diambil`) : (kind === 'in' ? `＋ ${rp(amt)} masuk 💰` : `− ${rp(amt)} keluar`)); loadExp(); }
      else toast(r.error || 'gagal');
    };
    $('#expInBtn').onclick = () => post('in', 'daily', $('#expAmt'), $('#expNote'));
    $('#expOutBtn').onclick = () => post('out', 'daily', $('#expAmt'), $('#expNote'));
    $('#savInBtn').onclick = () => post('in', 'saving', $('#savAmt'), null);
    $('#savOutBtn').onclick = () => post('out', 'saving', $('#savAmt'), null);
    $('#goalSet').onclick = async () => {
      const amt = +$('#goalAmt').value, name = $('#goalName').value.trim();
      if (!amt) return toast('Isi targetnya dulu');
      const r = await api('/goal', { method: 'POST', body: { name, amount: amt } });
      if (r.ok) { toast('🎯 Target dipasang!'); loadExp(); } else toast(r.error || 'gagal');
    };
    loadExp(); return;
  }
  if (tab === 'miss') {
    v.innerHTML = `<div class="misspage">
      <img class="miss-mascot" src="${mascotFor(me.user, 'love')}" alt="">
      <img class="missdood md1" src="/doodle-heart.png" alt=""><img class="missdood md2" src="/doodle-heart.png" alt=""><img class="missdood md3" src="/doodle-heart.png" alt="">
      <button id="missBig"><span class="hb"><svg viewBox="0 0 32 30" fill="none"><path d="M16 28C16 28 2 19.5 2 9.8C2 4.9 5.8 1.5 10 1.5C12.8 1.5 15 3.2 16 5.4C17 3.2 19.2 1.5 22 1.5C26.2 1.5 30 4.9 30 9.8C30 19.5 16 28 16 28Z" fill="url(#hgrad)" stroke="#fff" stroke-width="2.8" stroke-dasharray="4.5 3.2" stroke-linejoin="round"/><defs><linearGradient id="hgrad" x1="2" y1="1.5" x2="30" y2="28"><stop stop-color="#ff8faa"/><stop offset=".55" stop-color="#f2355f"/><stop offset="1" stop-color="#d11748"/></linearGradient></defs></svg></span><span id="tapN"></span></button>
      <div class="muted">tap berkali-kali buat sinyal lebih kuat</div>
      <div class="missstats" id="missStats"></div>
      <div class="msect">
        <button id="touchBtn" class="touchbtn">${icn('hug', 'inline')}Tahan di sini — sentuh bareng</button>
        <div class="muted" id="touchState" style="margin-top:8px;min-height:18px"></div>
      </div>
      <div class="msect"><b><em class="ic">${icn('heart')}</em> Peduli dia</b>
        <div class="caregrid">
          <button class="care" data-k="makan">${icn('food')}<span>Udah makan?</span></button>
          <button class="care" data-k="minum">${icn('drop')}<span>Minum air!</span></button>
          <button class="care" data-k="peluk">${icn('hug')}<span>Peluk virtual</span></button>
          <button class="care" data-k="tidur">${icn('sleep')}<span>Istirahat ya</span></button>
        </div>
      </div>
      <div class="msect"><b><em class="ic">${icn('game')}</em> Main bareng</b>
        <div class="playgrid">
          <div class="playbox"><div class="pbt"><em class="ic">✊</em> Suit</div>
            <div class="suitrow"><button class="suit" data-h="✊"><img class="suitpix" src="/pixel/suit-rock.png" alt="batu"></button><button class="suit" data-h="✋"><img class="suitpix" src="/pixel/suit-paper.png" alt="kertas"></button><button class="suit" data-h="✌️"><img class="suitpix" src="/pixel/suit-scissors.png" alt="gunting"></button></div>
            <div class="muted" id="suitState" style="min-height:16px;font-size:11px"></div>
            <div class="muted" id="suitScore" style="font-size:10px"></div>
          </div>
          <div class="playbox"><div class="pbt"><em class="ic">🎲</em> Truth / Dare</div>
            <div class="todrow"><button class="tod" data-m="truth"><img class="gicon" src="/pixel/game-angel.png" alt="truth"></button><button class="tod" data-m="dare"><img class="gicon" src="/pixel/game-devil.png" alt="dare"></button></div>
            <div id="todState" class="todcard" style="display:none"></div>
          </div>
        </div>
        <div class="playbox" style="margin-top:8px">
          <div class="pbt"><em class="ic"><img class="ichip" src="/pixel/xoxo-o.png" alt=""></em> XOXO</div>
          <div id="tttState" class="hsub" style="min-height:16px;text-align:center"></div>
          <div id="tttBoard" class="tttboard" style="display:none"></div>
          <button id="tttBtn" class="mini ghost" style="width:100%">Ajak main</button>
        </div>
        <div class="playgrid" style="margin-top:8px">
          <div class="playbox"><div class="pbt"><em class="ic icb">⚡</em> Adu cepat</div>
            <div id="tapState" class="hsub" style="min-height:16px;text-align:center">siapa yang tap duluan pas GO!</div>
            <button id="tapBtn" class="mini" style="width:100%">Mulai</button>
            <button id="tapHit" class="taphit" style="display:none">⚡ TAP!</button>
          </div>
          <div class="playbox"><div class="pbt"><em class="ic icp">💞</em> Dua hati</div>
            <div id="matchState" class="hsub" style="min-height:16px;text-align:center">jawab samaan — klop nggak kalian?</div>
            <button id="matchBtn" class="mini" style="width:100%">Mulai</button>
            <div id="matchOpts" class="matchopts" style="display:none"></div>
          </div>
        </div>
        <div class="playgrid" style="margin-top:8px">
          <div class="playbox"><div class="pbt"><em class="ic icv">🃏</em> Memory</div>
            <div id="memState" class="hsub" style="min-height:16px;text-align:center">cari pasangan emoji — bergantian!</div>
            <div id="memBoard" class="memboard" style="display:none"></div>
            <div id="memScore" class="muted" style="font-size:10px;text-align:center;min-height:12px"></div>
            <button id="memBtn" class="mini" style="width:100%">Mulai</button>
          </div>
          <div class="playbox"><div class="pbt"><em class="ic icb">🔢</em> Duel angka</div>
            <div id="dnumState" class="hsub" style="min-height:16px;text-align:center">siapa nebak paling dekat target?</div>
            <div class="hqin" id="dnumRow" style="display:none"><input id="dnumIn" type="number" inputmode="numeric" min="1" max="100" placeholder="1-100"><button id="dnumPick" class="mini">Kirim</button></div>
            <button id="dnumBtn" class="mini" style="width:100%">Mulai</button>
          </div>
        </div>
        <button id="ultaBtn" class="sbtn" style="--c:#ff8fb1;width:100%;margin-top:8px"><em class="ic icp"><img class="ichip" src="/pixel/game-snake.png" alt=""></em><span>Ular Tangga — race ke 100 bareng!</span></button>
        <button id="quizBtn" class="sbtn" style="--c:#f0b93c;width:100%;margin-top:8px"><em class="ic icg">💘</em><span>Quiz "seberapa kenal"</span></button>
        <div class="league" id="league"></div>
        <button id="focusBtn" class="sbtn" style="--c:#4cbd95;width:100%;margin-top:8px"><em class="ic icm">⏱️</em><span>Fokus bareng — timer 25 mnt sinkron</span></button>
      </div>
      <div class="msect"><b><em class="ic icg">${icn('target')}</em> Acak bareng <span class="hsub">— hasil sama di dua HP, nggak bisa curang</span></b>
        <button class="randbtn coinflip" data-t="coin"><svg class="coinface" viewBox="0 0 48 48" width="42" height="42"><defs><linearGradient id="coing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe6a8"/><stop offset=".55" stop-color="#f0b93c"/><stop offset="1" stop-color="#d99a1f"/></linearGradient></defs><circle cx="24" cy="24" r="21" fill="url(#coing)" stroke="#c98a12" stroke-width="2"/><circle cx="24" cy="24" r="15" fill="none" stroke="#fff3cf" stroke-width="2.5" stroke-dasharray="4 5"/><text x="24" y="30.5" text-anchor="middle" font-size="17" font-weight="800" fill="#8a5e00" font-family="Fredoka,sans-serif">L</text></svg><span><b>Lempar koin</b><i>ANGKA atau GAMBAR — biar koin yang mutusin</i></span></button>
        <button class="randbtn coinflip" data-t="dspin" style="margin-top:8px"><span class="coinface coinic">${icn('wheel')}</span><span><b>Date spin</b><i>bingung mau ngapain — roda milihin ide date</i></span></button>
        <button class="randbtn coinflip" data-t="dice" style="margin-top:8px"><span class="coinface coinic">${icn('dice')}</span><span><b>Lempar dadu</b><i>angka 1–6 muncul sama di dua HP</i></span></button>
      </div>
      <div class="msect"><b><em class="ic icp">${icn('send')}</em> Kirim sesuatu</b>
        <div class="sendgrid">
          <button id="vrec" class="sbtn" style="--c:#f37ba8"><em class="ic icp">${icn('mic')}</em><span>Voice</span></button>
          <button id="lwrite" class="sbtn" style="--c:#f0b93c"><em class="ic icg">${icn('write')}</em><span>Surat</span></button>
          <button id="capBtn2" class="sbtn" style="--c:#9d7ff0"><em class="ic icv">${icn('gift')}</em><span>Kado</span></button>
        </div>
        <div class="muted" id="vstate" style="margin-top:8px;min-height:16px"></div>
        <div id="vlist" style="margin-top:6px"></div>
        <div id="llist" style="margin-top:8px"></div>
      </div>
      <details class="msect mfold"><summary>${icn('receipt', 'inline')} Riwayat kangen</summary><div class="histlist" id="missHist"></div></details>
    </div>`;
    $('#missBig').onclick = missTap;
    setupVoice();
    loadVoices();
    $$('.care').forEach(b => b.onclick = () => { socket.emit('care:send', { kind: b.dataset.k }); toast(`Terkirim ke ${pname()} ${b.textContent.trim().slice(0, 2)}`); });
    const tb = $('#touchBtn');
    const tOn = () => { socket.emit('touch:start'); $('#touchState').textContent = `menunggu ${pname()}…`; tb.classList.add('on'); };
    const tOff = () => { socket.emit('touch:end'); tb.classList.remove('on'); setTimeout(() => { const s = $('#touchState'); if (s && s.textContent.startsWith('menunggu')) s.textContent = ''; }, 600); };
    tb.onpointerdown = tOn; tb.onpointerup = tOff; tb.onpointerleave = tOff; tb.onpointercancel = tOff;
    $$('.tod').forEach(b => b.onclick = () => socket.emit('tod:request', { mode: b.dataset.m }));

    $('#focusBtn').onclick = () => { socket.emit('focus:start', { dur: 25 }); toast(`Ngajak ${pname()} fokus bareng ⏱️`); };
    $('#tttBtn').onclick = () => { if (!tttG?.done) { socket.emit('ttt:invite'); $('#tttState').textContent = `nunggu ${pname()} terima… ⏳`; } else socket.emit('ttt:again'); };
    if (tttG) renderTtt(tttG);
    $('#quizBtn').onclick = quizMenu;
    $('#ultaBtn').onclick = () => { socket.emit('ulta:start'); ultaOpen(); };
    // ⚡ adu cepat
    $('#tapBtn').onclick = () => { socket.emit('tap:go'); $('#tapState').textContent = 'siap-siap…'; $('#tapBtn').style.display = 'none'; };
    $('#tapHit').onclick = () => socket.emit('tap:hit');
    if (window._tapG) renderTap(window._tapG);
    // 💞 dua hati
    $('#matchBtn').onclick = () => { socket.emit('match:go'); $('#matchBtn').style.display = 'none'; };
    $('#matchOpts').onclick = e => { const b = e.target.closest('[data-s]'); if (b) { socket.emit('match:pick', { side: b.dataset.s }); $('#matchOpts').style.display = 'none'; $('#matchState').textContent = 'nunggu dia milih… ⏳'; } };
    if (window._matchG) renderMatch(window._matchG);
    // 🃏 memory emoji + 🔢 duel angka
    $('#memBtn').onclick = () => socket.emit('mem:go');
    $('#memBoard').onclick = e => { const c = e.target.closest('.memcell'); if (c && !c.dataset.done && !c.textContent) socket.emit('mem:flip', { cell: +c.dataset.i }); };
    if (window._memG) renderMem(window._memG);
    $('#dnumBtn').onclick = () => socket.emit('dnum:go');
    $('#dnumPick').onclick = () => {
      const n = Math.round(+($('#dnumIn').value || 0));
      if (n >= 1 && n <= 100) { socket.emit('dnum:pick', { n }); $('#dnumRow').style.display = 'none'; $('#dnumState').textContent = 'nunggu dia nebak… ⏳'; }
      else toast('isi angka 1-100 ya');
    };
    $('#dnumIn').onkeydown = e => { if (e.key === 'Enter') $('#dnumPick').click(); };
    if (window._dnumG) renderDnum(window._dnumG);
    $$('.randbtn').forEach(b => b.onclick = () => { socket.emit('rand:go', { tool: b.dataset.t }); toast('Mengacak… 🪙'); });
    // 🏅 LOVE LEAGUE — poin aktivitas bulan ini + tier
    api('/league').then(lg => {
      const el = $('#league'); if (!el || !lg?.me) return;
      const row = (p, mine) => `<div class="lgrow">
        <img class="lglynx" src="${mascotFor(mine ? me.user : me.partner, 'love')}" alt="">
        <span class="lgtier">${p.icon}</span>
        <div class="lginfo"><b>${mine ? 'Kamu' : esc(p.name)}</b><span>${p.tier} · ${p.pts} poin${p.next ? ` · next ${p.next}` : ' · MAX'}</span>
          <div class="lgbar"><i style="width:${p.next ? Math.min(100, Math.round(p.pts / p.next * 100)) : 100}%"></i></div></div>
        <span class="lgpts">${p.pts}</span></div>`;
      const lead = lg.them ? (lg.me.pts > lg.them.pts ? '🔥 kamu unggul — pertahankan!' : lg.me.pts < lg.them.pts ? '😤 dia unggul — kejar!' : '🤝 imbang — gas terus!') : '';
      el.innerHTML = `<div class="hlabel" style="text-align:center;margin-bottom:6px">🏅 LOVE LEAGUE · ${new Date().toLocaleDateString('id-ID', { month: 'long' })}</div>` + row(lg.me, 1) + (lg.them ? row(lg.them, 0) : '') + `<div class="hsub" style="text-align:center;margin-top:6px">${lead}</div>`;
    }).catch(() => {});
    $('#capBtn2').onclick = capsuleMenu;
    $('#lwrite').onclick = letterWrite;
    loadLetters();
    $$('.suit').forEach(b => b.onclick = () => {
      suitMyPick = b.dataset.h;
      $$('.suit').forEach(x => x.classList.toggle('on', x === b));
      socket.emit('suit:pick', { hand: b.dataset.h });
      $('#suitState').textContent = suitWaiting ? '✨' : `kamu pilih ${b.dataset.h} — nunggu ${pname()}…`;
    });
    return loadMissTab();
  }
  if (tab === 'sched') {
    v.innerHTML = `<div class="list">
      <div class="segtoggle"><button id="segList" class="on">${icn('note', 'inline')}List</button><button id="segCal">${icn('cal', 'inline')}Kalender</button></div>
      <div class="hcard" style="gap:9px">
        <div class="hlabel"><em class="ic">${icn('plus')}</em> Jadwal baru</div>
        <input id="st" placeholder="Judul (misal: Call yuk)" maxlength="80">
        <div class="hqin"><input id="stime" type="datetime-local"><select id="srep"><option value="">sekali</option><option value="daily">🔁 harian</option><option value="weekly">🔁 mingguan</option></select></div>
        <button id="sadd">Tambah</button>
        <button id="sics" class="ghost" style="margin-top:4px">${icn('download', 'inline')}Sync ke kalender HP (.ics)</button>
      </div>
      <div id="scal" style="display:none"></div>
      <div id="slist"></div>
      <div class="msect" style="margin-top:14px"><b>${icn('target', 'inline')} Disiplin bareng <span class="hsub">— streak kalau dua-duanya selesai</span></b>
        <div id="habitList"><div class="skl" style="margin:8px 0;height:30px"></div><div class="skl" style="margin:8px 0;height:30px;width:85%"></div></div>
        <div class="hqin"><input id="habIn" placeholder="Habit baru (misal: minum air 💧)" maxlength="60"><button id="habAdd" class="mini" aria-label="tambah habit">${icn('plus')}</button></div>
      </div>
      <div class="msect" style="margin-top:14px"><b>${icn('spark', 'inline')} Bucket list bersama</b>
        <div class="hqin"><input id="bucketIn" placeholder="Impian bareng (misal: nonton aurora)" maxlength="120"><button id="bucketAdd" class="mini" aria-label="tambah impian">${icn('plus')}</button></div>
        <div id="blist"></div></div>
    </div>`;
    const nx = new Date(Date.now() + 3600000);
    $('#stime').min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    $('#stime').value = new Date(nx.getTime() - nx.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    $('#sadd').onclick = addSchedule;
    $('#st').onkeydown = e => { if (e.key === 'Enter') addSchedule(); };
    $('#sics').onclick = async () => {
      const r = await fetch('/api/schedules.ics', { headers: { 'x-token': token } });
      const b = await r.blob(); const a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = 'lynx-jadwal.ics'; a.click();
      URL.revokeObjectURL(a.href); toast('File .ics terunduh — buka buat masukin ke kalender HP 📅');
    };

    $('#segList').onclick = () => { $('#segList').classList.add('on'); $('#segCal').classList.remove('on'); $('#scal').style.display = 'none'; $('#slist').style.display = ''; };
    $('#segCal').onclick = () => { $('#segCal').classList.add('on'); $('#segList').classList.remove('on'); $('#slist').style.display = 'none'; $('#scal').style.display = ''; renderCal(); };
    $('#bucketAdd').onclick = addBucket;
    $('#bucketIn').onkeydown = e => { if (e.key === 'Enter') addBucket(); };
    $('#habAdd').onclick = async () => {
      const t = $('#habIn').value.trim(); if (!t) return;
      const r = await api('/habit', { method: 'POST', body: { name: t } });
      if (r.error) toast(r.error); else { $('#habIn').value = ''; loadHabits(); }
    };
    $('#habIn').onkeydown = e => { if (e.key === 'Enter') $('#habAdd').click(); };
    loadSchedules(); loadBucket(); loadHabits(); return;
  }
  if (tab === 'ai') {
    v.innerHTML = `<div id="chat">
      <div class="aihead"><div class="aiavatar aiart" id="aiprof" style="cursor:pointer"><img src="/robot.png" alt=""></div><div style="cursor:pointer" id="aiprof2"><b>${esc(me.user.ai_name || 'AI')}</b><span>${me.user.ai_name ? 'bestie AI-mu · tap = profil' : 'tap = kasih nama'}</span></div>
      <button id="aiToggle" class="mini">${me.user.ai_enabled ? 'Suara ON' : 'Suara OFF'}</button></div>
      <div class="aistage">
        <div class="alorb idle" id="alorb" role="button" title="Ngobrol">
          <div class="alring r1"></div><div class="alring r2"></div><div class="alring r3"></div>
          <img src="/robot.png" alt="" class="almasc">
          <div class="alwave" id="alwave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
        </div>
        <div class="alstate" id="alstate">ketuk robot buat ngobrol</div>
        <div class="altrans" id="altrans"></div>
        <div class="alreply" id="alreply"></div>
      </div>
      <div id="msgs"></div>
      <div id="chips"><button class="chip">Jadwal hari ini</button><button class="chip">Dia di mana?</button><button class="chip">Cuaca sekarang</button><button class="chip">Lagi kangen nih</button></div>
      <div id="chatform"><input id="cin" placeholder="atau ketik di sini…" maxlength="500" enterkeyhint="send"><button id="csend" aria-label="kirim pesan AI">${icn('send')}</button></div></div>`;
    if (!chatMsgs.length) chatMsgs.push({ role: 'ai', text: `Hai ${me.user.name}! Aku ${aiName()} ✦ ketuk robot di atas buat ngobrol langsung, atau ketik aja.`, ts: Date.now() });
    renderMsgs();
    document.querySelectorAll('#chips .chip').forEach(c => c.onclick = () => { $('#cin').value = c.textContent; sendChat(); });
    $('#csend').onclick = sendChat; $('#cin').onkeydown = e => { if (e.key === 'Enter') sendChat(); };
    $('#aiToggle').onclick = async (e) => {
      me.user.ai_enabled = !me.user.ai_enabled;
      await api('/ai/toggle', { method: 'POST', body: { on: me.user.ai_enabled } });
      e.target.textContent = me.user.ai_enabled ? 'Suara ON' : 'Suara OFF';
      if (!me.user.ai_enabled) { window.speechSynthesis?.cancel(); ttsAudio?.pause(); }
      toast(me.user.ai_enabled ? 'Suara AI aktif' : 'Suara AI dimatikan');
    };
    $('#aiprof').onclick = aiProfile; $('#aiprof2').onclick = aiProfile;
    // orb = mic utama — ketuk buat mulai/ngobrol/interupsi, mesin live yang sama
    $('#alorb').onclick = () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return toast('Browser kamu belum support mic — pakai Chrome ya 🎤');
      if (!me.user.ai_enabled) { me.user.ai_enabled = true; api('/ai/toggle', { method: 'POST', body: { on: true } }); if ($('#aiToggle')) $('#aiToggle').textContent = 'Suara ON'; }
      if (liveMode === 'off') { voiceMode = true; liveListen(); }
      else if (liveMode === 'listening') exitLive();
      else { // thinking/speaking → interupsi, langsung ganti dengerin
        liveTtsQ = []; liveTtsBusy = false;
        try { speechSynthesis?.cancel(); } catch {}
        try { ttsAudio?.pause(); } catch {}
        liveListen();
      }
    };
    // LANGSUNG NGOBROL — masuk tab AI = mic otomatis nyala, nol ketukan.
    // hormati mute (ai_enabled off); kalau izin ditolak, error handler balikin orb ke idle sopan.
    ensureAIRec();
    const _SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (_SR && me.user.ai_enabled && liveMode === 'off') { voiceMode = true; liveListen(); }
    return;
  }
  if (tab === 'kita') return renderKita(v);
}

// ---------- TAB KITA — hubungan & utilitas ----------
function renderKita(v) {
  v.innerHTML = `<div class="list">
    <div class="kitahero">
      <span class="khground gl"></span><span class="khground gr"></span>
      ${me.user.gender && me.partner?.gender ? `
      <img class="khm asc-left" src="${mascotFor(me.user, 'love')}" alt="">
      <div class="khmid">
        <img class="khheart" src="/doodle-heart.png" alt="">
        <div class="khday">${daysTogether()}</div>
        <div class="khlbl">hari bareng ${me.partner ? icn('heart', 'inline') + ' ' + esc(me.partner.name) : ''}</div>
      </div>
      <img class="khm asc-right" src="${mascotFor(me.partner, 'love')}" alt="">` : `
      <img class="khm-single" src="/couple-love.png" alt="">
      <div class="khmid">
        <img class="khheart" src="/doodle-heart.png" alt="">
        <div class="khday">${daysTogether()}</div>
        <div class="khlbl">hari bareng ${me.partner ? icn('heart', 'inline') + ' ' + esc(me.partner.name) : ''}</div>
      </div>`}
      <img class="khdood kd1" src="/doodle-heart.png" alt="">
      <img class="khdood kd2" src="/doodle-heart.png" alt="">
      <img class="khdood kd3" src="/doodle-heart.png" alt="">
    </div>
    <div class="msect"><b><em class="ic">${icn('heart')}</em> Kalian</b>
      <div class="srow"><span><em class="ic">${icn('heart')}</em>Bareng</span><b>hari ke-${daysTogether()}</b></div>
      <div class="srow"><span><em class="ic">${icn('cal')}</em>Sejak</span><b>${new Date(sinceTs()).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</b></div>
      <div class="srow"><span><em class="ic">${icn('gift')}</em>Monthsary</span><b>${nextMonthsary().months} bulan · ${nextMonthsary().days} hari lagi</b></div>
      <div class="hsub" style="margin-top:2px">panggilan sayang buat dia:</div>
      <div class="hqin"><input id="petIn" placeholder="Panggilan sayang buat dia" maxlength="30" value="${esc(me.user.pet_name || '')}"><button id="petBtn" class="mini" aria-label="simpan panggilan sayang">${icn('heart')}</button></div>
      <div class="hsub" style="margin-top:2px">tanggal ketemu berikutnya:</div>
      <div class="hqin"><input id="meetIn" type="date" min="${new Date().toISOString().slice(0, 10)}" value="${me.pair.next_meet ? new Date(me.pair.next_meet).toISOString().slice(0, 10) : ''}"><button id="meetBtn" class="mini" aria-label="simpan tanggal ketemu">${icn('pin')}</button></div>
      <div class="hsub" style="margin-top:2px">lagu kalian:</div>
      <div class="hqin"><input id="songIn" placeholder="Lagu kita" maxlength="60" value="${esc(me.pair.song || '')}"><button id="songBtn" class="mini" aria-label="simpan lagu kalian">${icn('music')}</button></div>
    </div>
    <div class="msect"><b><em class="ic">${icn('radar')}</em> Monitoring dia <span class="hsub">— status &amp; aktivitas terbaru</span></b>
      <div class="monit" id="monit"><div class="skl" style="margin:6px 0"></div><div class="skl" style="margin:6px 0;width:75%"></div></div>
      <div id="monitFeed"><div class="skl" style="margin:8px 0"></div><div class="skl" style="margin:8px 0;width:82%"></div><div class="skl" style="margin:8px 0;width:64%"></div></div>
    </div>
    <div class="msect"><b><em class="ic">${icn('chart')}</em> Statistik kalian</b>
      <div class="statgrid" id="statGrid"><div class="hsub">memuat…</div></div>
    </div>
    <div class="msect"><b><em class="ic icv">${icn('image')}</em> Galeri kalian <span class="hsub">— semua foto &amp; kenangan</span></b>
      <div class="galgrid" id="galGrid"><div class="hsub">memuat…</div></div>
      <div id="galAct" style="margin-top:8px"></div>
    </div>
    <div class="msect"><b><em class="ic">${icn('palette')}</em> Tampilan</b>
      <div class="themrow">${[['', '#a8ddf0', '#7cc44c', 'Siang'], ['night', '#1f2a4e', '#4a5a8a', 'Malam']].map(([t, c1, c2, n]) => `<button class="tswatch ${(document.documentElement.dataset.theme || '') === t ? 'on' : ''}" data-t="${t}"><span class="tsample" style="--sw1:${c1};--sw2:${c2}"></span><i>${n}</i></button>`).join('')}</div>
      <div class="hqin tstudio" style="margin-top:8px">
        <input type="color" id="cAcc" value="${(JSON.parse(localStorage.cw_custom || '{}').acc) || '#8b6fd8'}" title="Warna utama">
        <input type="color" id="cAcc2" value="${(JSON.parse(localStorage.cw_custom || '{}').acc2) || '#5aa7e0'}" title="Warna gradasi">
        <input type="color" id="cBg" value="${(JSON.parse(localStorage.cw_custom || '{}').bg) || '#e6dbfb'}" title="Warna dasar">
        <button id="cApply" class="mini">Terapkan</button>
      </div>
      <div class="hsub" style="margin-top:-4px">↑ racik tema sendiri — warna utama · gradasi · dasar</div>
      <button id="autoNight" class="ghost" style="width:100%;margin-top:8px"></button>
    </div>
    <div class="msect"><b><em class="ic">${icn('lock')}</em> Kotak rahasia</b>
      <div id="secBox"><div class="skl" style="width:55%;height:22px;margin:8px auto"></div></div>
    </div>
    <details class="msect mfold"><summary>${icn('box', 'inline')} Arsip &amp; Lainnya</summary>
      <button id="bakBtn" class="ghost">🔑 Kode cadangan akun</button>
      <div id="bakBox" style="display:none" class="bakbox">
        <div class="hsub">Simpan kode ini baik-baik — kalau ganti HP / data kehapus, masuk pakai kode ini biar akun &amp; pair-mu balik.</div>
        <div class="bakcode" id="bakCode">${localStorage.cw_token || ''}</div>
        <button id="bakCopy" class="mini">📋 Salin kode</button>
      </div>
      <button id="wrapBtn" class="ghost">📊 Rekap bulan ini</button>
      <button id="wrapYr" class="ghost">🗓️ Rekap ${new Date().getFullYear()}</button>
      <button id="exportBtn" class="ghost">⬇️ Export semua data</button>
      <button id="tourBtn" class="ghost">🧭 Tour aplikasi</button>
      <div class="rstbox">
        <div class="hlabel"><em class="ic">🧹</em> Reset data <span class="hsub">— pilih yang mau dihapus permanen</span></div>
        <div class="rstgrid">
          <label><input type="checkbox" class="rstc" value="chat"><span>💬 Chat</span></label>
          <label><input type="checkbox" class="rstc" value="foto"><span>📸 Foto & memori</span></label>
          <label><input type="checkbox" class="rstc" value="surat"><span>💌 Surat & kado</span></label>
          <label><input type="checkbox" class="rstc" value="pin"><span>📌 Pin peta</span></label>
          <label><input type="checkbox" class="rstc" value="uang"><span>💰 Keuangan</span></label>
          <label><input type="checkbox" class="rstc" value="habit"><span>🎯 Habit & jadwal</span></label>
          <label><input type="checkbox" class="rstc" value="game"><span>🎮 Game & quiz</span></label>
          <label><input type="checkbox" class="rstc" value="mood"><span>😊 Mood & kangen</span></label>
          <label><input type="checkbox" class="rstc" value="catatan"><span>📝 Catatan & Q&A</span></label>
          <label><input type="checkbox" class="rstc" value="bucket"><span>🌟 Bucket list</span></label>
          <label><input type="checkbox" class="rstc" value="reaksi"><span>❤️ Reaksi</span></label>
          <label><input type="checkbox" class="rstc" value="ai"><span>🤖 Memori AI</span></label>
          <label><input type="checkbox" class="rstc" value="rahasia"><span>🔒 Kotak rahasia</span></label>
        </div>
        <button id="rstSel" class="ghost">🧹 Hapus yang dipilih</button>
        <button id="rstAll" class="ghost" style="border-color:var(--accent);color:var(--accent)">⚠️ Reset SEMUANYA</button>
      </div>
      ${deferredInstall ? '<button id="install" class="ghost">📲 Install aplikasi</button>' : ''}
      ${!deferredInstall && /iphone|ipad|ipod/i.test(navigator.userAgent) && !navigator.standalone ? '<button id="iosInstall" class="ghost">📲 Cara install di iPhone</button>' : ''}
      <button id="brk" class="ghost" style="border-color:var(--accent);color:var(--accent)">💔 Putus pair</button>
    </details>
    <div class="appcredit">LYNX LIFE <b>by Ryora</b><span>dibuat dengan <img class="txtheart" src="/doodle-heart.png" alt=""> buat kalian berdua</span></div>
  </div>`;
  const q = (s) => v.querySelector(s);
  q('#petBtn').onclick = async () => {
    const t = q('#petIn').value.trim();
    me.user.pet_name = t;
    await api('/profile', { method: 'POST', body: { pet_name: t } });
    const hn = $('.whoinfo .pname'); if (hn) hn.childNodes[0].textContent = pname() + (me.partner.mood ? ' ' + me.partner.mood : '') + ' ';
    toast(t ? `Dia jadi "${t}" 💗` : 'Panggilan dihapus');
  };
  q('#meetBtn').onclick = async () => {
    const dv = q('#meetIn').value; if (!dv) return toast('Pilih tanggal dulu');
    const ts = new Date(dv + 'T12:00:00').getTime();
    await api('/meet', { method: 'POST', body: { ts } });
    me.pair.next_meet = ts; toast('Tanggal ketemu disimpan ✈️');
  };
  q('#songBtn').onclick = async () => {
    const t = q('#songIn').value.trim();
    await api('/song', { method: 'POST', body: { text: t } });
    me.pair.song = t; toast(t ? `🎵 "${t}" — lagu kalian!` : 'Lagu dihapus');
  };
  // 📡 monitoring — status detail dia + feed aktivitas kalian
  (async () => {
    const mon = q('#monit'), feed = q('#monitFeed'); if (!mon || !feed) return;
    const [loc, home] = await Promise.all([api('/partner/location').catch(() => null), api('/home').catch(() => null)]);
    if (!mon.isConnected) return;
    mon.innerHTML = `<div class="srow"><span>Status</span><b>${partnerOnline ? 'online sekarang' : partnerSeen ? 'aktif ' + agoText(partnerSeen) : 'offline'}</b></div>
      ${me.partnerBattery != null ? `<div class="srow"><span>🔋 Baterai HP-nya</span><b>${me.partnerBattery}%</b></div>` : ''}
      ${me.partner.mood ? `<div class="srow"><span>😊 Mood dia</span><b>${esc(me.partner.mood)}</b></div>` : ''}
      ${me.partner.status ? `<div class="srow"><span>💬 Status dia</span><b>${esc(me.partner.status)}</b></div>` : ''}
      ${loc?.lat != null ? `<div class="srow"><span>📍 Terakhir terlihat</span><b style="text-align:right"><span id="monPlace">…</span><br><i style="font-style:normal;font-size:10px;color:var(--dim)">${agoText(loc.ts)}${distText() ? ' · ' + distText() : ''}</i></b></div>` : '<div class="srow"><span>📍 Lokasi</span><b>belum share</b></div>'}`;
    if (loc?.lat != null) placeName(loc.lat, loc.lng).then(n => { const e = document.querySelector('#monPlace'); if (e) e.textContent = n || '?'; });
    feed.innerHTML = (home?.feed || []).length ? `<div class="hlabel" style="margin:8px 0 4px">⚡ Aktivitas kalian</div>` + home.feed.slice(0, 15).map(f => `<div class="feedrow"><span class="fwho ${f.mine ? '' : 'them'}">${esc(f.mine ? 'Kamu' : f.who)}</span><span class="ftxt">${esc(f.text)}</span><span class="fwhen">${agoText(f.ts)}</span></div>`).join('') : '<div class="hsub">belum ada aktivitas</div>';
  })();
  q('.themrow') && v.querySelectorAll('.tswatch').forEach(b => b.onclick = () => {
    localStorage.cw_theme = b.dataset.t;
    applyTheme();
    v.querySelectorAll('.tswatch').forEach(x => x.classList.toggle('on', x === b));
    if (b.dataset.t === 'custom') q('.tstudio')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  // 🎨 theme studio — racik warna sendiri
  q('#cApply') && (q('#cApply').onclick = () => {
    localStorage.cw_custom = JSON.stringify({ acc: q('#cAcc').value, acc2: q('#cAcc2').value, bg: q('#cBg').value });
    localStorage.cw_theme = 'custom';
    applyTheme();
    v.querySelectorAll('.tswatch').forEach(x => x.classList.toggle('on', x.dataset.t === 'custom'));
    toast('Tema custom diterapkan 🎨');
  });
  // 🌙 auto malam — malem 19.00–05.00 tema otomatis Cozy Night
  const autoBtn = q('#autoNight');
  const paintAuto = () => autoBtn.innerHTML = localStorage.cw_themeauto !== '0' ? `${icn('sleep', 'inline')} Auto malam: <b>nyala</b> — jam 19.00–05.00 temanya ganti sendiri` : `${icn('sleep', 'inline')} Auto malam: <b>mati</b>`;
  paintAuto();
  autoBtn.onclick = () => { localStorage.cw_themeauto = localStorage.cw_themeauto === '0' ? '1' : '0'; applyTheme(); paintAuto(); };
  loadSecretBox(v);
  // 🖼️ galeri — media + aktivitas terbaru
  (async () => {
    const grid = q('#galGrid'), act = q('#galAct'); if (!grid) return;
    const g = await api('/gallery').catch(() => null);
    if (!grid.isConnected) return;
    const srcIco = { mem: icn('image', 'inline'), chat: icn('chat', 'inline'), foto: icn('camera', 'inline'), pin: icn('pin', 'inline') };
    const delUrl = { mem: '/memory/', chat: '/msg/', foto: '/photo/', pin: '/pin/' };
    grid.innerHTML = (g?.list || []).length ? g.list.map(m => `<div class="galcell"><img alt="foto chat" src="${esc(m.img)}" loading="lazy" alt=""><span class="galsrc">${srcIco[m.src] || icn('image', 'inline')} ${esc(m.caption || m.by_name || '')}</span>${m.uid === me.user.id ? `<b class="galdel" data-src="${m.src}" data-id="${m.id}">×</b>` : ''}</div>`).join('')
      : `<div class="uempty"><img src="${mascotFor(me.user, 'phone')}" alt=""><span>belum ada foto — kirim foto di chat atau momen di Home</span></div>`;
    grid.querySelectorAll('.galcell img').forEach(im => im.onclick = () => photoViewer(im.src));
    grid.querySelectorAll('.galdel').forEach(b => b.onclick = async (e) => {
      e.stopPropagation();
      const r = await api(delUrl[b.dataset.src] + encodeURIComponent(b.dataset.id), { method: 'DELETE' });
      if (r?.ok !== false) { b.closest('.galcell').remove(); toast('Dihapus dari galeri 🗑️'); }
    });
    const acts = (await api('/home').catch(() => null))?.feed || [];
    act.innerHTML = acts.length ? `<div class="hlabel" style="margin:4px 0 6px">⚡ Aktivitas terbaru</div>` + acts.slice(0, 8).map(f => `<div class="feedrow"><span class="fwho ${f.mine ? '' : 'them'}">${esc(f.mine ? 'Kamu' : f.who)}</span><span class="ftxt">${esc(f.text)}</span><span class="fwhen">${agoText(f.ts)}</span></div>`).join('') : '';
  })();
  // statistik pasangan — gabungan beberapa endpoint
  (async () => {
    const grid = q('#statGrid'); if (!grid) return;
    const [ms, ss, mems, pins] = await Promise.all([
      api('/miss/stats').catch(() => null), api('/suit/stats').catch(() => null),
      api('/memories').catch(() => []), api('/pins').catch(() => []),
    ]);
    const w = (g) => { const s = ss?.[g]; return s ? `${s.w}–${s.l}` : '0–0'; };
    grid.innerHTML = [
      ['heart', (ms?.sent || 0) + (ms?.received || 0), 'kangen minggu ini'],
      ['spark', ms?.streak || 0, 'streak hari'],
      ['image', (mems || []).length, 'kenangan'],
      ['pin', (pins || []).length, 'tempat favorit'],
      ['game', w('suit'), 'suit (kamu–dia)'],
      ['target', w('ttt'), 'xoxo (kamu–dia)'],
    ].map(([e, n, l]) => `<div class="statcell"><b><em class="se">${icn(e)}</em> <span class="sn">${n}</span></b><span>${l}</span></div>`).join('');
  })();
  q('#bakBtn').onclick = () => { const b = q('#bakBox'); b.style.display = b.style.display === 'none' ? '' : 'none'; };
  q('#bakCopy').onclick = async () => {
    try { await navigator.clipboard.writeText(localStorage.cw_token || ''); toast('Kode disalin 📋 — simpan di tempat aman!'); }
    catch { prompt('Salin kode ini:', localStorage.cw_token || ''); }
  };
  q('#wrapBtn').onclick = () => wrappedModal();
  q('#wrapYr').onclick = () => wrappedModal('year');
  q('#exportBtn').onclick = async () => {
    const r = await fetch('/api/export', { headers: { 'x-token': localStorage.cw_token } });
    if (!r.ok) return toast('gagal export');
    const blob = await r.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'ryora-export.json'; a.click();
    URL.revokeObjectURL(a.href); toast('Data di-export ⬇️');
  };
  q('#tourBtn').onclick = () => { delete localStorage.cw_toured; tour(); };
  const ins = q('#install');
  if (ins) ins.onclick = async () => { deferredInstall?.prompt(); deferredInstall = null; ins.remove(); };
  const ios = q('#iosInstall');
  if (ios) ios.onclick = () => toast('Di Safari: tap Share (kotak panah ke atas) → "Add to Home Screen"', 7000);
  q('#brk').onclick = async () => {
    if (confirm('Yakin putus pair? Semua data kalian dihapus permanen.')) {
      await api('/pair/break', { method: 'POST' });
      // reset total — sisain cuma identitas device + preferensi tampilan
      const keep = ['cw_token', 'cw_theme', 'cw_theme_lock', 'cw_toured', 'cw_setup_done', 'cw_pitch', 'cw_geon'];
      Object.keys(localStorage).forEach(k => { if (!keep.includes(k)) localStorage.removeItem(k); });
      location.reload();
    }
  };
  q('#rstSel').onclick = async () => {
    const cats = [...v.querySelectorAll('.rstc:checked')].map(c => c.value);
    if (!cats.length) return toast('Pilih dulu kategorinya 😅');
    if (confirm(`Hapus permanen ${cats.length} kategori ini? Nggak bisa dibalikin.`)) {
      const r = await api('/reset', { method: 'POST', body: { cats } });
      if (r.ok) { toast(`${r.cleared.length} kategori dihapus 🧹`); setTimeout(() => location.reload(), 700); }
      else toast(r.error || 'Gagal reset');
    }
  };
  q('#rstAll').onclick = async () => {
    if (confirm('RESET SEMUANYA? Semua data kalian dihapus permanen (pair tetap nyambung, kayak baru jadian).')
      && confirm('Beneran yakin? Ini kesempatan terakhir 😬')) {
      const r = await api('/reset', { method: 'POST', body: { all: true } });
      if (r.ok) { toast('Semua data di-reset 🧹 kayak awal lagi'); setTimeout(() => location.reload(), 800); }
      else toast(r.error || 'Gagal reset');
    }
  };
}

// ---------- KADO KEJUTAN (dari tombol 🎁 di Kangen) ----------
function capsuleMenu() {
  if ($('.settings')) return;
  const el = document.createElement('div'); el.className = 'settings card';
  el.innerHTML = `<h3>🎁 Kado kejutan <img class="hmasc" src="${mascotFor(me.user, 'cal')}" alt=""></h3>
    <div class="muted" style="font-size:12px">tulis pesan rahasia — dia baru bisa baca di tanggal pilihanmu 🔒</div>
    <textarea id="capIn" placeholder="Pesan buat dia nanti…" maxlength="1000" rows="3"></textarea>
    <div class="hqin"><input id="capDate" type="datetime-local" min="${new Date(Date.now() - new Date().getTimezoneOffset() * 60000 + 3600000).toISOString().slice(0, 16)}"><button id="capBtn" class="mini">🎁</button></div>
    <div id="capList"></div>
    <button id="ccls" class="ghost">Tutup</button>`;
  $('#view').appendChild(el);
  el.querySelector('#ccls').onclick = () => el.remove();
  el.querySelector('#capBtn').onclick = async () => {
    const t = el.querySelector('#capIn').value.trim(), dv = el.querySelector('#capDate').value;
    if (!t) return toast('Tulis pesannya dulu');
    if (!dv) return toast('Pilih tanggal bukanya');
    const ts = new Date(dv).getTime();
    if (ts <= Date.now()) return toast('Tanggal harus di masa depan');
    const r = await api('/capsule', { method: 'POST', body: { text: t, unlock_ts: ts } });
    if (r.ok) { el.querySelector('#capIn').value = ''; toast(`🎁 Kado terkunci sampai ${new Date(ts).toLocaleDateString('id-ID')} 🔒`); loadCapsules(); }
    else toast(r.error || 'gagal');
  };
  loadCapsules();
}

// ---------- QUIZ "SEBERAPA KENAL" — pilihan ganda, tap opsi ----------
async function quizMenu() {
  $('.settings')?.remove();
  const d = await api('/quiz');
  if (!d) return;
  const el = document.createElement('div'); el.className = 'settings card';
  const N = d.qs.length;
  const revealRows = (answers, guesses, aName, gName) => d.qs.map((q, i) => {
    const hit = String(answers[i]) === String(guesses[i]);
    return `<div class="qrow"><div class="qq">${i + 1}. ${esc(q.q)}</div>
    <div class="qa">${esc(q.o[+answers[i]] ?? '–')} <i>— ${esc(aName)}</i></div>
    <div class="qa ${hit ? 'hit' : 'miss'}">${hit ? '✅' : '💭'} ${esc(q.o[+guesses[i]] ?? '–')} <i>— tebakan ${esc(gName)}</i></div></div>`;
  }).join('');
  const optForm = (idpfx) => d.qs.map((q, i) => `<div class="qrow"><div class="qq">${i + 1}. ${esc(q.q)}</div>
    <div class="qopts" id="${idpfx}${i}">${q.o.map((o, j) => `<button class="qopt qpop" style="animation-delay:${(i * 2 + j) * 60}ms" data-o="${j}">${esc(o)}</button>`).join('')}</div></div>`).join('');
  let html = `<h3>💘 Seberapa kenal <img class="hmasc" src="${mascotFor(me.user, 'love')}" alt=""></h3><div class="hsub">5 soal pilihan ganda baru tiap hari — isi jawabanmu, biar ${esc(pname())} nebak!</div>`;
  // bagian tebak jawaban dia
  if (d.theirs && !d.theirs.myGuesses) {
    html += `<div class="ssect"><b>🔮 Tebak jawaban ${esc(d.theirs.by)}</b>${optForm('qg')}<button id="qsend" class="mini" style="width:100%">Kirim tebakan</button></div>`;
  } else if (d.theirs && d.theirs.myGuesses) {
    const score = d.theirs.answers.filter((a, i) => String(a) === String(d.theirs.myGuesses[i])).length;
    html += `<div class="ssect"><b>🔮 Tebakanmu vs jawaban ${esc(d.theirs.by)} — ${score}/${N}!</b>${revealRows(d.theirs.answers, d.theirs.myGuesses, d.theirs.by, 'kamu')}</div>`;
  } else {
    html += `<div class="ssect"><b>🔮 Tebak dia</b><div class="hsub">${esc(pname())} belum isi quiz hari ini</div><button id="qnudge" class="mini" style="width:100%">🔔 Ingetin dia</button></div>`;
  }
  // bagian quiz-mu
  if (d.mine) {
    html += d.mine.theirGuesses
      ? `<div class="ssect"><b>📋 Tebakan ${esc(d.mine.theirName || 'dia')} vs jawabanmu</b>${revealRows(d.mine.answers, d.mine.theirGuesses, 'kamu', d.mine.theirName || 'dia')}</div>`
      : `<div class="ssect"><b>📋 Quiz-mu</b><div class="hsub">jawabanmu tersimpan — nunggu ${esc(d.mine.theirName || 'dia')} nebak…</div></div>`;
  } else {
    html += `<div class="ssect"><b>✍️ Jawab tentang dirimu</b>${optForm('qm')}<button id="qmine" class="mini" style="width:100%">Simpan & tantang dia</button></div>`;
  }
  html += `<button id="qcls" class="ghost">Tutup</button>`;
  el.innerHTML = html;
  $('#view').appendChild(el);
  el.querySelectorAll('.qopt').forEach(b => b.onclick = () => {
    const grp = b.parentElement;
    grp.querySelectorAll('.qopt').forEach(x => x.classList.toggle('on', x === b));
    grp.dataset.sel = b.dataset.o;
  });
  const picks = pfx => d.qs.map((_, i) => el.querySelector('#' + pfx + i)?.dataset.sel);
  el.querySelector('#qcls').onclick = () => el.remove();
  el.querySelector('#qnudge')?.addEventListener('click', async () => {
    await api('/quiz/nudge', { method: 'POST', body: {} });
    toast(`🔔 ${pname()} diingetin buat isi quiz`);
  });
  el.querySelector('#qsend')?.addEventListener('click', async () => {
    const guesses = picks('qg');
    if (guesses.some(g => g == null)) return toast('Pilih semua tebakan dulu');
    const r = await api('/quiz/guess', { method: 'POST', body: { guesses } });
    if (r.ok) { el.remove(); quizMenu(); toast('Tebakan terkirim! Lihat jawaban aslinya 💘'); }
    else toast(r.error || 'gagal');
  });
  el.querySelector('#qmine')?.addEventListener('click', async () => {
    const answers = picks('qm');
    if (answers.some(a => a == null)) return toast('Pilih semua jawaban dulu');
    const r = await api('/quiz', { method: 'POST', body: { answers } });
    if (r.ok) { el.remove(); quizMenu(); toast(`Quiz terkirim — ${pname()} dikasih notif buat nebak! 💘`); }
    else toast(r.error || 'gagal');
  });
}

// ---------- HOME / WIDGET DASHBOARD ----------
// /api/home itu berat (~2d) — render 2-fase: paint cache instan, fetch segar di background
// lalu paint ulang. Balik ke Home kerasa instan, data tetep update.
// berlangganan web push — return true kalau tercatat di server
async function subscribePush() {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || Notification.permission !== 'granted') return false;
    const { key } = await api('/push/vapid'); if (!key) return false;
    const reg = await navigator.serviceWorker.ready;
    const b64 = key.replace(/-/g, '+').replace(/_/g, '/');
    const raw = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
    await api('/push/sub', { method: 'POST', body: { sub: sub.toJSON() } });
    return true;
  } catch { return false; }
}
// kartu kontekstual — klik user = gestur asli, prompt browser tampil reliable
function pushAskHtml() {
  if (typeof Notification === 'undefined' || Notification.permission !== 'default') return '';
  if ((Date.now() - +(localStorage.cw_pushask_snooze || 0)) < 7 * 86400000) return '';
  return '<div class="hcard pushask"><span>🔔 Nyalain notif yuk — biar kamu tahu pas dia kangen atau kirim pesan, walau app ketutup</span>' +
    '<div class="hqin" style="margin-top:6px"><button id="pushYes" class="mini">🔔 Nyalain</button><b id="pushNo" class="nx">×</b></div></div>';
}

// cuaca ambient di home — langit & petak kebun merespons cuaca nyata
function wxSeasonKind(now = new Date()) {
  const m = now.getMonth() + 1;
  return (m >= 11 || m <= 4) ? 'wet' : 'dry';
}
function wxKind(code) {
  if (code == null) return '';
  if (code >= 95) return 'storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 2) return 'cloud';
  return 'clear';
}
function wxIcon(code) {
  const k = wxKind(code);
  return k === 'clear' ? '/pixel/prop-sun.png' : (k === 'cloud' || k === 'fog' ? '/pixel/prop-cloud.png' : '/pixel/prop-drop.png');
}
function wxSkyHtml(kind) {
  const cloud = cls => `<img class="wxsp wxcloud ${cls}" src="/pixel/prop-cloud.png" alt="">`;
  const drop = cls => `<img class="wxsp wxdrop ${cls}" src="/pixel/prop-drop.png" alt="">`;
  const star = cls => `<img class="wxsp wxstar ${cls}" src="/pixel/prop-star.png" alt="">`;
  const flake = cls => `<img class="wxsp wxflake ${cls}" src="/pixel/prop-star.png" alt="">`;
  const raindrops = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6'].map(drop).join('');
  if (kind === 'clear') return '<img class="wxsp wxsun" src="/pixel/prop-sun.png" alt=""><img class="wxsp wxmoon" src="/pixel/prop-moon.png" alt="">' + star('s1') + star('s2') + star('s3') + cloud('c1 soft');
  if (kind === 'cloud') return cloud('c1') + cloud('c2') + cloud('c3');
  if (kind === 'fog') return cloud('c1 dim') + cloud('c3 dim') + '<i class="wxfog f1"></i><i class="wxfog f2"></i><i class="wxfog f3"></i>';
  if (kind === 'snow') return cloud('c1 dim') + cloud('c2 dim') + ['d1', 'd2', 'd3', 'd4'].map(flake).join('');
  if (kind === 'storm') return cloud('c1 dark') + cloud('c2 dark') + cloud('c3 dark') + raindrops;
  return cloud('c1 dim') + cloud('c2 dim') + raindrops;
}
function mountWxHome(w) {
  const home = $('.home'); if (!home || !w) return;
  home.querySelector('.wxsky')?.remove();
  const wx = w.me;
  const kind = wxKind(wx?.code);
  const garden = $('.garden');
  garden?.classList.remove('wxg-clear', 'wxg-cloud', 'wxg-rain', 'wxg-storm', 'wxg-fog', 'wxg-snow');
  if (kind) document.documentElement.dataset.wx = kind;
  else { delete document.documentElement.dataset.wx; return; }
  const layer = document.createElement('div');
  layer.className = `wxsky wxkind-${kind}`;
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = wxSkyHtml(kind);
  home.prepend(layer);
  garden?.classList.add('wxg-' + kind);
}

async function renderHome(v) {
  if (homeLast) renderHomeBody(v, homeLast);
  else v.innerHTML = `<div class="home"><div class="hskel">
    <div class="skhero"><img class="skmasc" src="${mascotFor(me?.partner, 'wave')}" alt=""><div><b>nyiapin ruang kalian…</b><span>mengumpulkan momen kecil hari ini</span></div></div>
    <div class="skgrid"><i></i><i></i></div><i class="skwide"></i><div class="skgrid"><i></i><i></i></div>
  </div></div>`;
  const d = await api('/home');
  if (!d || d.error) return;
  homeLast = d;
  if (currentTab !== 'home' || !$('#view .home')) return;
  renderHomeBody(v, d);
}
function renderHomeBody(v, d) {
  const p = me.partner;
  const next = schedCache.map(s => ({ s, t: nextOcc(s) })).filter(x => x.t > Date.now() - 60000).sort((a, b) => a.t - b.t)[0]?.s;
  const answered = !!d.myAnswer, both = answered && !!d.theirAnswer;
  // monthsary hari ini? — tanggal jadian & bukan hari pertama
  const c0 = new Date(sinceTs()), n0 = new Date();
  const isMday = c0.getDate() === n0.getDate() && daysTogether() > 28;
  const mNum = (n0.getFullYear() - c0.getFullYear()) * 12 + (n0.getMonth() - c0.getMonth());
  // ultah — countdown kalau ≤ 14 hari, banner + konfetti pas harinya
  const myB = bdayIn(me.user.bday), theirB = bdayIn(p.bday);
  const bdayBanner = theirB === 0 ? `<div class="hcard mday">🎂 <b>Hari ini ultah ${esc(pname())}!</b><span>Ucapiin dia sekarang 🎉</span></div>`
    : myB === 0 ? `<div class="hcard mday">🎂 <b>Selamat ulang tahun, ${esc(me.user.name)}!</b><span>Hari spesialmu 🎉</span></div>` : '';
  const bdayChip = theirB != null && theirB > 0 && theirB <= 14 ? `<div class="hchip">🎂 ultahnya ${theirB} hari lagi</div>`
    : myB != null && myB > 0 && myB <= 14 ? `<div class="hchip">🎂 ultahmu ${myB} hari lagi</div>` : '';
  // maskot lynx — ekspresi sesuai waktu & kondisi
  const hr = new Date().getHours(), darkT = document.documentElement.dataset.theme === 'night';
  const season = wxSeasonKind(), seasonProp = season === 'wet' ? 'mushroom' : 'flower';
  const mMood = (hr >= 23 || hr < 6 || darkT) ? 'sleep' : (!answered ? 'letter' : (p.mood ? 'happy' : 'idle'));
  const greet = { sleep: 'udah larut — istirahat dulu ya', letter: 'ada pertanyaan baru — jawab bareng yuk', happy: `dia lagi ${esc(p.mood)} — semoga harimu lembut`, idle: 'siap nemenin hari kalian' };
  const mPose = { sleep: 'love', letter: 'phone', happy: 'love', idle: 'wave' }[mMood];
  v.innerHTML = `<div class="home season-${season}">
    <div class="mascot"><img class="seasonprop" src="/pixel/prop-${seasonProp}.png" alt="" aria-hidden="true"><img class="msvg" src="${mascotFor(me.partner, mPose)}" alt=""><div class="mtxt"><span class="mascot-hi">Hai ${esc(me.user.name)}!</span>${greet[mMood]}</div></div>
    ${pushAskHtml()}
    ${isMday ? `<div class="hcard mday">🎂 <b>Monthsary ke-${mNum}!</b><span>${mNum} bulan kalian bareng 💕</span></div>` : ''}
    ${bdayBanner}
    <div class="hcard pcard">
      ${avHtml(p, 'big')}
      <div class="pinfo"><b>${esc(pname())} ${esc(p.mood || '')}</b>
        <span>${partnerOnline ? 'online' : (partnerSeen ? 'aktif ' + agoText(partnerSeen) : 'offline')}${distText() ? ' · ' + distText() : ''}</span>
        <span id="hplace" class="placeline"></span>
        <span id="hstatus" class="stag">${esc(p.status || '')}</span>
        ${me.pair.song ? `<span class="songline">${icn('music', 'inline')}${esc(me.pair.song)}</span>` : ''}
      </div>
      <div class="hdays">${icn('heart')}<b>${daysTogether()}</b><span>hari</span></div>
    </div>
    ${(() => {
      if (!me.pair.next_meet) return '';
      const dd = Math.ceil((me.pair.next_meet - Date.now()) / 86400000);
      if (dd < -1) return ''; // sudah lewat — anggap sudah ketemu, panel pensiun
      const big = dd <= 0 ? 'HARI INI' : dd === 1 ? 'BESOK' : dd;
      const sub = dd <= 0 ? 'ketemuannya hari ini — have fun kalian! 🤍' : dd === 1 ? 'hari lagi sampai kalian ketemu!' : 'hari lagi sampai kalian ketemu';
      const dt = new Date(me.pair.next_meet).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
      return `<div class="hcard meetcard">
        <img class="meetmasc" src="/couple-love.png" alt="">
        <div class="meetinfo"><b class="meetnum">${big}</b><span class="meetsub">${sub}</span><span class="meetdate">${icn('pin', 'inline')}${dt}</span></div>
        <span class="meetground" aria-hidden="true"></span>
      </div>`;
    })()}
    <div class="hcard"><div class="garden"><div class="gstage" id="gStage"><div class="petspot" id="petSpot" role="button" aria-label="peliharaan kalian"></div></div>
      <div class="ginfo"><div class="gstage-t" id="gName">Taman kalian</div>
      <div class="hsub" id="gSub">tumbuh bareng tiap interaksi 💜</div>
      <div class="gbar"><i id="gBar" style="width:0%"></i></div></div>
      </div></div>
    ${!partnerOnline && partnerSeen && (Date.now() - partnerSeen) > 24 * 3600e3 && localStorage.cw_nudge !== todayKey() ? `
    <div class="hcard nudge"><span>🥺 ${esc(pname())} udah <b>${agoText(partnerSeen)}</b> nggak mampir — kangenin yuk?</span>
      <button id="nudgeBtn" class="mini">${icn('heart', 'inline')}Kangenin</button><b id="nudgeX" class="nx">×</b></div>` : ''}
    ${d.week && (d.week.msgs + d.week.miss + d.week.photos + d.week.habits + d.week.games) > 0 ? `
    <div class="hcard wkcard"><div class="hlabel"><em class="ic">${icn('chart')}</em> ${new Date().getDay() === 1 ? 'Rekap minggu lalu' : '7 hari terakhir'}</div>
      <div class="wkrow">${[['chat', d.week.msgs, 'chat'], ['heart', d.week.miss, 'kangen'], ['camera', d.week.photos, 'foto'], ['target', d.week.habits, 'habit'], ['game', d.week.games, 'game'], ['note', d.week.letters, 'surat']].filter(x => x[1] > 0).map(([e, n, l]) => `<span>${icn(e, 'inline')}${n} ${l}</span>`).join('')}${d.week.saved ? `<span>${icn('bank', 'inline')}+Rp${Math.round(d.week.saved / 1000)}rb nabung</span>` : ''}${d.week.spent ? `<span>${icn('money', 'inline')}−Rp${Math.round(d.week.spent / 1000)}rb keluar</span>` : ''}</div></div>` : ''}
    <div class="hmood"><span class="hsub">mood kamu</span><div class="moodrow">${['😊','🥰','😴','🥺','😤','🤒','🔥','🎉'].map(e => `<button class="mood ${me.user.mood === e ? 'on' : ''}" data-m="${e}">${e}</button>`).join('')}</div></div>
    ${(() => { const lv = d.love || {}, wm = lv.mine, wt = lv.theirs;
      const heart = (v, cls) => `<div class="lmheart"><span class="lhdim">${icn('heart')}</span><div class="lhfill" style="height:${v ?? 0}%"><span class="lhf">${icn('heart')}</span></div><b>${v != null ? v + '%' : '–'}</b></div>`;
      const days = [...Array(7)].map((_, i) => new Date(Date.now() - (6 - i) * 86400000).toISOString().slice(0, 10));
      const lmap = {}; (d.loveWeek || []).forEach(r => { (lmap[r.day] = lmap[r.day] || {})[r.user_id === me.user.id ? 'm' : 't'] = r.value; });
      return `<div class="hcard lmcard">
      <div class="hlabel"><em class="ic">${icn('heart')}</em> Love meter <span class="hsub">— kadar kangen hari ini</span></div>
      <div class="lmpair">
        <div class="lmslot">${heart(wm)}<em>kamu</em></div>
        <div class="lmslot">${heart(wt)}<em>${esc(pname())}</em></div>
        <div class="lmweek">${days.map(dy => { const r = lmap[dy] || {}; return `<div class="lmd"><span class="lmbars"><i class="lmdu" style="height:${r.m ? 4 + r.m * .16 : 3}px"></i><i class="lmdt" style="height:${r.t ? 4 + r.t * .16 : 3}px"></i></span><em>${new Date(dy).getDate()}</em></div>`; }).join('')}</div>
      </div>
      <div class="hqin"><input type="range" id="lmIn" min="0" max="100" value="${wm ?? 70}" style="--v:${wm ?? 70}%"><b id="lmVal">${wm ?? 70}%</b><button id="lmBtn" class="mini" aria-label="kirim love meter">${icn('heart')}</button></div>
      <div class="hsub">${wm == null ? 'seberapa kangen hari ini? geser & kirim — dia lihat live' : wt == null ? `menunggu ${esc(pname())} isi meter-nya…` : 'meter kalian hari ini 💕'}</div>
    </div>`; })()}
    <div class="hchips">
      <div class="hchip">${icn('spark', 'inline')}${d.streak || 0} hari</div>
      <div class="hchip" title="hari di mana dua-duanya aktif">${icn('heart', 'inline')}${d.loveStreak || 0} bareng</div>
      ${me.pair.next_meet ? '' // countdown sudah tampil besar di meetcard atas — slot chip dipakai fallback
        : next ? `<div class="hchip" id="hNext">${icn('clock', 'inline')}${new Date(next.start_time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} ${esc(next.title.slice(0, 10))}</div>`
        : `<div class="hchip" id="hNext">${icn('gift', 'inline')}${nextMonthsary().days} hari → monthsary</div>`}
      ${me.pair.next_meet ? `<div class="hchip" id="hNext">${icn('gift', 'inline')}${nextMonthsary().days} hari → monthsary</div>` : ''}
      ${bdayChip}
      <div class="hchip" id="hAsk">${icn('camera', 'inline')}lagi apa?</div>
      <div class="hchip" id="hWrap2">${icn('chart', 'inline')}rekap</div>
      <div class="hchip" id="hWx">🌦️…</div>
    </div>
    <div class="hcard" id="moodCard" style="display:none">
      <div class="hlabel"><em class="ic">${icn('spark')}</em> Mood minggu ini</div>
      <div id="moodWeek"></div>
    </div>
    <div class="hcard">
      <div class="hlabel"><em class="ic">${icn('chat')}</em> Pertanyaan hari ini</div>
      <div class="hq">${esc(d.q || '')}</div>
      ${!answered ? `<div class="hqin"><input id="hans" placeholder="Jawabanmu…" maxlength="200"><button id="hansBtn" class="mini">Kirim</button></div><div class="hsub">jawaban dia kebuka setelah kamu jawab</div>`
        : both ? `<div class="hans"><b>${esc(me.user.name)}:</b> ${esc(d.myAnswer)}</div><div class="hans theirs"><b>${esc(pname())}:</b> ${esc(d.theirAnswer)}</div>` + reactRow('answer', d.answerReacts, todayKey())
        : `<div class="hans"><b>Kamu:</b> ${esc(d.myAnswer)}</div><div class="hsub">menunggu ${esc(pname())} jawab… 🤫</div>`}
    </div>
    <div class="hcard">
      <div class="hlabel"><em class="ic">${icn('note')}</em> Catatan buat dia <span class="hsub">(tampil di home-nya)</span></div>
      ${d.theirNote ? `<div class="hnote">${esc(d.theirNote)}<span class="hfrom">— ${esc(pname())}</span></div>` : ''}
      <div class="hqin"><input id="hnote" placeholder="Tulis catatan kecil…" maxlength="200" value="${esc(d.myNote || '')}"><button id="hnoteBtn" class="mini">💌</button></div>
    </div>
    <div class="hcard">
      <div class="hlabel"><em class="ic">${icn('chat')}</em> Chat kalian</div>
      <div class="chatprev" id="chatPrev"><div class="hsub">belum ada chat — mulai ngobrol 💬<br><span style="font-size:11px;color:var(--rose)">✦ panggil bestie di sini: awali pesan dengan /ai</span></div></div>
      <button id="chatAll" class="mini" style="width:100%;margin-top:6px">${icn('chat', 'inline')}Buka chat</button>
    </div>
    <div class="hcard">
      <div class="hlabel"><em class="ic">${icn('camera')}</em> Foto hari ini</div>
      <div class="hphotos" id="hphotos">` +
        (d.photos?.length ? d.photos.map(ph => `<div class="hphoto ${ph.mine ? '' : 'theirs'}"><img alt="foto kenangan" src="${esc(ph.img)}"><span>${ph.mine ? 'Kamu' : esc(pname())}${ph.caption ? ' · ' + esc(ph.caption) : ''}</span>${ph.mine ? '' : reactRow('photo', ph.reacts, todayKey() + ':' + p.id)}</div>`).join('') : `<div class="uempty hempty"><img src="${mascotFor(me.user, 'phone')}" alt=""><span>belum ada foto — kirim momen harimu pertama</span></div>`) +
      `</div>
      <div class="hqin" style="gap:8px">
        <label class="hphotobtn" style="flex:1;margin:0">${icn('camera', 'inline')}Kamera<input type="file" id="hfile" accept="image/*" capture="environment" hidden></label>
        <label class="hphotobtn" style="flex:1;margin:0">${icn('image', 'inline')}Galeri<input type="file" id="hgal" accept="image/*" hidden></label>
      </div>
    </div>
    <div class="hcard">
      <div class="hlabel"><em class="ic">${icn('image')}</em> Kenangan <span class="hsub">(album kalian)</span></div>
      <div class="hphotos" id="hmems"></div>
      <div class="hqin" style="gap:8px">
        <label class="hphotobtn" style="flex:1;margin:0">${icn('camera', 'inline')}Kamera<input type="file" id="mfile" accept="image/*" capture="environment" hidden></label>
        <label class="hphotobtn" style="flex:1;margin:0">${icn('image', 'inline')}Galeri<input type="file" id="mgal" accept="image/*" hidden></label>
      </div>
    </div>
  </div>`;
  v.querySelectorAll('.hmood .mood').forEach(b => b.onclick = async () => {
    me.user.mood = b.dataset.m;
    v.querySelectorAll('.hmood .mood').forEach(x => x.classList.toggle('on', x === b));
    await api('/mood', { method: 'POST', body: { mood: b.dataset.m } });
    toast(`Mood kamu: ${b.dataset.m}`);
  });
  $('#hWrap2') && ($('#hWrap2').onclick = () => wrappedModal());
  $('#hAsk').onclick = () => { socket.emit('photo:request'); toast(`Nanya ${pname()} lagi apa 📸…`); };
  const pushYes = $('#pushYes');
  if (pushYes) pushYes.onclick = async () => {
    const card = pushYes.closest('.pushask');
    pushYes.disabled = true; pushYes.textContent = '…';
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      const ok = await subscribePush();
      toast(ok ? '🔔 Notif nyala! Kamu bakal tahu pas dia kangen 💕' : '🔔 Izin oke — coba lagi nanti ya', 4000);
      card?.remove();
    } else {
      toast('Notif ke-block — nyalain manual di pengaturan browser ya 🥺', 5000);
      localStorage.cw_pushask_snooze = Date.now() - 6 * 86400000;
      card?.remove();
    }
  };
  const pushNo = $('#pushNo');
  if (pushNo) pushNo.onclick = () => { localStorage.cw_pushask_snooze = Date.now(); pushNo.closest('.pushask')?.remove(); };
  api('/weather').then(w => {
    const el2 = $('#hWx'); if (!el2 || !w) return;
    const wd = (x) => x ? `<img class="wxico" src="${wxIcon(x.code)}" alt="" aria-hidden="true">${esc(x.t)}°` : null;
    const a = wd(w.me), b = wd(w.partner);
    el2.innerHTML = a && b ? `<span>${a} kamu </span><span>${b} dia</span>` : a ? `<span>${a} kamu</span>` : b ? `<span>${b} dia</span>` : '';
    if (!a && !b) el2.style.display = 'none';
    mountWxHome(w);
  }).catch(() => { const el2 = $('#hWx'); if (el2) el2.style.display = 'none'; delete document.documentElement.dataset.wx; });
  v.querySelectorAll('.hphoto img').forEach(img => { img.style.cursor = 'zoom-in'; img.onclick = () => photoViewer(img.src); });
  // streak celebration — sekali per milestone
  const MS = [7, 14, 21, 30, 50, 100, 200, 365];
  const hit = MS.find(m => (d.streak || 0) >= m);
  if (hit && +(localStorage.cw_streak_seen || 0) < hit) {
    localStorage.cw_streak_seen = hit;
    heartRain(50); ding(); navigator.vibrate?.([300, 100, 300, 100, 300]);
    toast(`🔥 STREAK ${hit} HARI! Kalian luar biasa 💕`, 5000);
  }
  // monthsary confetti — sekali per tanggal
  if (isMday && localStorage.cw_mday !== n0.toDateString()) {
    localStorage.cw_mday = n0.toDateString();
    heartRain(60); ding(); navigator.vibrate?.([300, 120, 300, 120, 400]);
    toast(`🎂 Happy monthsary ke-${mNum}! 💕`, 6000);
  }
  // ultah confetti — sekali per tanggal
  if ((theirB === 0 || myB === 0) && localStorage.cw_bday !== n0.toDateString()) {
    localStorage.cw_bday = n0.toDateString();
    heartRain(80); ding(); navigator.vibrate?.([300, 120, 300, 120, 500]);
    toast(theirB === 0 ? `🎉 HARI INI ULTAH ${pname()}! Ucapiin sekarang 🎂` : `🎉 SELAMAT ULANG TAHUN! 🎂`, 8000);
  }
  // mood minggu ini
  api('/mood/week').then(mw => {
    const card = $('#moodCard'), box = $('#moodWeek');
    if (!card || !box || !mw) return;
    const days = [];
    for (let i = 6; i >= 0; i--) { const dt = new Date(); dt.setDate(dt.getDate() - i); days.push(dt); }
    const row = (obj, who) => `<div class="mwrow"><span class="mwwho">${who}</span>` +
      days.map(dt => `<i class="mwc ${dt.toDateString() === new Date().toDateString() ? 'today' : ''}">${esc(obj[dt.toDateString()] || '·')}</i>`).join('') + '</div>';
    const html = row(mw.me, 'Kamu') + row(mw.them, esc(pname()));
    if (Object.keys(mw.me).length || Object.keys(mw.them).length) { box.innerHTML = html; card.style.display = ''; }
  }).catch(() => {});
  v.querySelectorAll('.hreact button').forEach(b => b.onclick = async () => {
    const row = b.closest('.hreact');
    const tid = row.dataset.tid || todayKey();
    const on = !b.classList.contains('on');
    await api('/react', { method: 'POST', body: { type: row.dataset.t, tid, emoji: on ? b.dataset.e : null } });
    renderHome(v);
  });
  const hNx = $('#hNext'); if (hNx) hNx.onclick = () => { document.querySelectorAll('nav button').forEach(x => x.classList.remove('on')); document.querySelector('[data-t="sched"]').classList.add('on'); show('sched'); };

  const ansBtn = $('#hansBtn');
  if (ansBtn) {
    const send = async () => { const t = $('#hans').value.trim(); if (!t) return; await api('/daily/answer', { method: 'POST', body: { text: t } }); renderHome(v); };
    ansBtn.onclick = send; $('#hans').onkeydown = e => { if (e.key === 'Enter') send(); };
  }
  $('#hnoteBtn').onclick = async () => {
    await api('/note', { method: 'POST', body: { text: $('#hnote').value.trim() } });
    toast('Catatan tersimpan 💌');
  };
  // 💬 mini-chat
  api('/msgs').then(m => { if (Array.isArray(m)) { chatCache = m; renderChatPrev(); } }).catch(() => {});
  $('#chatAll').onclick = () => goTab('chat');
  // 💗 love meter — slider live + kirim
  const lmIn = $('#lmIn');
  if (lmIn) {
    lmIn.oninput = () => { $('#lmVal').textContent = lmIn.value + '%'; lmIn.style.setProperty('--v', lmIn.value + '%'); };
    const lmSend = async () => {
      const r = await api('/love', { method: 'POST', body: { value: +lmIn.value } });
      if (r.ok) { toast(`💗 Meter kangenmu: ${lmIn.value}% — terkirim ke ${pname()}`); renderHome(v); }
    };
    $('#lmBtn').onclick = lmSend;
    lmIn.onchange = lmSend; // lepas slider = langsung kirim
  }
  const nb = $('#nudgeBtn');
  if (nb) nb.onclick = () => { socket?.emit('miss:send', { pattern: 1 }); localStorage.cw_nudge = todayKey(); nb.closest('.nudge')?.remove(); toast(`💓 Sinyal kangen terkirim ke ${pname()}`); ding('miss'); };
  const nx = $('#nudgeX');
  if (nx) nx.onclick = () => { localStorage.cw_nudge = todayKey(); nx.closest('.nudge')?.remove(); };
  if (partnerLoc?.lat != null) placeName(partnerLoc.lat, partnerLoc.lng).then(n => { const e = $('#hplace'); if (e && n) e.textContent = '📍 ' + n; });

// animasi tetesan air pixel jatuh ke tanaman
function waterAnim(gs) {
  const box = gs.closest('.garden') || gs;
  for (let i = 0; i < 5; i++) {
    const d = document.createElement('img');
    d.src = '/pixel/prop-drop.png'; d.className = 'wdrop'; d.alt = '';
    d.style.left = (5 + i * 4.5 + Math.random() * 3) + '%';
    d.style.animationDelay = (i * 90) + 'ms';
    box.appendChild(d);
    setTimeout(() => d.remove(), 1400 + i * 90);
  }
  const pl = gs.querySelector('.gplant');
  if (pl) { pl.classList.remove('gwatered'); void pl.offsetWidth; pl.classList.add('gwatered'); }
}

  const refreshGarden = () => api('/garden').then(g => {
    if (!g || !$('#gStage')) return;
    const STAGES = ['Bibit cinta', 'Kecambah', 'Tanaman muda', 'Kuncup', 'Bunga mekar', 'Pohon rindu'];
    const nm = STAGES[g.stage] || STAGES[0];
    const st = Math.min(5, Math.max(0, g.stage || 0));
    const gs = $('#gStage');
    let pl = gs.querySelector('.gplant');
    if (!pl) { gs.innerHTML = ''; pl = document.createElement('img'); pl.className = 'gplant'; pl.alt = nm; gs.prepend(pl); const ps = document.createElement('div'); ps.className = 'petspot'; ps.id = 'petSpot'; ps.setAttribute('role', 'button'); gs.appendChild(ps); window.refreshPet && refreshPet(); }
    pl.src = `/pixel/plant-${st}.png`; pl.alt = nm;
    $('#gName').textContent = `${nm} — Lv ${g.level}`;
    $('#gSub').textContent = g.level >= 10 ? 'taman kalian subur banget! 💜' : (g.wateredMe ? `${g.xp} momen · sudah disiram hari ini 🌱` : `${g.xp} momen · ketuk tanaman untuk menyiram 💧`);
    $('#gBar').style.width = g.pct + '%';
    gs.style.cursor = 'pointer';
    if (!gs._waterWired) {
      gs._waterWired = 1;
      gs.onclick = async () => {
        if (gs._busy) return; gs._busy = 1;
        const r = await api('/garden/water', { method: 'POST' });
        gs._busy = 0;
        if (r?.ok) {
          waterAnim(gs);
          toast('💧 disiram! tanaman kalian senang');
          setTimeout(refreshGarden, 900);
        } else if (r?.already) toast('sudah kamu siram hari ini — besok lagi ya 🌱');
        else toast(r?.error || 'gagal menyiram');
      };
    }
  }).catch(() => {});
  refreshGarden();
  // ---------- batch 30: peliharaan bareng ----------
  const PETSIZES = [36, 42, 45, 48]; // 3x integer scaling dari tinggi sprite 12/14/15/16px — crisp + tumbuh terlihat // stage 0..3 — pixel upscale tetap integer-ish, pet tumbuh terlihat nyata
  window.refreshPet = async function () {
    const spot = $('#petSpot');
    if (!spot) return;
    const g = await api('/pet').catch(() => null);
    if (!g || g.error) return;
    window._petCache = g;
    const sz = PETSIZES[Math.min(3, g.stage || 0)];
    const nightNow = document.documentElement.dataset.theme === 'night';
    const bothFed = g.fedMe && g.fedPartner;
    spot.innerHTML = `<img class="petimg${nightNow ? ' petsleep' : ''}" src="/pixel/pet-${Math.min(3, g.stage || 0)}.png" alt="${esc(g.name)}" style="width:${sz}px;height:auto">${g.hungry ? '<span class="pethungry" title="lapar">🍖</span>' : ''}${bothFed ? '<img class="petlove" src="/pixel/prop-heart.png" alt="" title="berdua sudah kasih makan hari ini">' : ''}${nightNow ? '<span class="petzzz" aria-hidden="true">z</span><span class="petzzz z2" aria-hidden="true">z</span>' : ''}`;
    spot.title = `${g.name} — ${g.stageName}`;
    if (!spot._wired) {
      spot._wired = 1;
      spot.onclick = () => {
        // hop senang dulu baru buka panel — terasa hidup
        const im = spot.querySelector('.petimg');
        if (im && !nightNow) { im.classList.remove('petjoy'); void im.offsetWidth; im.classList.add('petjoy'); }
        setTimeout(openPetModal, nightNow ? 0 : 240);
      };
    }
  };
  window.renderPetModal = function () {
    const g = window._petCache; if (!g) return;
    const nm = $('.petmodal'); if (!nm) return;
    const cur = PET_STAGES_CL[Math.min(3, g.stage || 0)];
    const nx = g.next;
    const pct = nx == null ? 100 : Math.round((g.feeds - cur.min) / (nx - cur.min) * 100);
    const body = nm.querySelector('.pmbody');
    body.innerHTML = `
      <img class="pmbig" src="/pixel/pet-${Math.min(3, g.stage || 0)}.png" alt="">
      <div class="pmname"><b id="pmName">${esc(g.name)}</b><button class="pmren" id="pmRen" aria-label="ganti nama">✏️</button></div>
      <div class="pmstage">${g.stageName}${g.stage >= 3 ? ' 💜' : ''}</div>
      <div class="pmbar"><i style="width:${pct}%"></i></div>
      <div class="hsub" style="text-align:center">${nx == null ? 'sudah dewasa penuh — peliharaan terawat! 🎉' : `${g.feeds}/${nx} makan menuju ${PET_STAGES_CL[Math.min(3, (g.stage || 0) + 1)].nm}`}</div>
      <div class="pmfed">${g.fedMe ? '✅ kamu sudah kasih makan hari ini' : '🍖 kamu belum kasih makan hari ini'}${g.fedPartner ? `<br>💜 ${esc(pname())} sudah kasih makan` : ''}</div>
      <button class="pmfeed" id="pmFeed" ${g.fedMe ? 'disabled' : ''}>${g.fedMe ? 'besok lagi ya 🌙' : '🍖 Kasih makan'}</button>`;
    body.querySelector('#pmFeed').onclick = async () => {
      if (body._busy) return; body._busy = 1;
      const r = await api('/pet/feed', { method: 'POST' });
      body._busy = 0;
      if (r?.ok) {
        window._petCache = null;
        if (r.grew) { heartRain(28); ding(); toast('🎉 dia tumbuh besar!', 4000); }
        else { toast('🍖 nyam! dia kenyang dan senang'); petFeedAnim(); }
        await refreshPet();
        renderPetModal();
      } else if (r?.already) toast('kamu sudah kasih makan hari ini — besok lagi ya');
      else toast(r?.error || 'gagal kasih makan');
    };
    body.querySelector('#pmRen').onclick = () => {
      const cur2 = body.querySelector('#pmName');
      if (body.querySelector('.pminput')) return;
      const inp = document.createElement('span');
      inp.className = 'pminput';
      inp.innerHTML = `<input id="pmIn" maxlength="18" value="${esc(g.name)}" style="width:110px"><button class="mini" id="pmSave" style="width:auto;padding:4px 10px">ok</button>`;
      cur2.replaceWith(inp);
      inp.querySelector('#pmSave').onclick = async () => {
        const v = inp.querySelector('#pmIn').value.trim();
        if (!v) return;
        const r = await api('/pet/name', { method: 'POST', body: JSON.stringify({ name: v }) });
        if (r?.ok) { toast(`🐾 namanya sekarang ${v}!`); window._petCache = null; await refreshPet(); renderPetModal(); }
      };
      inp.querySelector('#pmIn').focus();
    };
  };
  const PET_STAGES_CL = [{ min: 0, nm: 'Bayi lynx' }, { min: 5, nm: 'Anak lynx' }, { min: 12, nm: 'Lynx remaja' }, { min: 20, nm: 'Lynx dewasa' }];
  window.openPetModal = function () {
    $('.petmodal')?.remove();
    const m = document.createElement('div');
    m.className = 'petmodal';
    m.innerHTML = `<div class="pmcard"><button class="pmx" aria-label="tutup">×</button><div class="pmbody"><div class="hsub" style="text-align:center">memuat…</div></div></div>`;
    m.onclick = (e) => { if (e.target === m) m.remove(); };
    m.querySelector('.pmx').onclick = () => m.remove();
    document.body.appendChild(m);
    renderPetModal();
  };
  function petFeedAnim() {
    const spot = $('#petSpot'); if (!spot) return;
    const img = spot.querySelector('.petimg');
    if (img) { img.classList.remove('petjoy'); void img.offsetWidth; img.classList.add('petjoy'); }
    for (let i = 0; i < 4; i++) {
      const h = document.createElement('img');
      h.src = '/pixel/prop-heart.png'; h.className = 'petheart'; h.alt = '';
      h.style.left = (20 + i * 18) + '%';
      h.style.animationDelay = (i * 110) + 'ms';
      spot.appendChild(h);
      setTimeout(() => h.remove(), 1300 + i * 110);
    }
  }
  refreshPet();
  // critters — dunia kecil yang hidup: kupu & burung di siang, kunang-kunang di malam
  if ($('.home') && !$('.critters')) {
    const c = document.createElement('div');
    c.className = 'critters';
    c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<img class="crt bf1" src="/pixel/crit-butterfly.png" alt=""><img class="crt bf2" src="/pixel/crit-butterfly.png" alt=""><img class="crt bd1" src="/pixel/crit-bird.png" alt="">';
    $('.home').appendChild(c);
  }
  if ($('.garden') && !$('.gardenflies')) {
    const f = document.createElement('div');
    f.className = 'gardenflies';
    f.setAttribute('aria-hidden', 'true');
    f.innerHTML = '<img class="crt ff1" src="/pixel/crit-firefly.png" alt=""><img class="crt ff2" src="/pixel/crit-firefly.png" alt=""><img class="crt ff3" src="/pixel/crit-firefly.png" alt="">';
    $('.garden').appendChild(f);
  }

  api('/memories').then(mems => {
    const el = $('#hmems'); if (!el) return;
    // 🕰️ "hari ini N lalu" — kenangan di tanggal sama bulan/tahun lalu
    const tn = new Date();
    const otd = mems.find(m => { const d = new Date(m.ts); return d.getDate() === tn.getDate() && d.getMonth() === tn.getMonth() && d.getFullYear() < tn.getFullYear(); })
      || mems.find(m => { const d = new Date(m.ts); return d.getDate() === tn.getDate() && (tn - m.ts) > 28 * 86400000; });
    const otdHtml = otd ? (() => {
      const d = new Date(otd.ts);
      const mo = (tn.getFullYear() - d.getFullYear()) * 12 + (tn.getMonth() - d.getMonth());
      const label = mo >= 12 ? `${Math.floor(mo / 12)} tahun lalu hari ini` : `${mo} bulan lalu hari ini`;
      return `<div class="hphoto otd"><img alt="foto" src="${esc(otd.img)}"><span>🕰️ ${label}${otd.caption ? ' · ' + esc(otd.caption) : ''}</span></div>`;
    })() : '';
    el.innerHTML = mems.length ? otdHtml + mems.filter(m => m !== otd).slice(0, otd ? 3 : 4).map(m => `<div class="hphoto"><img alt="foto chat" src="${esc(m.img)}"><span>${m.mine ? 'Kamu' : esc(m.from_name || '?')}${m.caption ? ' · ' + esc(m.caption) : ''}${m.mine ? `<b class="mdel" data-id="${m.id}">×</b>` : ''}</span></div>`).join('') + (mems.length > 4 ? `<div class="hphoto more"><span>+${mems.length - 4} lagi</span></div>` : '')
      : `<div class="uempty hempty"><img src="${mascotFor(me.user, 'love')}" alt=""><span>belum ada kenangan — abadikan momen pertama kalian</span></div>`;
    el.querySelectorAll('.mdel').forEach(x => x.onclick = async e => { e.stopPropagation(); await api('/memory/' + x.dataset.id, { method: 'DELETE' }); renderHome(v); });
    el.querySelectorAll('.hphoto img').forEach(img => { img.style.cursor = 'zoom-in'; img.onclick = () => photoViewer(img.src); });
  });
  const onPick = (e, maxDim, q, path, okMsg) => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, maxDim / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const data = c.toDataURL('image/jpeg', q);
      const caption = prompt('Caption (opsional):') || '';
      api(path, { method: 'POST', body: { img: data, caption } }).then(r => {
        if (r.ok) { toast(okMsg); renderHome(v); } else toast(r.error || 'gagal simpan');
      });
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f);
  };
  const memPick = (e) => onPick(e, 800, .72, '/memory', 'Kenangan tersimpan 🖼️');
  const photoPick = (e) => onPick(e, 640, .62, '/photo', 'Foto terkirim 📸');
  $('#mfile').onchange = memPick;
  $('#mgal').onchange = memPick;
  $('#hfile').onchange = photoPick;
  $('#hgal').onchange = photoPick;
}

// ---------- MINI-CHAT ----------
let chatCache = [];
let replyToMsg = null; // pesan yang lagi di-reply di chat tab
const renderChatPrev = () => {
  const el = $('#chatPrev'); if (!el) return;
  el.innerHTML = chatCache.slice(-3).map(m => {
    const mine = m.mine ?? (m.uid === me?.user?.id);
    return `<div class="cpmsg ${mine ? 'me' : ''}"><b>${mine ? 'Kamu' : m.uid === 'ai' ? '✦ ' + esc(m.from || 'Bestie') : esc(m.from_name || pname())}</b>${m.kind === 'img' ? '<i>📷 foto</i>' : m.kind === 'stk' ? '<i>😽 stiker</i>' : esc(m.text)}</div>`;
  }).join('') || '<div class="hsub">belum ada chat — mulai ngobrol 💬<br><span style="font-size:11px;color:var(--rose)">✦ panggil bestie di sini: awali pesan dengan /ai</span></div>';
  el.onclick = e => { if (e.target.classList.contains('cimg')) { e.stopPropagation(); photoViewer(e.target.src); } else goTab('chat'); };
};
// meta json di couple_msgs: { reply, ai, chain } — parse lazy sekali per pesan
const cmeta = (m) => {
  if (m._meta !== undefined) return m._meta;
  let v = null;
  if (m.meta) {
    if (typeof m.meta === 'string') { try { v = JSON.parse(m.meta); } catch { v = null; } }
    else if (typeof m.meta === 'object') v = m.meta;
  }
  return (m._meta = v);
};
// nama penulis pesan buat quote/reply bar
const cmsgAuthor = (m) => {
  if (!m) return '?';
  const uid = m.uid ?? m.user_id;
  if (uid === 'ai' || m.kind === 'ai') return cmeta(m)?.ai || m.from || me?.user?.ai_name || 'Bestie';
  const mine = m.mine ?? (uid === me?.user?.id);
  return mine ? 'Kamu' : (m.from_name || m.from || pname());
};
const cmsgSnippet = (m) => !m ? '' : m.kind === 'img' ? '📷 foto' : m.kind === 'stk' ? '😽 stiker' : String(m.text || '').slice(0, 90);
const cquoteHtml = (m) => {
  const mt = cmeta(m);
  if (!mt?.reply) return '';
  const qm = chatCache.find(x => x.id === mt.reply);
  return `<div class="cquote" data-qid="${mt.reply}"><b>${esc(cmsgAuthor(qm))}</b><span>${esc(cmsgSnippet(qm) || 'pesan')}</span></div>`;
};
const cmsgRow = (m) => {
  const mine = m.mine ?? (m.uid === me?.user?.id);
  const q = cquoteHtml(m);
  if (m.uid === 'ai' || m.kind === 'ai') return `<div class="cmsg aimsg" ${m.id ? `data-mid="${m.id}"` : ''}><div class="aiava"><img src="/robot.png" alt=""></div><div class="cbub aibub"><b class="ainm">${esc(cmsgAuthor(m))}</b>${q}${esc(m.text)}<i>${msgTime(m.ts)}</i></div></div>`;
  if (m.kind === 'stk') return `<div class="cmsg stk ${mine ? 'me' : ''}" ${m.id ? `data-mid="${m.id}"` : ''}><div class="cstikwrap">${q}<img class="cstik" src="${esc(m.text)}"><i>${msgTime(m.ts)}</i>${mine && m.id ? `<b class="cmdel" data-id="${m.id}">×</b>` : ''}</div></div>`;
  const body = m.kind === 'img' ? `<img class="cimg" src="${esc(m.text)}">` : esc(m.text);
  return `<div class="cmsg ${mine ? 'me' : ''}" ${m.id ? `data-mid="${m.id}"` : ''}><div class="cbub">${q}${body}<i>${msgTime(m.ts)}</i>${mine && m.id ? `<b class="cmdel" data-id="${m.id}">×</b>` : ''}</div></div>`;
};
// pemisah tanggal — "Hari ini / Kemarin / 25 Nov"
const cdayLabel = ts => {
  const d = new Date(ts), now = new Date(), yest = new Date(Date.now() - 864e5);
  return d.toDateString() === now.toDateString() ? 'Hari ini' : d.toDateString() === yest.toDateString() ? 'Kemarin'
    : d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' });
};
const cdateRow = ts => `<div class="cdate"><span>${cdayLabel(ts)}</span></div>`;
const withDates = msgs => {
  let last = '', out = '';
  for (const m of msgs) {
    const dk = new Date(m.ts).toDateString();
    if (dk !== last) { last = dk; out += cdateRow(m.ts); }
    out += cmsgRow(m);
  }
  return out;
};
// delegation hapus chat — berlaku di mini-chat & modal
document.addEventListener('click', async (e) => {
  const d = e.target.closest('.cmdel');
  if (!d) return;
  e.stopPropagation();
  const r = await api('/msg/' + d.dataset.id, { method: 'DELETE' });
  if (r?.ok !== false) {
    chatCache = chatCache.filter(x => x.id !== d.dataset.id);
    d.closest('.cmsg')?.remove();
    toast('Pesan dihapus');
  }
});
// kirim foto di chat — resize 640 lalu kirim kind:'img'
const sendChatImg = (file) => {
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    const s = Math.min(1, 640 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    api('/msg', { method: 'POST', body: { text: c.toDataURL('image/jpeg', .65), kind: 'img' } }).then(r => { if (r.error) toast(r.error); });
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(file);
};
// chat = tab dedicated — halaman penuh di #view
function renderChatTab(v) {
  v.innerHTML = `<div class="chatpg">
    <div class="cphd">${avHtml(me.partner)}<div class="cpinfo"><b>${esc(pname())}</b><span id="cpStat">${partnerOnline ? 'online' : partnerSeen ? 'aktif ' + agoText(partnerSeen) : 'offline'}</span></div>
      <div class="cphd-btns"><button id="cmSrch" class="cpbtn" title="Cari pesan" aria-label="cari pesan">${icn('search')}</button><button id="cmBak" class="cpbtn" title="Backup chat" aria-label="backup chat">${icn('download')}</button></div></div>
    <div id="csbar" class="csbar" style="display:none"><input id="csIn" type="search" placeholder="🔍 cari pesan…" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search"><div id="csres" class="csres"></div></div>
    <div id="cmlist" class="cmlist">${withDates(chatCache) || `<div class="cpempty"><img class="emptyasc" src="/couple-phone.png" alt="">belum ada chat<br><i>sapa ${esc(pname())} duluan 👋</i><br><em style="font-size:11px;color:var(--rose);font-style:normal">✦ bestie bisa nimbrung di sini — awali pesan dengan /ai · tahan pesan buat membalas</em></div>`}</div>
    <div class="stkpanel" id="stkPanel" style="display:none">${me.user.gender ? ['wave','love','phone','cal'].map(p => `<img class="stkpick" src="${mascotFor(me.user, p)}" data-p="${p}">`).join('') + '<span class="stkdiv"></span>' : ''}${['love','wave','phone','cal'].map(p => `<img class="stkpick couple" src="/couple-${p}.png" data-p="${p}">`).join('')}</div>
    <div class="creplybar" id="cmRepBar" style="display:none"><span class="crb-t" id="cmRepTxt"></span><button id="cmRepX" aria-label="batal membalas">×</button></div>
    <div class="cpin"><button id="cmStk" class="cpbtn cpsticker" title="Kirim stiker" aria-label="kirim stiker"><img src="${mascotFor(me.user, 'wave')}" alt=""></button><button id="cmImg" class="cpbtn" title="Kirim foto" aria-label="kirim foto">${icn('camera')}</button><input id="cmIn" placeholder="Ketik pesan…" maxlength="500" autocomplete="off" enterkeyhint="send"><button id="cmSend" class="cpsend" aria-label="kirim pesan">${icn('send')}</button><input type="file" id="cmFile" accept="image/*" capture="environment" hidden></div>
  </div>`;
  const list = v.querySelector('#cmlist');
  list.scrollTop = list.scrollHeight;
  // reply-to: tahan pesan → bar membalas muncul di atas input
  const repBar = v.querySelector('#cmRepBar'), repTxt = v.querySelector('#cmRepTxt');
  const setReply = (m) => {
    replyToMsg = m;
    if (!m) { repBar.style.display = 'none'; return; }
    repTxt.innerHTML = `<b>↩ ${esc(cmsgAuthor(m))}</b>${esc(cmsgSnippet(m))}`;
    repBar.style.display = 'flex';
    v.querySelector('#cmIn').focus();
  };
  v.querySelector('#cmRepX').onclick = () => setReply(null);
  if (replyToMsg) setReply(replyToMsg);
  let lpT = null, lpOk = false;
  list.addEventListener('pointerdown', e => {
    if (e.target.closest('.cmdel, .cquote, .cimg, button')) return;
    const row = e.target.closest('.cmsg[data-mid]');
    if (!row) return;
    lpOk = false;
    clearTimeout(lpT);
    lpT = setTimeout(() => {
      lpOk = true;
      const m = chatCache.find(x => x.id === row.dataset.mid);
      if (m) { navigator.vibrate?.(25); setReply(m); }
    }, 450);
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointermove']) list.addEventListener(ev, () => clearTimeout(lpT), { passive: true });
  // tap quote → loncat ke pesan aslinya + flash
  list.addEventListener('click', e => {
    const qt = e.target.closest('.cquote');
    if (!qt) return;
    e.stopPropagation();
    const target = list.querySelector(`.cmsg[data-mid="${qt.dataset.qid}"]`);
    if (target) {
      target.scrollIntoView({ block: 'center', behavior: 'smooth' });
      target.classList.remove('flash');
      requestAnimationFrame(() => { target.classList.add('flash'); setTimeout(() => target.classList.remove('flash'), 1300); });
    } else toast('Pesan aslinya sudah di luar riwayat');
  });
  const send = async () => {
    const inp = v.querySelector('#cmIn'), t = inp.value.trim();
    if (!t) return;
    inp.value = '';
    const body = { text: t };
    if (replyToMsg?.id) body.reply = replyToMsg.id;
    setReply(null);
    const r = await api('/msg', { method: 'POST', body });
    if (r?.error) { inp.value = t; inp.focus(); toast('📴 Offline — pesan belum terkirim, coba lagi'); }
  };
  v.querySelector('#cmSend').onclick = send;
  let lastType = 0;
  v.querySelector('#cmIn').oninput = () => { const n = Date.now(); if (n - lastType > 2500 && socket?.connected) { lastType = n; socket.emit('chat:typing'); } };
  v.querySelector('#cmIn').onkeydown = e => { if (e.key === 'Enter') send(); };
  v.querySelector('#cmImg').onclick = () => v.querySelector('#cmFile').click();
  v.querySelector('#cmFile').onchange = e => { sendChatImg(e.target.files[0]); e.target.value = ''; };
  // stiker mascot — panel pose, tap langsung kirim
  const stkP = v.querySelector('#stkPanel');
  v.querySelector('#cmStk').onclick = () => { stkP.style.display = stkP.style.display === 'none' ? 'flex' : 'none'; if (stkP.style.display === 'flex') fxPop(stkP); };
  stkP.querySelectorAll('.stkpick').forEach(im => im.onclick = async () => {
    stkP.style.display = 'none';
    navigator.vibrate?.(30);
    ding('stk');
    const r = await api('/msg', { method: 'POST', body: { text: im.getAttribute('src'), kind: 'stk' } });
    if (r.error) toast(r.error);
  });
  list.onclick = e => { if (e.target.classList.contains('cimg')) photoViewer(e.target.src); };
  // double-tap stiker dia → mirror balik instan (mainan couple)
  list.ondblclick = async e => {
    if (!e.target.classList.contains('cstik')) return;
    const mine = e.target.closest('.cmsg')?.classList.contains('me');
    if (mine) return; // stiker sendiri nggak usah di-mirror
    navigator.vibrate?.([30, 40, 30]);
    toast('😽 dibalesin!');
    // pose gender di-swap ke genderku — couple pose tetap sama
    let path = e.target.getAttribute('src');
    const gm = path.match(/^\/m-(cewe|cowo)-(wave|love|phone|cal)\.png$/);
    if (gm && me.user.gender) path = `/m-${me.user.gender}-${gm[2]}.png`;
    const r = await api('/msg', { method: 'POST', body: { text: path, kind: 'stk' } });
    if (r.error) toast(r.error);
  };
  // scroll sampai bawah sendiri → pill "pesan baru" beres
  list.addEventListener('scroll', () => {
    if (list.scrollTop + list.clientHeight > list.scrollHeight - 60) list.parentElement.querySelector('.newmsg')?.remove();
  }, { passive: true });
  // 🔍 cari pesan — debounce, hasil dropdown
  const csbar = v.querySelector('#csbar'), csIn = v.querySelector('#csIn'), csres = v.querySelector('#csres');
  v.querySelector('#cmSrch').onclick = () => { const on = csbar.style.display === 'none'; csbar.style.display = on ? '' : 'none'; if (on) csIn.focus(); else csres.innerHTML = ''; };
  let csT = null;
  csIn.oninput = () => {
    clearTimeout(csT);
    csT = setTimeout(async () => {
      const q = csIn.value.trim();
      if (q.length < 2) { csres.innerHTML = ''; return; }
      const r = await api('/msgs/search?q=' + encodeURIComponent(q));
      csres.innerHTML = r.length ? r.map(m => `<div class="csitem" data-ts="${m.ts}"><b>${m.mine ? 'Kamu' : esc(m.from_name || '')}</b> ${esc(m.text.slice(0, 80))}<em>${agoText(m.ts)}</em></div>`).join('')
        : '<div class="hsub" style="padding:8px">nggak ketemu 😅</div>';
    }, 350);
  };
  // ⬇️ backup chat → .txt rapi
  v.querySelector('#cmBak').onclick = async () => {
    const all = await api('/msgs?n=5000');
    if (!all?.length) return toast('Belum ada chat buat di-backup');
    const txt = 'LYNX LIFE — arsip chat ' + me.user.name + ' & ' + pname() + '\n' + '='.repeat(40) + '\n\n'
      + all.map(m => `[${new Date(m.ts).toLocaleString('id-ID')}] ${m.from_name || (m.mine ? me.user.name : pname())}: ${m.kind === 'img' ? '📷 (foto)' : m.text}`).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' }));
    a.download = `lynx-chat-${todayKey()}.txt`; a.click(); URL.revokeObjectURL(a.href);
    localStorage.cw_last_bak = Date.now();
    toast(`${all.length} pesan di-backup 💾`);
  };
  // reminder backup mingguan — tiap Minggu sekali
  if (new Date().getDay() === 0 && localStorage.cw_bakhint !== todayKey() && (!localStorage.cw_last_bak || Date.now() - localStorage.cw_last_bak > 7 * 86400000)) {
    localStorage.cw_bakhint = todayKey();
    setTimeout(() => toast('💾 Minggu backup! Tap ⬇️ di atas buat simpan arsip chat kalian', 6000), 1500);
  }
}

// ---------- ULAR TANGGA — race ke 100, state di server ----------
let ultaState = null;
const ULTA_LAD = { 3: 39, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100 };
const ULTA_SNK = { 16: 6, 47: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78 };
function ultaOpen() {
  if (!ultaState) return;
  let el = $('.ultamodal');
  if (!el) {
    el = document.createElement('div'); el.className = 'wmodal ultamodal';
    el.innerHTML = `<div class="card" style="width:min(94vw,430px);max-width:430px;max-height:88vh;overflow-y:auto">
      <b>🐍 Ular Tangga</b>
      <div class="ultadice" id="ulDice">🎲</div>
      <div class="hsub" id="ulMsg" style="text-align:center;min-height:16px"></div>
      <div class="ultaboard" id="ulBoard"></div>
      <button id="ulRoll" class="mini" style="width:100%">🎲 Kocok!</button>
      <button id="ulEnd" class="ghost mini" style="width:100%;margin-top:6px">Tutup game</button></div>`;
    document.body.appendChild(el);
    el.querySelector('#ulRoll').onclick = () => { socket.emit('ulta:roll'); navigator.vibrate?.(80); };
    el.querySelector('#ulEnd').onclick = () => { socket.emit('ulta:end'); el.remove(); ultaState = null; };
    el.onclick = e => { if (e.target === el) el.remove(); };
  }
  const s = ultaState, bd = el.querySelector('#ulBoard');
  const [a, b] = s.order || [];
  const nm = (uid) => uid === me.user.id ? 'kamu' : (me.partner?.name || 'dia');
  // board 10x10 — baris ganjil ular (zigzag), sel 1 di kiri bawah
  let cells = '';
  for (let i = 0; i < 10; i++) {
    const r = 9 - i;
    for (let c = 0; c < 10; c++) {
      const n = r * 10 + (r % 2 === 0 ? c + 1 : 10 - c);
      const cls = (n === 100 ? 'fin ' : '') + (ULTA_LAD[n] ? 'lad ' : '') + (ULTA_SNK[n] ? 'snk ' : '') + ((i + c) % 2 ? 'alt' : '');
      cells += `<div class="ultacell ${cls}"><i>${n === 1 ? '🚩' : n === 100 ? '🏁' : n}</i></div>`;
    }
  }
  // gambar koneksi — tangga = rel + anak tangga, ular = liuk + kepala
  const ctr = (n) => { const r = Math.floor((n - 1) / 10), c = r % 2 === 0 ? (n - 1) % 10 : 9 - ((n - 1) % 10); return [c + .5, 9 - r + .5]; };
  let svg = '<svg class="ultasvg" viewBox="0 0 10 10" preserveAspectRatio="none">';
  for (const [bot, top] of Object.entries(ULTA_LAD)) {
    const [x1, y1] = ctr(+bot), [x2, y2] = ctr(top);
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), px = -dy / L * .14, py = dx / L * .14;
    svg += `<line x1="${x1 + px}" y1="${y1 + py}" x2="${x2 + px}" y2="${y2 + py}" class="ulad"/>`;
    svg += `<line x1="${x1 - px}" y1="${y1 - py}" x2="${x2 - px}" y2="${y2 - py}" class="ulad"/>`;
    const steps = Math.max(3, Math.round(L * 2));
    for (let i = 1; i < steps; i++) {
      const f = i / steps, ax = x1 + dx * f, ay = y1 + dy * f;
      svg += `<line x1="${ax + px}" y1="${ay + py}" x2="${ax - px}" y2="${ay - py}" class="uladr"/>`;
    }
  }
  for (const [head, tail] of Object.entries(ULTA_SNK)) {
    const [x1, y1] = ctr(+head), [x2, y2] = ctr(tail);
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), px = -dy / L * .5, py = dx / L * .5;
    const ax = x1 + dx * .33, ay = y1 + dy * .33, bx = x1 + dx * .66, by = y1 + dy * .66;
    svg += `<path d="M${x1} ${y1} C ${ax + px} ${ay + py}, ${bx - px} ${by - py}, ${x2} ${y2}" class="usnk"/>`;
    svg += `<circle cx="${x1}" cy="${y1}" r=".12" class="usnkh"/>`;
  }
  if (!bd.dataset.built) {
    bd.innerHTML = cells + svg + '</svg><div class="ultoklayer" id="ulToks"></div>';
    bd.dataset.built = '1';
  }
  const my = s.turn === me.user.id;
  el.querySelector('#ulRoll').disabled = !my || !!s.win;
  el.querySelector('#ulRoll').textContent = s.win ? '🏁 selesai' : my ? '🎲 Kocok! (giliran kamu)' : `⏳ giliran ${nm(s.turn)}…`;
  el.querySelector('#ulMsg').innerHTML = s.win
    ? `🎉 <b>${esc(nm(s.win))}</b> nyampe 100 — menang!${s.win === me.user.id ? ' 😼' : ''}`
    : s.last ? `${esc(s.last.name)} kocok <b>${s.last.dice}</b>${s.last.msg ? ' · ' + esc(s.last.msg) : ''}` : 'yang mulai game kocok duluan 🎲';
  ultaSync(s, el);
}
// ---------- animasi bidak + dadu ular tangga ----------
const ULDFACE = [1,2,3,4,5,6].map(n => `<img class="uldieimg" src="/pixel/die-${n}.png" alt="${n}">`);
let ultaShown = {};   // uid -> sel yang sedang TERLIHAT di board
let ultaTL = {};      // uid -> timeline gsap aktif
let ultaLastSeen = null; // JSON roll terakhir yang sudah dianimasikan
let ultaWinDone = false;
const ulXY = (n) => { const r = Math.floor((n - 1) / 10), c = r % 2 === 0 ? (n - 1) % 10 : 9 - ((n - 1) % 10); return [(c + .5) * 10, (9 - r + .5) * 10]; };
function ulPlace(tok, n) { const [x, y] = ulXY(n); tok.style.left = x + '%'; tok.style.top = y + '%'; }
function ulDiceShow(el, face, animate) {
  const d = el.querySelector('#ulDice'); if (!d) return;
  if (!animate || !G) { d.innerHTML = `<span class="uldie">${face}</span>`; return; }
  // kocok visual — angka acak cepat lalu mendarat di hasil asli
  let i = 0;
  const cyc = setInterval(() => { if (!document.body.contains(d)) return clearInterval(cyc); d.innerHTML = `<span class="uldie">${ULDFACE[i++ % 6]}</span>`; }, 70);
  G.fromTo(d, { rotation: -18, scale: .75 }, { rotation: 18, scale: 1.08, duration: .16, yoyo: true, repeat: 5, ease: 'sine.inOut' });
  setTimeout(() => {
    clearInterval(cyc);
    d.innerHTML = `<span class="uldie">${face}</span>`;
    G.fromTo(d, { scale: 1.35 }, { scale: 1, duration: .4, ease: 'back.out(2.2)' });
  }, 820);
}
function ultaSync(s, el) {
  const layer = el.querySelector('#ulToks'); if (!layer) return;
  const rollKey = s.last ? JSON.stringify(s.last) + '|' + (s.pos ? Object.values(s.pos).join(',') : '') : null;
  const isNewRoll = !!s.last && rollKey !== ultaLastSeen;
  // siapa yang bergerak: posisinya beda dari yang tampil
  const mover = isNewRoll ? (s.order || []).find(uid => ultaShown[uid] != null && ultaShown[uid] !== s.pos[uid]) : null;
  for (const uid of (s.order || [])) {
    let tok = layer.querySelector(`[data-uid="${uid}"]`);
    if (!tok) {
      tok = document.createElement('div');
      tok.className = 'ultok ' + (uid === s.order[0] ? 'a' : 'b');
      tok.dataset.uid = uid;
      tok.innerHTML = `<span class="ultokin">${avTok(uid)}</span>`;
      layer.appendChild(tok);
      ulPlace(tok, s.pos[uid]); ultaShown[uid] = s.pos[uid];
    }
    const logical = s.pos[uid], shown = ultaShown[uid];
    if (shown == null) { ulPlace(tok, logical); ultaShown[uid] = logical; continue; }
    if (logical === shown) continue;
    if (uid === mover && s.last) {
      ultaAnimMove(tok, uid, shown, s.last.dice, logical);
    } else {
      // bukan bagian roll ini — snap (mis. join telat / state koreksi)
      if (ultaTL[uid]) ultaTL[uid].kill();
      ulPlace(tok, logical); ultaShown[uid] = logical;
    }
  }
  if (isNewRoll) {
    ultaLastSeen = rollKey;
    ulDiceShow(el, ULDFACE[(s.last.dice || 1) - 1], true);
  } else if (s.last) {
    ulDiceShow(el, ULDFACE[(s.last.dice || 1) - 1], false);
  }
  if (s.win && !ultaWinDone) { ultaWinDone = true; heartRain(28); navigator.vibrate?.([200, 100, 200, 100, 300]); }
  if (!s.win) ultaWinDone = false;
}
function ultaAnimMove(tok, uid, from, dice, final) {
  if (ultaTL[uid]) ultaTL[uid].kill();
  // target sebelum ular/tangga — persis rumus server (mantul kalau lewat 100)
  let inter = from + dice;
  if (inter > 100) inter = 100 - (inter - 100);
  const inner = tok.firstElementChild;
  const tl = G ? G.timeline({ delay: .85, onComplete: () => { ultaShown[uid] = final; } }) : null;
  if (!tl) { ulPlace(tok, final); ultaShown[uid] = final; return; }
  // jalan selangkah demi selangkah dengan hop kecil — mulai setelah dadu mendarat
  const steps = [];
  const dir = inter >= from ? 1 : -1;
  for (let n = from + dir; dir > 0 ? n <= inter : n >= inter; n += dir) steps.push(n);
  if (!steps.length && inter !== from) steps.push(inter);
  steps.forEach((n, idx) => {
    const [x, y] = ulXY(n);
    tl.to(tok, { left: x + '%', top: y + '%', duration: .15, ease: 'none' }, idx * .15);
    tl.to(inner, { y: -7, duration: .075, yoyo: true, repeat: 1, ease: 'power1.out' }, idx * .15);
  });
  let t = steps.length * .15 + .05;
  // transit ular/tangga — meluncur/naik langsung ke sel final
  if (final !== inter) {
    const [fx, fy] = ulXY(final);
    const snakey = final < inter;
    tl.to(tok, { left: fx + '%', top: fy + '%', duration: .75, ease: snakey ? 'power2.in' : 'power2.out' }, t);
    if (snakey) tl.to(inner, { rotation: 22, duration: .12, yoyo: true, repeat: 5, ease: 'sine.inOut' }, t)
                 .to(inner, { rotation: 0, duration: .1 }, t + .75);
    else tl.to(inner, { scale: 1.25, duration: .3, yoyo: true, repeat: 1, ease: 'back.out(2)' }, t + .3);
    t += .8;
  }
  tl.to(inner, { scale: 1.18, duration: .12, yoyo: true, repeat: 1, ease: 'power1.out' }, t); // landing pop
  ultaTL[uid] = tl;
}
const avTok = (uid) => {
  const u = uid === me.user.id ? me.user : me.partner;
  if (u?.avatar?.startsWith('data:')) return `<img src="${esc(u.avatar)}">`;
  if (u?.gender) return `<img class="ultamasc" src="/m-${u.gender}-wave.png" alt="">`;
  return esc(u?.avatar || (u?.name || '?')[0].toUpperCase());
};
// maskot lynx — wajah kecil ekspresif (idle/happy/sleep/letter)
function photoViewer(src) {
  const el = document.createElement('div'); el.className = 'wmodal';
  el.style.background = 'rgba(5,15,30,.94)';
  el.innerHTML = `<div class="pvwrap"><img src="${esc(src)}" style="max-width:94vw;max-height:80vh;border-radius:14px;box-shadow:0 10px 60px rgba(0,0,0,.6)">
    <div class="pvbar"><button id="pvDl" class="pvbtn">⬇️ Simpan</button><button id="pvX" class="pvbtn">✕ Tutup</button></div></div>`;
  el.onclick = (e) => { if (!e.target.closest('.pvbar')) el.remove(); };
  el.querySelector('#pvDl').onclick = () => {
    const a = document.createElement('a'); a.href = src;
    a.download = 'lynx-' + new Date().toISOString().slice(0, 10) + '.jpg';
    a.click(); toast('📥 Foto disimpan');
  };
  el.querySelector('#pvX').onclick = () => el.remove();
  document.body.appendChild(el);
}

const aiName = () => me?.user?.ai_name || 'AI';
const pname = () => me?.user?.pet_name || me?.partner?.name || '—'; // panggilan sayang
// mascot per gender — lynx pink (cewe) / ungu (cowo); fallback logo couple
const mascotFor = (u, pose = 'wave') => u?.gender ? `/m-${u.gender}-${pose}.png` : '/logo-badge.png';
const av = (u) => u?.avatar || (u?.name || '?')[0].toUpperCase();
// avatar bisa emoji atau foto dari galeri (data URL)
const avHtml = (u, cls = '') => u?.avatar?.startsWith('data:')
  ? `<span class="avatar ${cls}"><img src="${esc(u.avatar)}" alt=""></span>`
  : `<span class="avatar ${cls}">${esc(av(u))}</span>`;
const avMarker = (u) => u?.avatar?.startsWith('data:')
  ? `<img src="${esc(u.avatar)}" style="width:100%;height:100%;border-radius:50%;object-fit:cover">`
  : esc(av(u));

// ---------- CROP AVATAR — geser & zoom sampai pas ----------
function cropAvatar(img, settingsEl) {
  const BOX = 260;
  const ov = document.createElement('div');
  ov.className = 'cropov';
  ov.innerHTML = `<div class="wcard cropcard">
    <b>Pasang foto profil</b>
    <div class="hsub">geser & zoom sampai pas di lingkaran</div>
    <div class="cropbox"><img src="${img.src}"></div>
    <input type="range" min="1" max="3" step="0.01" value="1" id="cropZ" style="width:100%">
    <div class="hqin"><button id="cropNo" class="mini ghost">Batal</button><button id="cropOk" class="mini" style="flex:1">✂️ Pasang</button></div>
  </div>`;
  document.body.appendChild(ov);
  const box = ov.querySelector('.cropbox'), im = ov.querySelector('.cropbox img'), z = ov.querySelector('#cropZ');
  const base = Math.max(BOX / img.width, BOX / img.height);
  let scale = base, x = (BOX - img.width * scale) / 2, y = (BOX - img.height * scale) / 2;
  const draw = () => {
    x = Math.min(0, Math.max(BOX - img.width * scale, x));
    y = Math.min(0, Math.max(BOX - img.height * scale, y));
    im.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
  };
  draw();
  z.oninput = () => {
    const ns = base * (+z.value);
    x -= (img.width * (ns - scale)) / 2; y -= (img.height * (ns - scale)) / 2;
    scale = ns; draw();
  };
  let drag = null;
  box.onpointerdown = e => { drag = { sx: e.clientX - x, sy: e.clientY - y }; box.setPointerCapture(e.pointerId); };
  box.onpointermove = e => { if (drag) { x = e.clientX - drag.sx; y = e.clientY - drag.sy; draw(); } };
  box.onpointerup = box.onpointercancel = () => drag = null;
  ov.querySelector('#cropNo').onclick = () => ov.remove();
  ov.querySelector('#cropOk').onclick = async () => {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const s = BOX / scale;
    c.getContext('2d').drawImage(img, -x / scale, -y / scale, s, s, 0, 0, 96, 96);
    const url = c.toDataURL('image/jpeg', .85);
    me.user.avatar = url;
    $('#myAv').innerHTML = `<img src="${url}" alt="">`;
    settingsEl.querySelectorAll('.avpick').forEach(b => b.classList.remove('on'));
    await api('/profile', { method: 'POST', body: { avatar: url } });
    ov.remove();
    toast('Avatar dari galeri dipasang 📷');
  };
}
const isQuiet = () => { // jam tenang — ping & getar ditahan
  const f = me?.user?.dnd_from, t = me?.user?.dnd_to;
  if (f == null || t == null) return false;
  const h = new Date().getHours();
  return f <= t ? (h >= f && h < t) : (h >= f || h < t);
};
const bdayIn = (b) => { // hari menuju ultah (0 = hari ini), null kalau nggak diisi
  if (!b) return null;
  const n = new Date(), parts = String(b).slice(0, 10).split('-').map(Number);
  if (parts.length < 3) return null;
  const today = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  let t = new Date(n.getFullYear(), parts[1] - 1, parts[2]);
  if (t < today) t = new Date(n.getFullYear() + 1, parts[1] - 1, parts[2]);
  return Math.round((t - today) / 86400000);
};
const nextOcc = (s) => { // jadwal berulang → waktu occurrence berikutnya
  if (!s.repeat) return s.start_time;
  const step = s.repeat === 'daily' ? 86400000 : 7 * 86400000;
  let t = s.start_time;
  while (t + 3600000 < Date.now()) t += step;
  return t;
};
const sinceTs = () => me.pair.since || me.pair.created_at;
const daysTogether = () => Math.floor((Date.now() - sinceTs()) / 86400000) + 1;
const nextMonthsary = () => {
  const c = new Date(sinceTs()), n = new Date();
  let m = new Date(n.getFullYear(), n.getMonth(), c.getDate());
  if (m <= n) m = new Date(n.getFullYear(), n.getMonth() + 1, c.getDate());
  const months = (m.getFullYear() - c.getFullYear()) * 12 + (m.getMonth() - c.getMonth());
  return { months, days: Math.ceil((m - n) / 86400000) };
};
// ---------- XOXO ----------
let tttG = null, tttMark = null;
function renderTtt(g) {
  const box = $('#tttBoard'), st = $('#tttState'), btn = $('#tttBtn');
  if (!box) return; // tab kangen belum kebuka — state tetap kesimpen di tttG
  box.style.display = 'grid';
  const prev = window._tttPrev || [];
  box.innerHTML = g.board.map((v, i) => `<button class="tttc ${v}${v && v !== prev[i] ? ' tttp' : ''}" data-i="${i}">${v ? `<img class="tttmark" src="/pixel/xoxo-${v}.png" alt="${v}">` : ''}</button>`).join('');
  window._tttPrev = g.board.slice();
  box.querySelectorAll('.tttc').forEach(b => b.onclick = () => { if (!g.board[+b.dataset.i]) socket.emit('ttt:move', { cell: +b.dataset.i }); }); // img tak punya textContent — cek board, bukan isi sel
  if (g.done) {
    st.textContent = g.winner === 'draw' ? '🤝 seri!' : g.winner === tttMark ? '🎉 KAMU MENANG!' : `😆 ${pname()} menang!`;
    btn.textContent = '🔁 Main lagi'; btn.style.display = '';
    if (g.winner === tttMark) { heartRain(25); ding(); navigator.vibrate?.([200, 100, 200]); }
  } else {
    st.textContent = g.turn === tttMark ? '✨ giliran kamu' : `giliran ${pname()}…`;
    btn.style.display = 'none';
  }
}

// ---------- ⚡ ADU CEPAT ----------
function renderTap(g) {
  window._tapG = g;
  const st = $('#tapState'), btn = $('#tapBtn'), hit = $('#tapHit');
  if (!st) return;
  if (g.phase === 'wait') { st.textContent = 'siap-siap… tunggu ⚡'; btn.style.display = 'none'; hit.style.display = ''; hit.classList.remove('go'); }
  else if (g.phase === 'go') { st.textContent = 'GO! TAP SEKARANG!'; hit.classList.add('go'); navigator.vibrate?.(80); }
  else if (g.phase === 'done') {
    hit.style.display = 'none'; btn.style.display = ''; btn.textContent = 'Lagi!';
    if (g.ms) st.textContent = g.winner === me.user.id ? `🏆 kamu menang — ${g.ms} ms! gila cepet` : `😆 ${g.winName} menang — ${g.ms} ms`;
    else st.textContent = g.msg || 'seri';
    if (g.winner === me.user.id) { heartRain(20); ding(); navigator.vibrate?.([150, 80, 150]); }
    setTimeout(() => { window._tapG = null; }, 3000);
  }
}

// ---------- 💞 DUA HATI ----------
function renderMatch(g) {
  window._matchG = g;
  const st = $('#matchState'), btn = $('#matchBtn'), opts = $('#matchOpts');
  if (!st) return;
  if (g.phase === 'pick') {
    st.innerHTML = `<b>${esc(g.q)}</b>${g.streak ? ` <span class="mstreak">🔥 ${g.streak} klop!</span>` : ''}`;
    btn.style.display = 'none'; opts.style.display = '';
    opts.innerHTML = `<button class="mopt" data-s="a">${esc(g.a)}</button><button class="mopt" data-s="b">${esc(g.b)}</button>`;
    if (G) G.fromTo(opts.children, { scale: .7, opacity: 0 }, { scale: 1, opacity: 1, duration: .35, stagger: .08, ease: 'back.out(2)', clearProps: 'opacity,transform' });
  } else if (g.phase === 'picked') { st.textContent = `${g.who} udah milih — giliranmu!`; }
  else if (g.phase === 'done') {
    opts.style.display = 'none'; btn.style.display = ''; btn.textContent = 'Lagi!';
    const my = g.mine[me.user.id], their = g.mine[me.partner?.id];
    const pickTxt = s => s === 'a' ? g.a : g.b;
    st.innerHTML = `${g.match ? '💞 KLOP!' : '💔 beda…'} kamu ${esc(pickTxt(my))} · dia ${esc(pickTxt(their))}${g.streak >= 2 ? `<br><span class="mstreak">🔥 ${g.streak} klop beruntun!</span>` : ''}`;
    if (g.match) { heartRain(25); ding(); }
    setTimeout(() => { window._matchG = null; }, 4000);
  }
}

// ---------- 🃏 MEMORY EMOJI ----------
// batch 32: wajah kartu pixel — server tetap kirim emoji sebagai key, client render sprite
const MEMPIX = { '💜': 'mem-heart', '🌙': 'prop-moon', '⭐': 'mem-star', '🍓': 'mem-strawberry', '🐱': 'mem-cat', '🎀': 'mem-ribbon', '🌈': 'mem-rainbow', '🍩': 'mem-donut' };
const memFace = e => MEMPIX[e] ? `<img class="mempix" src="/pixel/${MEMPIX[e]}.png" alt="">` : (e || '');
function renderMem(g) {
  window._memG = g;
  const box = $('#memBoard'), st = $('#memState'), btn = $('#memBtn'), sc = $('#memScore');
  if (!box) return;
  box.style.display = 'grid';
  box.innerHTML = g.cells.map((e, i) => {
    const m = g.matched.includes(i);
    return `<button class="memcell ${m ? 'done' : e ? 'on' : ''}" data-i="${i}" ${m ? 'data-done="1"' : ''}>${memFace(e)}</button>`;
  }).join('');
  const sa = g.scores?.[me.user.id] || 0, sb = g.scores?.[me.partner?.id] || 0;
  if (sc) sc.textContent = `kamu ${sa} · ${pname()} ${sb}`;
  if (g.done) {
    st.textContent = g.winner === 'draw' ? `🤝 seri ${sa}–${sb}!` : g.winner === me.user.id ? `🎉 KAMU MENANG ${sa}–${sb}!` : `😆 ${pname()} menang ${sb}–${sa}`;
    btn.textContent = '🔁 Main lagi'; btn.style.display = '';
    if (g.winner === me.user.id) { heartRain(25); ding(); navigator.vibrate?.([150, 80, 150]); }
    setTimeout(() => { window._memG = null; }, 4000);
  } else {
    st.textContent = g.turn === me.user.id ? '✨ giliran kamu — buka 2 kartu' : `giliran ${pname()}…`;
    btn.style.display = 'none';
  }
}

// ---------- 🔢 DUEL ANGKA ----------
function renderDnum(g) {
  window._dnumG = g;
  const st = $('#dnumState'), btn = $('#dnumBtn'), row = $('#dnumRow');
  if (!st) return;
  if (g.phase === 'pick') {
    st.innerHTML = `🎯 target rahasia <b>1–100</b> — tebak paling dekat!`;
    btn.style.display = 'none'; row.style.display = '';
  } else if (g.phase === 'picked') {
    st.textContent = `${g.who} udah nebak — giliranmu!`;
  } else if (g.phase === 'done') {
    row.style.display = 'none'; btn.style.display = ''; btn.textContent = '🔁 Lagi!';
    const mine = g.picks?.[me.user.id], theirs = g.picks?.[me.partner?.id];
    st.innerHTML = `🎯 target <b>${g.target}</b><br>kamu <b>${mine}</b> · ${esc(pname())} <b>${theirs}</b><br>${g.winner === 'draw' ? '🤝 seri!' : g.winner === me.user.id ? '🏆 KAMU MENANG!' : '😆 ' + esc(pname()) + ' menang!'}`;
    if (g.winner === me.user.id) { heartRain(20); ding(); }
    setTimeout(() => { window._dnumG = null; }, 5000);
  }
}

// ---------- PHONE MAP ----------
let pinLayer = null;
async function loadPins() {
  if (!map) return;
  const pins = await api('/pins'); if (!pins) return;
  pinLayer?.remove(); pinLayer = null;
  const chipsEl = $('#pinChips');
  if (chipsEl) {
    chipsEl.innerHTML = pins.length
      ? pins.map(p => `<button class="pinchip" data-lat="${+p.lat}" data-lng="${+p.lng}">📌 ${esc(p.name)}<i>${p.mine ? 'kamu' : esc(p.by_name)}</i></button>`).join('')
      : `<span class="pinhint">📌 tandai tempat favorit kalian lewat tombol di atas</span>`;
    chipsEl.querySelectorAll('.pinchip').forEach(c => c.onclick = () => { map.flyTo([+c.dataset.lat, +c.dataset.lng], 16); });
  }
  if (!pins.length) return;
  pinLayer = L.layerGroup().addTo(map);
  pins.forEach(p => {
    const m = L.marker([p.lat, p.lng], { icon: mkIcon('#ff8fb1', p.img ? '🖼️' : '📌') }).addTo(pinLayer);
    m.bindTooltip(`${esc(p.name)} · ${p.mine ? 'kamu' : esc(p.by_name)}`, { direction: 'top' });
    m.on('click', () => pinModal(p));
  });
}
// 📌 pin kenangan — tap marker → lihat/tempel foto momen di tempat itu
function pinModal(p) {
  const el = document.createElement('div'); el.className = 'wmodal';
  el.innerHTML = `<div class="wbox card" style="width:min(88vw,340px);text-align:center">
    <b style="font-size:17px">📌 ${esc(p.name)}</b>
    <div class="muted" style="font-size:12px">ditandai ${p.mine ? 'kamu' : esc(p.by_name)}</div>
    ${p.img ? `<img src="${esc(p.img)}" style="width:100%;border-radius:14px;margin:10px 0;cursor:zoom-in" class="pimg">` : '<div class="hsub" style="margin:12px 0">belum ada foto kenangan di sini — tempel satu yuk 📷</div>'}
    <div class="hqin" style="gap:8px">
      <button id="pCam" class="mini ghost" style="flex:1">📷 Kamera</button>
      <button id="pGal" class="mini ghost" style="flex:1">🖼️ Galeri</button>
    </div>
    ${p.mine ? '<button id="pDel" class="mini ghost">🗑 Hapus pin</button>' : ''}
    <button id="pCls" class="ghost mini">Tutup</button>
    <input id="pfile" type="file" accept="image/*" hidden><input id="pcamf" type="file" accept="image/*" capture="environment" hidden></div>`;
  document.body.appendChild(el);
  el.querySelector('.pimg')?.addEventListener('click', ev => photoViewer(ev.target.src));
  el.querySelector('#pCls').onclick = () => el.remove();
  el.onclick = e => { if (e.target === el) el.remove(); };
  el.querySelector('#pDel')?.addEventListener('click', async () => { await api('/pin/' + p.id, { method: 'DELETE' }); toast('Pin dihapus'); el.remove(); loadPins(); });
  const pick = (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 640 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      api('/pin/' + p.id + '/photo', { method: 'PUT', body: { img: c.toDataURL('image/jpeg', .7) } }).then(r => {
        if (r.ok) { toast('Foto kenangan ditempel 📌🖼️'); el.remove(); loadPins(); } else toast(r.error || 'gagal');
      });
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f);
  };
  el.querySelector('#pCam').onclick = () => el.querySelector('#pcamf').click();
  el.querySelector('#pGal').onclick = () => el.querySelector('#pfile').click();
  el.querySelector('#pfile').onchange = pick;
  el.querySelector('#pcamf').onchange = pick;
}
function initMap() {
  if (typeof L === 'undefined') { $('#view').innerHTML = '<div class="muted" style="padding:40px">Peta gagal dimuat — cek koneksi internet</div>'; return; }
  mapUserMoved = false;
  map = L.map('map', { zoomControl: false }).setView([-6.2, 106.8], 13);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  // user udah geser/zoom sendiri → auto-fit berhenti biar nggak "balik terus"
  map.on('dragstart zoomstart', () => { mapUserMoved = true; });
  // OSM tiles + tint custom via CSS (look "buatan kita" tanpa API key — CARTO sekarang butuh key)
  L.tileLayer('/api/tile/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
  if (myLoc) { markers.me = L.marker([myLoc.lat, myLoc.lng], { icon: mkPin(me.user, '#4fd8c0', avMarker(me.user)) }).addTo(map); map.setView([myLoc.lat, myLoc.lng], 15); }
  api('/partner/location').then(d => { if (d?.lat != null) { partnerLoc = d; lastSync = Date.now(); updatePartnerMarkers(d); if (d.trail?.length) { trailLine?.remove(); trailLine = L.polyline(d.trail.map(t => [t.lat, t.lng]), { color: '#5cc8ff', weight: 3, opacity: .5, dashArray: '6 8' }).addTo(map); } } });
  loadPins();
  renderWxStrip();
  renderPrStrip();
}
// label WMO → Indonesia, cuaca berdua berdampingan — kerasa jaraknya
function wxLabel(code) {
  if (code === 0) return ['☀️', 'cerah'];
  if (code <= 2) return ['⛅', 'berawan tipis'];
  if (code === 3) return ['☁️', 'mendung'];
  if (code <= 48) return ['🌫️', 'berkabut'];
  if (code <= 57) return ['🌦️', 'gerimis'];
  if (code <= 67) return ['🌧️', 'hujan'];
  if (code <= 77) return ['🌨️', 'salju'];
  if (code <= 82) return ['🌧️', 'hujan deras'];
  if (code <= 86) return ['🌨️', 'salju deras'];
  return ['⛈️', 'badai'];
}
function renderWxStrip() {
  const el = document.getElementById('wxstrip'); if (!el) return;
  api('/weather').then(w => {
    if (!w || (!w.me && !w.partner)) { el.style.display = 'none'; return; }
    const card = (x, siapa, nama) => {
      if (!x) return '';
      const [ic, lbl] = wxLabel(x.code);
      return '<div class="wxcard"><div class="wxbig">' + ic + '</div><div class="wxinfo"><b>' + x.t + '° ' + lbl + '</b><span>' + esc(nama) + ' · 💧' + x.hum + '%</span></div></div>';
    };
    el.innerHTML = card(w.me, 'kamu', 'kotamu') + card(w.partner, 'dia', 'kota ' + pname());
  }).catch(() => { el.style.display = 'none'; });
}

// ---------- PRAYER STRIP — jadwal sholat berdua (MyQuran via server) ----------
// Countdown cuma di kartu sendiri: jam HP == jam kota sendiri (tz auto-update pas travelling),
// sedangkan tz kota dia tidak diketahui pasti — tampilkan jamnya saja biar nggak menyesatkan.
let prTimer = null, prOpen = false;
const PR_ORDER = [['subuh', 'Subuh'], ['terbit', 'Terbit'], ['dzuhur', 'Dzuhur'], ['ashar', 'Ashar'], ['maghrib', 'Maghrib'], ['isya', 'Isya']];
const prMin = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + m; };
function nextPrayer(times) {
  const cur = new Date().getHours() * 60 + new Date().getMinutes();
  for (const [k, label] of PR_ORDER) if (times[k] && prMin(times[k]) > cur) return { k, label, time: times[k], inMin: prMin(times[k]) - cur };
  return { k: 'subuh', label: 'Subuh', time: times.subuh, inMin: (24 * 60 - cur) + prMin(times.subuh) };
}
const prAgo = m => m < 60 ? m + ' mnt lagi' : (m % 60 ? Math.floor(m / 60) + ' jam ' + (m % 60) + ' mnt lagi' : Math.floor(m / 60) + ' jam lagi');
function renderPrStrip() {
  const el = document.getElementById('prstrip'); if (!el) return;
  clearTimeout(prTimer);
  api('/prayer').then(d => {
    if (!d || (!d.me && !d.partner)) { el.style.display = 'none'; return; }
    el.style.display = '';
    const card = (x, nama, mine) => {
      if (!x) return '';
      const nx = nextPrayer(x.times);
      return '<button type="button" class="prcard"><span class="wxbig pric">' + icn('mosque') + '</span><span class="wxinfo"><b>' + nx.label + ' ' + nx.time.replace(':', '.') + '</b><span>' + esc(nama) + (mine ? ' · ' + prAgo(nx.inMin) : '') + '</span></span></button>';
    };
    // panel jadwal lengkap: baris waktu, kolom per kota — rata grid, tidak bertumpuk
    const cols = [['me', 'kotamu'], ['partner', 'kota ' + pname()]].filter(([k]) => d[k]);
    const nxKey = d.me ? nextPrayer(d.me.times).k : null;
    const head = '<span class="ph"></span>' + cols.map(([, n]) => '<span class="ph">' + esc(n) + '</span>').join('');
    const rows = PR_ORDER.map(([k, label]) => '<span class="pl' + (k === nxKey ? ' on' : '') + '">' + label + '</span>' + cols.map(([ck]) => '<span class="pt' + (k === nxKey ? ' on' : '') + '">' + (d[ck].times[k] || '-').replace(':', '.') + '</span>').join('')).join('');
    el.innerHTML = '<div class="prcards">' + card(d.me, 'kotamu', true) + card(d.partner, 'kota ' + pname(), false) + '</div><div class="prpanel" style="grid-template-columns:auto ' + cols.map(() => '1fr').join(' ') + '">' + head + rows + '</div>';
    el.classList.toggle('open', prOpen);
    el.querySelector('.prcards').onclick = () => { prOpen = !prOpen; el.classList.toggle('open', prOpen); };
    // refresh tiap menit selama strip masih nempel di DOM — countdown jalan terus
    prTimer = setTimeout(() => { if (el.isConnected) renderPrStrip(); }, 60000);
  }).catch(() => { el.style.display = 'none'; });
}

// ---------- SCHEDULE ----------
async function loadSchedules() {
  await syncSched();
  const now = Date.now();
  const until = (t) => { const m = Math.round((t - now) / 60000); if (m <= 0) return 'sekarang'; if (m < 60) return m + ' mnt lagi'; if (m < 1440) return Math.round(m / 60) + ' jam lagi'; return Math.round(m / 1440) + ' hari lagi'; };
  const tmr = new Date(now + 86400000);
  const dayLabel = (d) => d.toDateString() === new Date().toDateString() ? '📍 Hari ini' : d.toDateString() === tmr.toDateString() ? 'Besok' : d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' });
  const items = schedCache.map(s => ({ s, t: nextOcc(s) })).sort((a, b) => a.t - b.t);
  let html = '', lastDay = '';
  for (const { s, t } of items) {
    const d = new Date(t), dl = dayLabel(d);
    if (dl !== lastDay) { html += `<div class="dayh">${dl}</div>`; lastDay = dl; }
    const active = t <= now && (s.end_time || t + 3600000) > now;
    html += `<div class="item ${active ? 'now' : ''}">
      <div class="itemtime"><b>${d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</b><span>${s.repeat ? '🔁' : ''}</span></div>
      <div class="itembody"><div>${sicon(s.title)} ${esc(s.title)}</div><span class="chip ${active ? 'live' : ''}">${active ? '🔥 berlangsung sekarang' : '⏳ ' + until(t)}</span></div>
      <button class="del" data-id="${s.id}" title="Hapus">🗑</button></div>`;
  }
  const sl = $('#slist'); if (!sl) return;
  sl.innerHTML = html || `<div class="empty"><img class="empty-art" src="/couple-cal.png" alt=""><b>Belum ada jadwal</b><p>Tambah jadwal bareng ${esc(pname())}</p></div>`;
  document.querySelectorAll('.del').forEach(b => b.onclick = async () => { await api('/schedules/' + b.dataset.id, { method: 'DELETE' }); loadSchedules(); });
}

async function addSchedule() {
  const title = $('#st').value.trim(), start = new Date($('#stime').value).getTime();
  if (!title) return toast('Isi judul jadwal dulu');
  if (!start || isNaN(start)) return toast('Pilih tanggal & jam dulu');
  const repeat = $('#srep')?.value || null;
  await api('/schedules', { method: 'POST', body: { title, start, notify: true, repeat } });
  if ($('#srep')) $('#srep').value = '';
  $('#st').value = '';
  loadSchedules();
  toast('Jadwal ditambahkan 📅');
}

// ---------- CALENDAR VIEW ----------
let calDate = new Date();
function renderCal() {
  const el = $('#scal'); if (!el) return;
  const y = calDate.getFullYear(), m = calDate.getMonth();
  const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
  const withSched = new Set(schedCache.flatMap(s => {
    if (s.repeat === 'daily') return Array.from({ length: days }, (_, i) => i + 1);
    const d = new Date(nextOcc(s));
    if (s.repeat === 'weekly') { // tandai semua hari yang sama dalam bulan ini
      const out = [];
      for (let i = 1; i <= days; i++) if (new Date(y, m, i).getDay() === d.getDay()) out.push(i);
      return out;
    }
    return d.getFullYear() === y && d.getMonth() === m ? [d.getDate()] : [];
  }));
  let html = `<div class="calhead"><button id="calPrev" class="mini ghost">‹</button><b>${calDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</b><button id="calNext" class="mini ghost">›</button></div><div class="calgrid">`;
  for (const d of ['Mi','Se','Se','Ra','Ka','Ju','Sa']) html += `<div class="calwd">${d}</div>`;
  for (let i = 0; i < first; i++) html += '<div></div>';
  const today = new Date();
  for (let d = 1; d <= days; d++) {
    const isToday = d === today.getDate() && m === today.getMonth() && y === today.getFullYear();
    html += `<button class="calday ${isToday ? 'today' : ''} ${withSched.has(d) ? 'has' : ''}" data-d="${d}">${d}${withSched.has(d) ? '<i></i>' : ''}</button>`;
  }
  el.innerHTML = html + '</div>';
  el.querySelector('#calPrev').onclick = () => { calDate = new Date(y, m - 1, 1); renderCal(); };
  el.querySelector('#calNext').onclick = () => { calDate = new Date(y, m + 1, 1); renderCal(); };
  el.querySelectorAll('.calday').forEach(b => b.onclick = () => {
    const picked = new Date(y, m, +b.dataset.d, 12, 0);
    const dayScheds = schedCache.filter(s => new Date(s.start_time).toDateString() === picked.toDateString());
    if (dayScheds.length) { $('#segList').click(); $('#slist').scrollTop = 0; }
    else {
      $('#segList').click();
      const pad = n => String(n).padStart(2, '0');
      $('#stime').value = `${y}-${pad(m + 1)}-${pad(+b.dataset.d)}T19:00`;
      toast('Tanggal dipilih — isi judul lalu Tambah');
    }
  });
}

// ---------- BUCKET LIST ----------
async function loadBucket() {
  const el = $('#blist'); if (!el) return;
  const items = await api('/bucket');
  el.innerHTML = items.length ? items.map(b => `<div class="bitem ${b.done ? 'done' : ''}">
    <button class="bcheck" data-id="${b.id}">${b.done ? '✅' : '⬜'}</button><span>${esc(b.text)}</span>
    <button class="bdel" data-id="${b.id}">×</button></div>`).join('')
    : '<div class="empty"><img class="empty-art" src="/couple-love.png" alt=""><b>Belum ada impian</b><p>tulis yang pertama berdua <img class="txtheart" src="/doodle-heart.png" alt=""></p></div>';
  el.querySelectorAll('.bcheck').forEach(b => b.onclick = async () => { await api(`/bucket/${b.dataset.id}/toggle`, { method: 'POST' }); loadBucket(); });
  el.querySelectorAll('.bdel').forEach(b => b.onclick = async () => { await api('/bucket/' + b.dataset.id, { method: 'DELETE' }); loadBucket(); });
}
async function addBucket() {
  const t = $('#bucketIn').value.trim(); if (!t) return;
  await api('/bucket', { method: 'POST', body: { text: t } });
  $('#bucketIn').value = ''; loadBucket();
}

async function loadHabits() {
  const el = $('#habitList'); if (!el) return;
  const hs = await api('/habits').catch(() => []); if (!el.isConnected) return;
  el.innerHTML = (hs || []).map(h => `<div class="habrow">
    <button class="habcheck ${h.mine ? 'on' : ''}" data-id="${h.id}" title="Check">${h.mine ? '✅' : '⬜'}</button>
    <div class="habinfo"><b>${esc(h.name)}</b><span>${h.theirs ? '💗 dia udah' : '💭 dia belum'}${h.streak ? ` · 🔥 ${h.streak} hari` : ''}</span></div>
    <b class="hdel" data-id="${h.id}" title="Hapus">×</b></div>`).join('') || `<div class="empty"><img class="empty-art" src="${mascotFor(me.user, 'cal')}" alt=""><b>Belum ada habit</b><p>bikin satu yuk 🎯</p></div>`;
  el.querySelectorAll('.habcheck').forEach(b => b.onclick = async () => { await api('/habit/' + b.dataset.id + '/check', { method: 'POST' }); loadHabits(); });
  el.querySelectorAll('.hdel').forEach(b => b.onclick = async () => { if (confirm('Hapus habit ini?')) { await api('/habit/' + b.dataset.id, { method: 'DELETE' }); loadHabits(); } });
}

async function checkReminders() {
  if (!schedCache.length) await syncSched();
  refreshMissStat();
  for (const s of schedCache) {
    if (!s.notify) continue;
    const diff = nextOcc(s) - Date.now();
    const key5 = s.id + ':5', key0 = s.id + ':0';
    // 5 menit sebelum — heads-up
    if (!reminded.has(key5) && diff > 60000 && diff < 5.5 * 60000) {
      reminded.add(key5);
      try { new Notification('⏰ ' + s.title, { body: '5 menit lagi — siap-siap ya!' }); } catch {}
      toast(`⏰ ${s.title} — 5 menit lagi`);
      navigator.vibrate?.(150);
    }
    // pas mulai — bestie ngingetin dengan suara
    if (!reminded.has(key0) && Math.abs(diff) < 60000) {
      reminded.add(key0);
      localStorage.cw_reminded = JSON.stringify([...reminded].slice(-100));
      navigator.vibrate?.([300, 100, 300]);
      try { new Notification('⏰ ' + s.title, { body: 'Jadwal kalian mulai sekarang!' }); } catch {}
      try { speak(`Waktunya ${s.title} nih, gas!`); } catch {}
    }
  }
}

// ---------- AI ----------
let chatMsgs = [];
const msgTime = (ts) => new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const msgRow = (m) => `
  <div class="mrow ${m.role}">
    ${m.role === 'ai' ? '<div class="mavatar"><img src="/robot.png" alt=""></div>' : ''}
    <div class="mgroup">
      <div class="msg ${m.role}">${m.typing ? (m.text ? esc(m.text) + '<span class="ai-cursor">▍</span>' : '<span class="dots"><i></i><i></i><i></i></span>') : esc(m.text)}</div>
      <div class="mtime">${m.typing ? esc(aiName()) + ' mengetik…' : msgTime(m.ts)}</div>
    </div>
  </div>`;
function renderMsgs() {
  const box = $('#msgs'); if (!box) return;
  box.innerHTML = chatMsgs.map(msgRow).join('');
  box.scrollTop = 1e9;
  // orb menyusut begitu percakapan berjalan — chat butuh ruang napas
  document.querySelector('.aistage')?.classList.toggle('compact', chatMsgs.length > 2);
}
async function sendChat() {
  const inp = $('#cin'), text = inp.value.trim();
  if (!text) return;
  inp.value = '';
  chatMsgs.push({ role: 'me', text, ts: Date.now() }, { role: 'ai', text: '', ts: Date.now(), typing: true });
  renderMsgs();
  let reply;
  try {
    const d = await api('/ai/chat', { method: 'POST', body: { message: text } });
    if (d.stream) return; // mode live — socket ai:chunk/ai:done yang lanjutin
    reply = d.reply || '…';
  }
  catch { reply = 'Hmm, aku lagi susah dihubungin nih 😅 coba lagi ya.'; }
  const i = chatMsgs.findIndex(m => m.typing);
  if (i >= 0) chatMsgs.splice(i, 1, { role: 'ai', text: reply, ts: Date.now() });
  renderMsgs();
  if (me.user.ai_enabled) speak(reply, () => {
    // voice mode: abis jawab → mic nyala lagi buat lanjut ngobrol
    if (voiceMode && currentTab === 'ai') {
      try { aiRec?.start(); } catch {}
    }
  });
}

let voiceMode = false, aiRec = null;
function ensureAIRec() {
  if (aiRec) return aiRec;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const rec = new SR(); rec.lang = 'id-ID'; rec.interimResults = true; rec.continuous = true;
  aiRec = rec;
  rec.onresult = (e) => {
    let interim = '', final = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (e.results[i].isFinal) final += e.results[i][0].transcript;
      else interim += e.results[i][0].transcript;
    }
    if (liveMode !== 'off') {
      liveInterim(interim || final);
      if (final.trim()) liveUserSaid(final.trim());
    } else if (final.trim()) {
      const cin = $('#cin'); if (cin) cin.value = final.trim(); sendChat();
    }
  };
  rec.onend = () => {
    if (liveMode === 'listening') setTimeout(() => { try { rec.start(); } catch {} }, 250);
  };
  rec.onerror = (ev) => {
    if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
      if (liveMode !== 'off') { toast('Mic butuh izin — aktifin di browser ya 🎤'); exitLive(); }
    } else if (liveMode === 'listening') {
      setTimeout(() => { try { rec.start(); } catch {} }, 600);
    }
  };
  return rec;
}

// ---------- AI LIVE — ngobrol suara real-time ala Gemini Live ----------
// state machine: off → listening → thinking → speaking → listening …
let liveMode = 'off', liveSpoken = 0, liveTtsQ = [], liveTtsBusy = false;
function exitLive() {
  liveMode = 'off'; voiceMode = false; liveTtsQ = []; liveTtsBusy = false;
  try { aiRec?.stop(); } catch {}
  try { speechSynthesis?.cancel(); } catch {}
  try { ttsAudio?.pause(); } catch {}
  $('#aiLive')?.remove();
  const orb = $('#alorb'); if (orb) orb.className = 'alorb idle';
  const st = $('#alstate'); if (st) st.textContent = 'ketuk robot buat ngobrol 🎤';
  const tr = $('#altrans'); if (tr) tr.textContent = '';
}
function setLiveState(s, label) {
  liveMode = s;
  const orb = $('#alorb'), st = $('#alstate');
  if (!orb) return;
  orb.className = 'alorb ' + s;
  if (st && label) st.textContent = label;
}
function liveListen() {
  if (!$('#alorb')) return;
  setLiveState('listening', 'dengerin… ngomong aja 🎤');
  const rp = $('#alreply'); if (rp) rp.textContent = '';
  const tr = $('#altrans'); if (tr) tr.textContent = '';
  try { aiRec?.start(); } catch {}
}
function liveInterim(txt) {
  const t = $('#altrans'); if (t) t.textContent = txt ? '“' + txt + '”' : '';
}
function liveUserSaid(txt) {
  liveInterim('');
  try { aiRec?.stop(); } catch {}
  setLiveState('thinking', aiName() + ' mikir…');
  liveSpoken = 0; liveTtsQ = []; liveTtsBusy = false;
  if ($('#cin')) $('#cin').value = txt;
  sendChat();
}
// TTS streaming per-kalimat: begitu satu kalimat lengkap → langsung dibacakan,
// nggak nunggu jawaban panjang selesai. Ini kunci rasa "live".
function liveFeed(fullText) {
  if (!$('#alorb')) return;
  if (liveMode === 'thinking') setLiveState('speaking', aiName() + ' ngomong…');
  const rp = $('#alreply'); if (rp) rp.textContent = fullText;
  const rest = fullText.slice(liveSpoken);
  let m, lastEnd = 0;
  const re = /[^.!?…\n]+[.!?…]+["')\]]?(?=\s|$)/g;
  while ((m = re.exec(rest))) lastEnd = re.lastIndex;
  if (lastEnd > 0) {
    const sentences = rest.slice(0, lastEnd);
    sentences.split(/(?<=[.!?…]["')\]]?)\s+/).forEach(s => { if (s.trim().length > 1) liveTtsQ.push(s.trim()); });
    liveSpoken += lastEnd;
    liveTtsPump();
  }
}
function liveFlush(fullText) {
  if (!$('#alorb')) return;
  const rest = fullText.slice(liveSpoken).trim();
  if (rest.length > 1) liveTtsQ.push(rest);
  liveSpoken = fullText.length;
  liveTtsPump();
}
function liveTtsPump() {
  if (!$('#alorb')) { liveTtsQ = []; return; }
  if (liveTtsBusy || !liveTtsQ.length) {
    if (!liveTtsBusy && !liveTtsQ.length && liveMode === 'speaking' && !document.querySelector('.aitpx')) liveListen();
    return;
  }
  liveTtsBusy = true;
  const s = liveTtsQ.shift();
  speak(s, () => {
    liveTtsBusy = false;
    if (!$('#alorb')) return;
    if (liveTtsQ.length) liveTtsPump();
    else if (!document.querySelector('.aitpx')) liveListen();
    else setTimeout(() => liveTtsPump(), 300);
  });
}

// ---------- PROFIL AI (nama, cowo/cewe, suara) ----------
function aiProfile() {
  if ($('.settings')) return;
  const el = document.createElement('div'); el.className = 'settings card';
  el.innerHTML = `<h3>✦ Profil bestie</h3>
    <div class="muted" style="text-align:left;font-size:12px">Namanya:</div>
    <input id="ainame" placeholder="Kasih nama (contoh: Bintang)" maxlength="20" value="${esc(me.user.ai_name || '')}">
    <div class="muted" style="text-align:left;font-size:12px">Dia seorang:</div>
    <div class="moodrow">
      <button class="mood ${me.user.ai_gender !== 'cowo' ? 'on' : ''}" data-g="cewe" style="width:auto;padding:0 16px">🙋‍♀️ Cewe</button>
      <button class="mood ${me.user.ai_gender === 'cowo' ? 'on' : ''}" data-g="cowo" style="width:auto;padding:0 16px">🙋‍♂️ Cowo</button>
    </div>
    <div class="muted" style="text-align:left;font-size:12px">Suaranya:</div>
    <select id="voiceSel"></select>
    <button id="testV" class="ghost">🔊 Coba suaranya</button>
    <button id="saveP">Simpan</button>
    <button id="cls3" class="ghost">Tutup</button>`;
  $('#view').appendChild(el);
  el.querySelector('#cls3').onclick = () => el.remove();
  let gender = me.user.ai_gender || 'cewe';
  el.querySelectorAll('.mood').forEach(b => b.onclick = () => {
    gender = b.dataset.g;
    el.querySelectorAll('.mood').forEach(x => x.classList.toggle('on', x === b));
    localStorage.cw_pitch = VOICE_PITCH[gender];
    delete localStorage.cw_voice;
    fillVoices();
  });
  const sel = el.querySelector('#voiceSel');
  const voices = () => (window.speechSynthesis?.getVoices() || []).sort((a, b) => a.lang.startsWith('id') ? -1 : b.lang.startsWith('id') ? 1 : 0);
  const vtag = (v) => MALE_V.test(v.name) ? '♂' : FEMALE_V.test(v.name) ? '♀' : '·';
  const fillVoices = () => { sel.innerHTML = voices().map(v => `<option value="${esc(v.voiceURI)}" ${v.voiceURI === localStorage.cw_voice ? 'selected' : ''}>${vtag(v)} ${esc(v.name)} (${esc(v.lang)})</option>`).join('') || '<option value="">Suara bawaan</option>'; };
  fillVoices(); speechSynthesis?.addEventListener?.('voiceschanged', fillVoices);
  sel.onchange = () => { localStorage.cw_voice = sel.value; };
  el.querySelector('#testV').onclick = () => speak('Hai! Aku ' + ($('#ainame').value.trim() || 'teman barumu') + '. Suaraku gini, santai kan?');
  el.querySelector('#saveP').onclick = async () => {
    const name = $('#ainame').value.trim();
    await api('/ai/prefs', { method: 'POST', body: { name: name || null, gender } });
    me.user.ai_name = name || null; me.user.ai_gender = gender;
    localStorage.cw_pitch = gender === 'cowo' ? VOICE_PITCH.cowo : VOICE_PITCH.cewe;
    toast('Profil bestie disimpan ✦'); el.remove(); show('ai');
  };
}

const VOICE_PITCH = { cowo: 0.6, cewe: 1.2 };
const MALE_V = /ardi|male|bima|jovan|dimas|andika|prabowo|damar|putra|laki|david|mark|james|daniel|george|guy|fred|alex|ravi|hemant|ryan|guy |christopher|eric|brandon|adam|andrew|brian|christian/i;
const FEMALE_V = /gadis|female|damayanti|siti|indah|intan|ayu|putri|perempuan|wanita|zira|aria|jenny|sonia|natasha|hazel|susan|michelle|ana|aria|catherine|clara|emma|jenny|libby|linda|maria|nancy|nova|sara|sonia|susan|tracy/i;
function pickVoice() {
  const vs = speechSynthesis.getVoices();
  const saved = vs.find(x => x.voiceURI === localStorage.cw_voice);
  if (saved) return saved;
  const idVs = vs.filter(v => v.lang.toLowerCase().startsWith('id'));
  const pool = idVs.length ? idVs : vs;
  const gender = me?.user?.ai_gender || 'cewe';
  const byGender = pool.find(v => (gender === 'cowo' ? MALE_V : FEMALE_V).test(v.name));
  return byGender || pool[0];
}
let ttsAudio = null;
function speak(text, onend) {
  const clean = text
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, '')
    .replace(/[*_`~#]/g, '')
    .replace(/\s{2,}/g, ' ').trim();
  if (!clean) return onend?.();
  try { speechSynthesis?.cancel(); } catch {}
  ttsAudio?.pause(); ttsAudio = null;
  const g = me?.user?.ai_gender || 'cewe';
  fetch('/api/tts?g=' + g + '&t=' + encodeURIComponent(clean.slice(0, 380)), { headers: { 'x-token': localStorage.cw_token } })
    .then(async r => {
      if (!r.ok) return speakBrowser(clean, onend);
      const a = new Audio(URL.createObjectURL(await r.blob()));
      ttsAudio = a;
      let called = false;
      const done = () => { if (called) return; called = true; URL.revokeObjectURL(a.src); if (ttsAudio === a) ttsAudio = null; onend?.(); };
      a.onended = done;
      a.onerror = () => speakBrowser(clean, onend);
      a.play().catch(() => speakBrowser(clean, onend));
    })
    .catch(() => speakBrowser(clean, onend));
}
function speakBrowser(clean, onend) {
  try {
    if (!window.speechSynthesis) { onend?.(); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean); u.lang = 'id-ID';
    const v = pickVoice();
    if (v) u.voice = v;
    u.pitch = +(localStorage.cw_pitch || VOICE_PITCH[me?.user?.ai_gender] || VOICE_PITCH.cewe);
    u.rate = +(localStorage.cw_rate || 0.98);
    u.volume = 1;
    let called = false;
    const done = () => { if (called) return; called = true; onend?.(); };
    u.onend = u.onerror = done;
    speechSynthesis.speak(u);
    setTimeout(done, 20000); // safety: jangan stuck kalau onend nggak ke-call
  } catch { onend?.(); }
}


// ---------- VOICE NOTES ----------
let vrec = null, vchunks = [], vstart = 0, vtimer = null;
function setupVoice() {
  const btn = $('#vrec'), st = $('#vstate');
  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ['audio/mp4', 'audio/webm', 'audio/ogg', 'audio/mpeg'].find(m => MediaRecorder.isTypeSupported(m)) || '';
      vrec = new MediaRecorder(stream, mime ? { mimeType: mime } : {}); vchunks = []; vstart = Date.now();
      vrec.ondataavailable = e => vchunks.push(e.data);
      vrec.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const dur = (Date.now() - vstart) / 1000;
        if (dur < 0.5) { st.textContent = 'terlalu pendek — tahan lebih lama'; return; }
        const blob = new Blob(vchunks, { type: vrec.mimeType || 'audio/mp4' });
        const reader = new FileReader();
        reader.onload = async () => {
          const r = await api('/voice', { method: 'POST', body: { audio: reader.result, dur } });
          st.textContent = r.ok ? `Terkirim ke ${pname()} 🎤` : (r.error || 'gagal kirim');
          if (r.ok) loadVoices();
        };
        reader.readAsDataURL(blob);
      };
      vrec.start();
      btn.classList.add('on'); st.textContent = '🔴 merekam… lepas buat kirim';
      vtimer = setTimeout(() => { if (vrec?.state === 'recording') vrec.stop(); }, 30000);
    } catch { st.textContent = 'butuh izin mikrofon 🎤'; }
  };
  const stop = () => { clearTimeout(vtimer); if (vrec?.state === 'recording') vrec.stop(); btn.classList.remove('on'); st.textContent = 'mengirim…'; };
  btn.onpointerdown = start; btn.onpointerup = stop; btn.onpointerleave = () => { if (vrec?.state === 'recording') stop(); }; btn.onpointercancel = stop;
}

// ---------- SECRET BOX — PIN tanggal spesial, isi rahasia berdua ----------
let secPin = sessionStorage.cw_spin || '';
const secApi = (p, o = {}) => api(p, { ...o, headers: { 'x-spin': secPin } });
async function loadSecretBox(v) {
  const el = v.querySelector('#secBox'); if (!el) return;
  const r = await secApi('/secrets').catch(() => null);
  if (!el.isConnected) return;
  if (r?.setup) {
    el.innerHTML = `<div class="secsetup">
      <div class="seclogo">${icn('gift')}</div><p class="hsub">Kotak rahasia belum punya PIN — bikin PIN dari <b>tanggal spesial kalian</b> (4-8 digit, misal 1402 = 14 Feb). Kasih tau dia PIN-nya ya!</p>
      <div class="hqin"><input id="spNew" type="tel" inputmode="numeric" maxlength="8" placeholder="PIN 4-8 digit"><button id="spMake" class="mini">${icn('lock', 'inline')}Buat</button></div></div>`;
    el.querySelector('#spMake').onclick = async () => {
      const pin = el.querySelector('#spNew').value.trim();
      const rr = await api('/secret/pin', { method: 'POST', body: { pin } });
      if (rr.ok) { secPin = pin; sessionStorage.cw_spin = pin; toast('Kotak rahasia jadi! 🔒'); loadSecretBox(v); }
      else toast(rr.error || 'gagal');
    };
    return;
  }
  if (!r?.items) {
    el.innerHTML = `<div class="seclock">
      <div class="seclogo">🔒</div><p class="hsub">masukin <b>PIN tanggal spesial</b> kalian buat buka</p>
      <div class="hqin"><input id="spIn" type="tel" inputmode="numeric" maxlength="8" placeholder="••••"><button id="spGo" class="mini">Buka</button></div>
      ${r?.error ? `<div class="hsub" style="color:var(--accent)">${esc(r.error)} — coba lagi</div>` : ''}</div>`;
    const go = async () => {
      const p = el.querySelector('#spIn').value.trim(); if (!p) return;
      secPin = p; sessionStorage.cw_spin = p;
      loadSecretBox(v);
    };
    el.querySelector('#spGo').onclick = go;
    el.querySelector('#spIn').onkeydown = e => { if (e.key === 'Enter') go(); };
    return;
  }
  const items = r.items;
  el.innerHTML = `<div class="secopen">
    <div class="sechead"><span>🔓 terbuka — cuma kalian berdua</span><button id="spLock" class="mini">${icn('lock', 'inline')}Kunci</button></div>
    <div class="seclist">${items.length ? items.map(s => `
      <div class="secitem ${s.mine ? 'mine' : ''}">${s.kind === 'img' ? `<img src="${esc(s.text)}">` : `<div class="secnote">“${esc(s.text)}”</div>`}<em>${s.mine ? 'Kamu' : esc(s.from_name || '?')} · ${agoText(s.ts)}</em>${s.mine ? `<b class="secdel" data-id="${s.id}">×</b>` : ''}</div>`).join('')
      : '<div class="hsub">kotak masih kosong — simpan rahasia pertama 💌</div>'}</div>
    <div class="secadd">
      <div class="hqin"><input id="stIn" placeholder="Tulis rahasia…" maxlength="500"><button id="stAdd" class="mini">💌</button></div>
      <input type="file" id="sfIn" accept="image/*" hidden><button id="sfBtn" class="ghost">📷 Tambah foto rahasia</button>
    </div></div>`;
  el.querySelector('#spLock').onclick = () => { secPin = ''; sessionStorage.removeItem('cw_spin'); loadSecretBox(v); };
  el.querySelector('#stAdd').onclick = async () => {
    const t = el.querySelector('#stIn').value.trim(); if (!t) return;
    const rr = await secApi('/secret', { method: 'POST', body: { kind: 'text', text: t } });
    if (rr.ok) loadSecretBox(v); else toast(rr.error || 'gagal');
  };
  el.querySelector('#sfBtn').onclick = () => el.querySelector('#sfIn').click();
  el.querySelector('#sfIn').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image();
    img.onload = async () => {
      const s = Math.min(1, 640 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const rr = await secApi('/secret', { method: 'POST', body: { kind: 'img', text: c.toDataURL('image/jpeg', .65) } });
      if (rr.ok) { toast('Foto rahasia tersimpan 📷🔒'); loadSecretBox(v); } else toast(rr.error || 'gagal');
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f); e.target.value = '';
  };
  el.querySelectorAll('.secdel').forEach(b => b.onclick = async () => { if (confirm('Hapus rahasia ini?')) { await secApi('/secret/' + b.dataset.id, { method: 'DELETE' }); loadSecretBox(v); } });
  el.querySelectorAll('.secitem img').forEach(i => { i.style.cursor = 'zoom-in'; i.onclick = () => photoViewer(i.src); });
}

let vAudio = null;
async function loadVoices() {
  const list = await api('/voices');
  const el = $('#vlist'); if (!el) return;
  el.innerHTML = list.length ? list.map(v => `
    <div class="cas ${v.mine ? 'mine' : ''}" data-id="${v.id}">
      <div class="caswin"><i class="reel"></i><div class="caslabel">💌 ${v.mine ? 'buat ' + esc(pname()) : 'dari ' + esc(v.from_name || '?')}</div><i class="reel"></i></div>
      <div class="casfoot">
        <button class="vplay" data-id="${v.id}">▶</button>
        <div class="casinfo"><b>${v.dur}s</b><span>${agoText(v.ts)}</span></div>
        <button class="vspd" title="kecepatan putar">${localStorage.cw_vspeed || '1'}×</button>
        <button class="vchip ${localStorage.cw_chipmunk === '1' ? 'on' : ''}" title="mode chipmunk">🐿️</button>
        ${v.mine ? `<button class="vdel" data-id="${v.id}">×</button>` : ''}
      </div>
    </div>`).join('') : `<div class="muted">belum ada kaset — tahan ${icn('mic', 'inline')} buat rekam pesan suara</div>`;
  el.querySelectorAll('.vplay').forEach(b => b.onclick = () => {
    const v = list.find(x => x.id === b.dataset.id);
    if (!v) return;
    vAudio?.pause();
    el.querySelectorAll('.cas').forEach(x => x.classList.remove('playing'));
    const a = new Audio(v.audio);
    const chipmunk = localStorage.cw_chipmunk === '1';
    try { a.preservesPitch = !chipmunk; a.mozPreservesPitch = !chipmunk; a.webkitPreservesPitch = !chipmunk; } catch {}
    a.playbackRate = chipmunk ? 1.45 : (+localStorage.cw_vspeed || 1);
    vAudio = a;
    const card = b.closest('.cas');
    card.classList.add('playing'); b.textContent = '⏸';
    a.onended = () => { card.classList.remove('playing'); b.textContent = '▶'; };
    a.onpause = () => { if (!a.ended) { card.classList.remove('playing'); b.textContent = '▶'; } };
    a.play().catch(() => {});
  });
  el.querySelectorAll('.vspd').forEach(b => b.onclick = () => {
    const next = { '1': '1.5', '1.5': '2', '2': '1' }[localStorage.cw_vspeed || '1'];
    localStorage.cw_vspeed = next;
    el.querySelectorAll('.vspd').forEach(x => x.textContent = next + '×');
    if (vAudio && !vAudio.paused && localStorage.cw_chipmunk !== '1') vAudio.playbackRate = +next;
    toast(`⏩ Kecepatan ${next}×`);
  });
  el.querySelectorAll('.vchip').forEach(b => b.onclick = () => {
    const on = localStorage.cw_chipmunk !== '1';
    localStorage.cw_chipmunk = on ? '1' : '0';
    el.querySelectorAll('.vchip').forEach(x => x.classList.toggle('on', on));
    toast(on ? '🐿️ Mode chipmunk — suaranya lucu banget' : 'Suara normal');
  });
  el.querySelectorAll('.vdel').forEach(b => b.onclick = async () => { await api('/voice/' + b.dataset.id, { method: 'DELETE' }); loadVoices(); });
}

// ---------- WRAPPED ----------
async function wrappedModal(period) {
  const [w, act] = await Promise.all([api('/wrapped' + (period ? '?period=' + period : '')), api('/activity')]);
  if (!w || w.error) return toast('gagal load rekap');
  const el = document.createElement('div'); el.className = 'wmodal';
  el.innerHTML = `<div class="wcard">
    <div class="wlogo">🐾 LYNX LIFE</div>
    <div class="wmonth">${w.month}</div>
    <div class="wnames">${esc(w.me)} 🩷 ${esc(w.partner || '?')}</div>
    <div class="wgrid">
      <div><b>${w.miss}</b><span>💓 kangen</span></div>
      <div><b>${w.memories}</b><span>🖼️ kenangan</span></div>
      <div><b>${w.photos}</b><span>📸 foto</span></div>
      <div><b>${w.voices}</b><span>🎤 suara</span></div>
      <div><b>${w.schedules}</b><span>📅 jadwal</span></div>
      <div><b>${w.answers}</b><span>❓ jawaban</span></div>
    </div>
    <div class="wfoot">hari ke-${w.days} bareng · ${w.miss_me}x kamu kangen · ${w.miss_them}x dia kangen</div>
    <div class="hmap" id="hmap"></div>
    <button id="wshare" class="ghost" style="margin-top:12px">📤 Simpan sebagai gambar</button>
    <button id="wclose" class="ghost" style="margin-top:8px">Tutup</button>
  </div>`;
  document.body.appendChild(el);
  el.querySelector('#wclose').onclick = () => el.remove();
  el.onclick = e => { if (e.target === el) el.remove(); };
  el.querySelector('#wshare').onclick = () => {
    const c = document.createElement('canvas'); c.width = 540; c.height = 960;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 960);
    g.addColorStop(0, '#10406e'); g.addColorStop(.55, '#0a2450'); g.addColorStop(1, '#06122a');
    x.fillStyle = g; x.fillRect(0, 0, 540, 960);
    x.textAlign = 'center';
    x.fillStyle = '#5cc8ff'; x.font = '600 26px sans-serif';
    x.fillText('🐾 LYNX', 270, 100);
    x.fillStyle = '#fff'; x.font = '700 48px sans-serif';
    x.fillText(w.month, 270, 165);
    x.font = '400 25px sans-serif'; x.fillStyle = 'rgba(255,255,255,.85)';
    x.fillText(`${w.me} 🩷 ${w.partner || '?'}`, 270, 212);
    const stats = [[w.miss, 'kangen'], [w.memories, 'kenangan'], [w.photos, 'foto'], [w.voices, 'suara'], [w.schedules, 'jadwal'], [w.answers, 'jawaban']];
    stats.forEach((s, i) => {
      const col = i % 3, row = Math.floor(i / 3), sx = 110 + col * 160, sy = 330 + row * 145;
      x.fillStyle = 'rgba(255,255,255,.07)';
      x.beginPath(); x.roundRect(sx - 62, sy - 62, 124, 124, 18); x.fill();
      x.fillStyle = '#fff'; x.font = '700 46px sans-serif';
      x.fillText(String(s[0]), sx, sy + 2);
      x.fillStyle = 'rgba(255,255,255,.6)'; x.font = '400 19px sans-serif';
      x.fillText(s[1], sx, sy + 36);
    });
    x.fillStyle = 'rgba(255,255,255,.65)'; x.font = '400 21px sans-serif';
    x.fillText(`hari ke-${w.days} bareng · ${w.miss_me}x ${w.me} kangen · ${w.miss_them}x ${w.partner || '?'} kangen`, 270, 830);
    x.fillStyle = 'rgba(92,200,255,.5)'; x.font = '400 16px sans-serif';
    x.fillText('dibuat dengan 🩷 di LYNX LIFE', 270, 890);
    const a = document.createElement('a');
    a.download = `ryora-${w.month.replace(/\s/g, '-').toLowerCase()}.png`;
    a.href = c.toDataURL('image/png'); a.click();
    toast('Rekap tersimpan sebagai gambar 📤');
  };
  // heatmap 6 minggu terakhir (kayak GitHub)
  const hm = el.querySelector('#hmap');
  if (hm && act?.days) {
    const cells = [];
    const today = new Date();
    const start = new Date(today); start.setDate(today.getDate() - today.getDay() - 35); // mulai Senin 5 minggu lalu
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const n = act.days[d.toDateString()] || 0;
      const lvl = n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 10 ? 3 : 4;
      cells.push(`<i class="heat${d > today ? ' off' : ' lv' + lvl}" title="${d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}: ${n} aktivitas"></i>`);
    }
    hm.innerHTML = cells.join('') + '<span>interaksi kalian 6 minggu terakhir</span>';
  }
}

// ---------- SURAT CINTA ----------
async function loadLetters() {
  const list = await api('/letters');
  const el = $('#llist'); if (!el) return;
  el.innerHTML = list.length ? list.map(l => `<div class="lrow" data-id="${l.id}">
    <span class="licon">${icn('note')}</span><div class="linfo"><b>${esc(l.title || 'Surat untukmu')}</b><span>${l.mine ? 'Kamu' : esc(l.from_name)} · ${agoText(l.ts)}</span></div>
    ${l.mine ? `<button class="ldel" data-id="${l.id}">×</button>` : ''}</div>`).join('')
    : `<div class="muted" style="font-size:12px">belum ada surat — tulis yang pertama ${icn('note', 'inline')}</div>`;
  el.querySelectorAll('.lrow').forEach(r => r.onclick = e => {
    if (e.target.classList.contains('ldel')) return;
    const l = list.find(x => x.id === r.dataset.id);
    if (l) letterRead(l);
  });
  el.querySelectorAll('.ldel').forEach(b => b.onclick = async e => {
    e.stopPropagation();
    await api('/letter/' + b.dataset.id, { method: 'DELETE' }); loadLetters();
  });
}
function letterRead(l) {
  const el = document.createElement('div'); el.className = 'wmodal';
  el.innerHTML = `<div class="lettercard">
    <div class="lhead">💌</div>
    <h3>${esc(l.title || 'Surat untukmu')}</h3>
    <div class="lmeta">${l.mine ? 'dari Kamu' : 'dari ' + esc(l.from_name)} · ${new Date(l.ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
    <div class="lbody">${esc(l.text)}</div>
    <button id="lrclose" class="ghost">Tutup</button></div>`;
  document.body.appendChild(el);
  el.querySelector('#lrclose').onclick = () => el.remove();
  el.onclick = e => { if (e.target === el) el.remove(); };
}
function letterWrite() {
  const el = document.createElement('div'); el.className = 'wmodal';
  el.innerHTML = `<div class="lettercard">
    <div class="lhead">✍️</div>
    <input id="ltitle" placeholder="Judul surat (opsional)" maxlength="60">
    <textarea id="ltext" placeholder="Tulis perasaanmu di sini… panjang boleh, dia cuma kamu yang baca 💕" maxlength="4000" rows="8"></textarea>
    <button id="lsend">Kirim surat 💌</button>
    <button id="lcancel" class="ghost">Batal</button></div>`;
  document.body.appendChild(el);
  el.querySelector('#lcancel').onclick = () => el.remove();
  el.onclick = e => { if (e.target === el) el.remove(); };
  el.querySelector('#lsend').onclick = async () => {
    const text = el.querySelector('#ltext').value.trim();
    if (!text) return toast('Tulis sesuatu dulu ya');
    const r = await api('/letter', { method: 'POST', body: { title: el.querySelector('#ltitle').value.trim(), text } });
    if (r.ok) { toast(`Surat terkirim ke ${pname()} 💌`); el.remove(); loadLetters(); }
    else toast('gagal kirim');
  };
}

// ---------- SETTINGS ----------
const AVATARS = ['😺','🐰','🦊','🐻','🐼','🐨','🦋','🌸','🌙','⭐','💫','👑','🐯','🐶','🦄','🐥'];
function settings() {
  if ($('.settings')) return;
  const el = document.createElement('div'); el.className = 'settings card';
  el.innerHTML = `<h3>⚙️ Pengaturan</h3>
    <div class="ssect"><b>👤 Profil kamu</b>
      <div class="avrow">
        ${avHtml(me.user, 'big').replace('class="avatar', 'id="myAv" class="avatar')}
        <div class="avgrid">${AVATARS.map(a => `<button class="avpick ${me.user.avatar === a ? 'on' : ''}" data-a="${a}">${a}</button>`).join('')}</div>
      </div>
      <div class="hqin" style="gap:8px;margin-top:2px">
        <button id="avCam" class="mini ghost" style="flex:1;font-size:12px">📷 Kamera</button>
        <button id="avUp" class="mini ghost" style="flex:1;font-size:12px">🖼️ Galeri</button>
      </div>
      <input id="avfile" type="file" accept="image/*" style="display:none">
      <input id="avcamf" type="file" accept="image/*" capture="user" style="display:none">
      <div class="hqin"><input id="nameIn" placeholder="Nama kamu" maxlength="30" value="${esc(me.user.name)}"><button id="nameBtn" class="mini">Simpan</button></div>
      <div class="hqin"><input id="statusIn" placeholder="Status kamu (misal: lagi sibuk 💼)" maxlength="40" value="${esc(me.user.status || '')}"><button id="statusBtn" class="mini">Simpan</button></div>
      <div class="actpick">${[['😴','bobo'],['💼','kerja'],['🍽️','makan'],['📚','belajar'],['🎮','santai'],['🚗','jalan'],['✈️','traveling'],['🏠','di rumah'],['🏋️','olahraga'],['🛒','belanja']].map(([e,n])=>`<button class="actp ${(me.user.status||'')===e+' '+n?'on':''}" data-s="${e} ${n}">${e}<i>${n}</i></button>`).join('')}</div>
      <div class="hqin"><input id="bdayIn" type="date" value="${esc(me.user.bday || '')}"><button id="bdayBtn" class="mini">🎂</button></div>
      <div class="hsub" style="margin-top:-6px">↑ tanggal lahirmu — dia bakal diingetin pas ultahmu deket</div>
      <div class="hqin" style="margin-top:4px"><span style="align-self:center;font-size:13px;color:var(--dim)">kamu:</span>
        <button class="mini gpick ${me.user.gender !== 'cowo' ? 'on' : ''}" data-g="cewe" style="flex:1">🙋‍♀️ Cewe</button>
        <button class="mini gpick ${me.user.gender === 'cowo' ? 'on' : ''}" data-g="cowo" style="flex:1">🙋‍♂️ Cowo</button>
      </div>
      <div class="gprev"><img id="gprevImg" src="/m-${me.user.gender || 'cewe'}-wave.png" alt="maskot kamu"></div>
      <div class="hsub" style="margin-top:-6px">↑ maskot lynx-mu & dia nyesuaiin gender ini</div>
      <div class="hsub" style="margin-top:4px">🔕 jam tenang — kangen & ping ditahan (misal 23 → 7):</div>
      <div class="hqin">
        <select id="dndF" style="flex:1"><option value="" ${me.user.dnd_from == null ? 'selected' : ''}>— dari</option>${Array.from({ length: 24 }, (_, i) => `<option value="${i}" ${me.user.dnd_from === i ? 'selected' : ''}>${String(i).padStart(2, '0')}:00</option>`).join('')}</select>
        <span style="align-self:center">→</span>
        <select id="dndT" style="flex:1"><option value="" ${me.user.dnd_to == null ? 'selected' : ''}>— sampai</option>${Array.from({ length: 24 }, (_, i) => `<option value="${i}" ${me.user.dnd_to === i ? 'selected' : ''}>${String(i).padStart(2, '0')}:00</option>`).join('')}</select>
        <button id="dndBtn" class="mini">🔕</button>
      </div>
    </div>
    <div class="ssect"><b>✦ Bestie AI</b>
      <button id="aipSet" class="ghost">✦ Profil bestie (${esc(me.user.ai_name || 'belum dinamai')})</button>
    </div>
    <div class="ssect"><b>💕 Tanggal jadian</b>
      <div class="muted" style="font-size:11px">dasar hitungan "hari ke-N" & monthsary</div>
      <div class="hqin"><input id="sinceIn" type="date" max="${new Date().toISOString().slice(0, 10)}" value="${new Date(sinceTs()).toISOString().slice(0, 10)}"><button id="sinceBtn" class="mini">💕 Simpan</button></div>
    </div>
    <button id="cls" class="ghost">Tutup</button>`;
  $('#view').appendChild(el);
  el.querySelector('#cls').onclick = () => el.remove();
  el.querySelectorAll('.mood').forEach(b => b.onclick = async () => {
    me.user.mood = b.dataset.m;
    el.querySelectorAll('.mood').forEach(x => x.classList.toggle('on', x === b));
    await api('/mood', { method: 'POST', body: { mood: b.dataset.m } });
    toast(`Mood kamu: ${b.dataset.m}`);
  });
  const saveStatus = async (t) => {
    me.user.status = t;
    await api('/status', { method: 'POST', body: { text: t } });
    toast(t ? `Status: "${t}"` : 'Status dihapus');
  };
  el.querySelector('#statusBtn').onclick = () => saveStatus(el.querySelector('#statusIn').value.trim());
  el.querySelectorAll('.actp').forEach(b => b.onclick = () => {
    const t = me.user.status === b.dataset.s ? '' : b.dataset.s; // tap lagi = hapus
    el.querySelector('#statusIn').value = t;
    el.querySelectorAll('.actp').forEach(x => x.classList.toggle('on', x === b && t));
    saveStatus(t);
  });
  el.querySelectorAll('.avpick').forEach(b => b.onclick = async () => {
    me.user.avatar = b.dataset.a;
    $('#myAv').textContent = b.dataset.a;
    el.querySelectorAll('.avpick').forEach(x => x.classList.toggle('on', x === b));
    await api('/profile', { method: 'POST', body: { avatar: b.dataset.a } });
    toast(`Avatar: ${b.dataset.a}`);
  });
  // avatar dari kamera/galeri — buka crop editor dulu, geser + zoom sampai pas
  el.querySelector('#avUp').onclick = () => el.querySelector('#avfile').click();
  el.querySelector('#avCam').onclick = () => el.querySelector('#avcamf').click();
  const avPick = (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const img = new Image();
    img.onload = () => cropAvatar(img, el);
    img.src = URL.createObjectURL(f);
  };
  el.querySelector('#avfile').onchange = avPick;
  el.querySelector('#avcamf').onchange = avPick;
  el.querySelector('#nameBtn').onclick = async () => {
    const t = el.querySelector('#nameIn').value.trim(); if (!t) return toast('Nama kosong');
    me.user.name = t;
    await api('/profile', { method: 'POST', body: { name: t } });
    toast('Nama disimpan ✨');
  };
  el.querySelectorAll('.gpick').forEach(b => b.onclick = async () => {
    me.user.gender = b.dataset.g;
    el.querySelectorAll('.gpick').forEach(x => x.classList.toggle('on', x === b));
    const gp = el.querySelector('#gprevImg');
    if (gp) { gp.src = mascotFor(me.user, 'wave'); gp.classList.remove('gpop'); void gp.offsetWidth; gp.classList.add('gpop'); }
    await api('/profile', { method: 'POST', body: { gender: b.dataset.g } });
    toast(b.dataset.g === 'cowo' ? 'Lynx-mu ungu 🤵‍♂️' : 'Lynx-mu pink 💁‍♀️');
  });
  el.querySelector('#dndBtn').onclick = async () => {
    const f = el.querySelector('#dndF').value, t = el.querySelector('#dndT').value;
    me.user.dnd_from = f === '' ? null : +f; me.user.dnd_to = t === '' ? null : +t;
    await api('/profile', { method: 'POST', body: { dnd_from: me.user.dnd_from, dnd_to: me.user.dnd_to } });
    toast(me.user.dnd_from == null ? 'Jam tenang dimatikan' : `🔕 Jam tenang: ${String(me.user.dnd_from).padStart(2, '0')}:00 → ${String(me.user.dnd_to).padStart(2, '0')}:00`);
  };
  el.querySelector('#bdayBtn').onclick = async () => {
    const dv = el.querySelector('#bdayIn').value; if (!dv) return;
    me.user.bday = dv;
    await api('/profile', { method: 'POST', body: { bday: dv } });
    toast(`Ultahmu: ${new Date(dv + 'T12:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })} 🎂`);
  };
  el.querySelector('#sinceBtn').onclick = async () => {
    const dv = el.querySelector('#sinceIn').value; if (!dv) return;
    const ts = new Date(dv + 'T12:00:00').getTime();
    if (ts > Date.now()) return toast('Tanggal jadian nggak bisa di masa depan');
    const r = await api('/pair/since', { method: 'POST', body: { ts } });
    if (r.ok) { me.pair.since = ts; $('#daystat').textContent = `💕 hari ke-${daysTogether()}`; toast(`Jadian: ${new Date(ts).toLocaleDateString('id-ID')} — hari ke-${daysTogether()} 💕`); }
    else toast(r.error || 'gagal');
  };
  el.querySelector('#aipSet').onclick = () => { el.remove(); aiProfile(); };
}

async function missHistory() {
  $('.settings')?.remove();
  const list = await api('/miss/history');
  const el = document.createElement('div'); el.className = 'settings card';
  el.innerHTML = `<h3>💓 Riwayat kangen</h3><div class="histlist">` +
    (list.length ? list.map(e => {
      const isMe = e.from_user === me.user.id;
      const d = new Date(e.ts);
      return `<div class="histrow"><span class="hwho">${isMe ? 'Kamu' : esc(e.from_name || '?')}</span><span class="hpat">${'💓'.repeat(e.pattern)}</span><span class="hwhen">${agoText(e.ts)}</span></div>`;
    }).join('') : '<p class="muted">Belum ada riwayat — kirim 💓 ke pasanganmu.</p>') +
    `</div><button id="cls2" class="ghost">Tutup</button>`;
  $('#view').appendChild(el);
  el.querySelector('#cls2').onclick = () => el.remove();
}

// ---------- TOUR (first-run guide) ----------
function tour() {
  if (localStorage.cw_toured) return;
  const steps = [
    ['🌊', `LYNX LIFE`, `Ruang berdua kamu & ${esc(pname())}. Semua yang kalian butuhin buat LDR ada di sini.`],
    ['🏠', 'Home', `Lihat status dia, jawab pertanyaan harian, kirim catatan kecil & foto. Feed aktivitas kalian juga ada di sini.`],
    ['💓', 'Kangen', `Cara bilang kangen TANPA ngetik: tap 💓, tahan sentuh bareng, adu suit, truth or dare, voice note, doodle, surat.`],
    ['🗺️', 'Peta & Jadwal', `Lokasi live dia (perlu izin GPS) + jadwal & kalender bareng, bucket list mimpi kalian.`],
    ['✦', `Bestie ${esc(me.user.ai_name || 'AI')}`, `Ngobrol apa aja — dia inget hal yang kamu ceritakan ("ingat ya aku suka…"). Bisa pakai suara 🎙️.`],
  ];
  let i = 0;
  const el = document.createElement('div'); el.className = 'tour';
  const draw = () => {
    const s = steps[i];
    el.innerHTML = `<div class="tourcard">
      <div class="tdots">${steps.map((_, j) => `<i class="${j === i ? 'on' : j < i ? 'done' : ''}"></i>`).join('')}</div>
      <div class="temoji">${s[0]}</div>
      <b>${s[1]}</b>
      <p>${s[2]}</p>
      <div class="tbtns">
        ${i < steps.length - 1 ? '<button id="tSkip" class="ghost">Lewati</button><button id="tNext">Lanjut →</button>' : '<button id="tDone" style="flex:1">Mulai 🌊</button>'}
      </div>
    </div>`;
    el.querySelector('#tNext') && (el.querySelector('#tNext').onclick = () => { i++; draw(); });
    el.querySelector('#tSkip') && (el.querySelector('#tSkip').onclick = close);
    el.querySelector('#tDone') && (el.querySelector('#tDone').onclick = close);
  };
  const close = () => { localStorage.cw_toured = '1'; el.remove(); };
  draw(); document.body.appendChild(el);
}

async function loadCapsules() {
  const box = $('#capList'); if (!box) return;
  const list = await api('/capsules').catch(() => []);
  if (!box.isConnected) return;
  const seen = window._capSeen || (window._capSeen = new Set());
  const fresh = (k) => seen.has(k) ? false : (seen.add(k), true);
  box.innerHTML = (list || []).map(c => {
    const d = new Date(c.unlock_ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    if (c.locked && !c.mine) return `<div class="caprow lock${fresh('lk' + c.id) ? ' capnew' : ''}">🔒 dari ${esc(c.from_name)} — kebuka ${d}</div>`;
    if (c.locked && c.mine) return `<div class="caprow lock${fresh('lk' + c.id) ? ' capnew' : ''}">🎁 kamu — kebuka ${d} <b class="cdel" data-id="${c.id}">×</b></div>`;
    const op = fresh('op' + c.id);
    return `<div class="caprow${op ? ' capopen' : ''}"><span class="capgift">🎁</span><b class="capsrc"> dari ${esc(c.from_name)}:</b> <span class="capmsg">${esc(c.text)}</span>${c.mine ? ` <b class="cdel" data-id="${c.id}">×</b>` : ''}</div>`;
  }).join('') || '';
  if (box.querySelector('.capopen')) { ding(); navigator.vibrate?.([80, 60, 200]); }
  box.querySelectorAll('.cdel').forEach(x => x.onclick = async () => { await api('/capsule/' + x.dataset.id, { method: 'DELETE' }); loadCapsules(); });
}

// ---------- INIT ----------
// migrasi tema lama → pastel (light/dark/lavender/forest → palet baru)
const _tmap = { dark: 'night', light: '', lavender: '', forest: '', sakura: '', mint: '', peach: '', custom: '', '': '' };
if (localStorage.cw_theme != null && !(localStorage.cw_theme in _tmap) && localStorage.cw_theme !== 'night') localStorage.cw_theme = '';
if (localStorage.cw_theme in _tmap) localStorage.cw_theme = _tmap[localStorage.cw_theme];
// tema otomatis — malem 19.00–05.00 → Cozy Night, siang → pastel pilihanmu.
// cw_themeauto '0' = auto malam mati (bisa dimatiin di tab Kita → Tampilan).
const isSleepy = () => { const h = new Date().getHours(); return h >= 23 || h < 6; };
const hexRgb = h => { const n = parseInt(String(h).replace('#', ''), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mixW = (h, k) => { const [r, g, b] = hexRgb(h || '#e6dbfb'); return `rgb(${Math.round(r + (255 - r) * k)},${Math.round(g + (255 - g) * k)},${Math.round(b + (255 - b) * k)})`; };
const CSTYLES = ['--accent', '--accent2', '--grad', '--chip', '--card2', '--soft', '--line', '--shadow', '--bodybg', '--paper', '--paper2', '--inputbg', '--rose', '--rose-deep', '--rose-soft'];
const applyTheme = () => {
  const h = new Date().getHours(), night = h >= 19 || h < 5;
  const de = document.documentElement;
  const t = (night && localStorage.cw_themeauto !== '0') ? 'night' : (localStorage.cw_theme || '');
  de.dataset.theme = t;
  // golden hour: 15:30-18:29 saat tema terang — langit home jadi sore keemasan
  const mins = h * 60 + new Date().getMinutes();
  de.dataset.gold = (mins >= 930 && mins < 1110 && t !== 'night') ? '1' : '';
  de.style.colorScheme = t === 'night' ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'night' ? '#151c38' : '#a8ddf0');
  if (t === 'custom') {
    const c = JSON.parse(localStorage.cw_custom || '{}');
    if (c.acc) {
      const [r, g, b] = hexRgb(c.acc), [r2, g2, b2] = hexRgb(c.acc2 || c.acc);
      // inline di BODY, bukan html — scrapbook ngeset var di body, inline body satu-satunya yang bisa menang
      const s = document.body.style;
      s.setProperty('--accent', c.acc); s.setProperty('--accent2', c.acc2 || c.acc);
      s.setProperty('--grad', `linear-gradient(135deg,${c.acc2 || c.acc},${c.acc})`);
      s.setProperty('--chip', `linear-gradient(135deg,rgba(${r2},${g2},${b2},.18),rgba(${r},${g},${b},.16))`);
      s.setProperty('--card2', `rgba(${r},${g},${b},.07)`); s.setProperty('--soft', `rgba(${r},${g},${b},.055)`);
      s.setProperty('--line', `rgba(${r},${g},${b},.13)`); s.setProperty('--shadow', `rgba(${r},${g},${b},.17)`);
      // warna dasar jadi kertasnya — scrapbook tetap kertas, cuma beda warna kertas
      s.setProperty('--paper', mixW(c.bg, .8)); s.setProperty('--paper2', mixW(c.bg, .93));
      s.setProperty('--inputbg', mixW(c.bg, .95));
      // warna utama jadi "tinta rose"-nya — stempel/washi/button ngikut
      const mixK = (hex, k) => { const [rr, gg, bb] = hexRgb(hex); return `rgb(${Math.round(rr * (1 - k))},${Math.round(gg * (1 - k))},${Math.round(bb * (1 - k))})`; };
      s.setProperty('--rose', c.acc); s.setProperty('--rose-deep', mixK(c.acc, .22));
      s.setProperty('--rose-soft', mixW(c.acc, .8));
    }
  } else CSTYLES.forEach(p => { de.style.removeProperty(p); document.body.style.removeProperty(p); });
  document.body.classList.toggle('sleepy', isSleepy());
};
applyTheme();
setInterval(applyTheme, 60000);
// izin notif diminta kontekstual lewat kartu di home (pushAskHtml) — prompt tanpa gestur diabaikan browser
if ('serviceWorker' in navigator) {
  // auto-reload SEKALI saat SW baru ambil alih — tanpa ini user menatap versi lama
  // selamanya walau SW sudah update (kasus "blom ke update"). hadController membedakan
  // update vs install pertama (install pertama tak perlu reload).
  let refreshing = false;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing || !hadController) return;
    refreshing = true; location.reload();
  });
  navigator.serviceWorker.register('/sw.js').then(reg => reg.update?.()).catch(() => {});
}
// viewport dinamis — keyboard iOS menyusutkan layar, input chat tetap kelihatan
const setVH = () => document.documentElement.style.setProperty('--vh', (window.visualViewport?.height || innerHeight) + 'px');
addEventListener('resize', setVH); window.visualViewport?.addEventListener('resize', setVH); setVH();

// splash — hilang pas app render pertama, fallback 9dtk
const splashEl = $('#splash');
if (splashEl) {
  const hideSplash = () => { if (!splashEl.isConnected) return; splashEl.classList.add('gone'); setTimeout(() => splashEl.remove(), 500); };
  new MutationObserver((m, o) => { if (app.children.length) { o.disconnect(); hideSplash(); } }).observe(app, { childList: true });
  setTimeout(hideSplash, 9000);
}

if (token) boot(); else authScreen();
