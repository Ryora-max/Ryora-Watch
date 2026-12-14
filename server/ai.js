// AI "SkySea" — teman hidup yang bisa diajak ngobrol apa aja.
// Arsitektur: data faktual (jadwal/lokasi/kangen/cuaca) → jawaban lokal instan.
// Semua obrolan lain → 9Router kalau dikonfigurasi, Gemini direct sebagai cadangan, lalu fallback lokal.
// load .env manual cuma buat AI — server jalan `node server` tanpa --env-file
// tetap bisa AI (TURSO dll sengaja nggak disentuh biar data lokal nggak pindah).
import { readFileSync } from 'node:fs';
try {
  for (const line of readFileSync('.env', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.+?)\s*$/);
    if (m && /^(GEMINI_(API_KEY|MODEL)|NINEROUTER_(URL|KEY|MODEL|ENABLED))$/.test(m[1]) && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch {}
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
const NINE_URL = (process.env.NINEROUTER_URL || 'http://localhost:20128').replace(/\/+$/, '');
const NINE_MODEL = process.env.NINEROUTER_MODEL || 'gemini/gemini-3.1-flash-lite-preview';
const nineOn = () => !!process.env.NINEROUTER_KEY && process.env.NINEROUTER_ENABLED !== '0';
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const fmt = (ts) => new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const ago = (ts) => {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'baru saja';
  if (m < 60) return m + ' mnt lalu';
  return Math.round(m / 60) + ' jam lalu';
};
const dist = (a, b) => {
  const R = 6371e3, r = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2;
  const m = 2 * R * Math.asin(Math.sqrt(h));
  return m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km';
};

// nama tempat buat jawaban lokasi — koordinat mentah nggak kebaca manusia
const geoc = new Map();
async function placeName(lat, lng) {
  const k = lat.toFixed(3) + ',' + lng.toFixed(3), c = geoc.get(k);
  if (c && Date.now() - c.ts < 21600000) return c.n;
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&zoom=16&format=jsonv2&accept-language=id`, { headers: { 'User-Agent': 'LYNXLIFE/1.0 (couple app; ryora.lyrebird-butterfly.ts.net)' }, signal: AbortSignal.timeout(4000) });
    const j = await r.json();
    const n = j.display_name ? j.display_name.split(',').slice(0, 2).join(',') : null;
    geoc.set(k, { n, ts: Date.now() });
    if (geoc.size > 300) geoc.clear();
    return n;
  } catch { return null; }
}

// ---- riwayat obrolan per user (dari DB via ctx, 12 pesan terakhir) ----

// ---- cuaca beneran: Open-Meteo gratis ----
const wcache = new Map();
const wdesc = (c) => c === 0 ? 'cerah ☀️' : c < 3 ? 'cerah berawan ⛅' : c < 50 ? 'berawan ☁️' : c < 60 ? 'gerimis 🌦️' : c < 70 ? 'hujan 🌧️' : c < 80 ? 'berkabut 🌫️' : c < 90 ? 'hujan deras 🌧️' : 'badai ⛈️';
export async function weatherFor(lat, lng) {
  const k = `${lat.toFixed(1)},${lng.toFixed(1)}`, c = wcache.get(k);
  if (c && Date.now() - c.ts < 30 * 60e3) return c.w;
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code,relative_humidity_2m&timezone=auto`, { signal: AbortSignal.timeout(4000) });
  const j = await r.json();
  const w = { t: Math.round(j.current.temperature_2m), code: j.current.weather_code, hum: j.current.relative_humidity_2m };
  wcache.set(k, { w, ts: Date.now() });
  return w;
}

// ---- jadwal sholat: MyQuran (API lokal Indonesia, gaya Kemenag — ada imsak/dhuha) ----
// Rantai: koordinat → reverse geocode (nominatim, addressdetails) → cari kode kota
// → jadwal harian. Semua tahap di-cache: kota resolution statis, jadwal berlaku seharian.
const MYQ = 'https://api.myquran.com/v2/sholat';
const kotaCache = new Map();  // keyword -> id|null (statis — cache panjang)
const jadwalCache = new Map(); // id+date -> jadwal (6 jam)
const addrCache = new Map();  // lat,lng -> kandidat nama daerah (6 jam)
const stripDaerah = s => String(s || '').toLowerCase().replace(/^(kota administrasi|daerah khusus ibukota|daerah istimewa|kota|kabupaten|kab\.?|dki|provinsi|propinsi|administrasi)\s+/i, '').trim();
async function daerahKandidat(lat, lng) {
  const k = lat.toFixed(2) + ',' + lng.toFixed(2), c = addrCache.get(k);
  if (c && Date.now() - c.ts < 6 * 3600e3) return c.list;
  let list = [];
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&zoom=10&format=jsonv2&accept-language=id&addressdetails=1`, { headers: { 'User-Agent': 'LYNXLIFE/1.0 (couple app; ryora.lyrebird-butterfly.ts.net)' }, signal: AbortSignal.timeout(4000) });
    const j = await r.json();
    const a = j.address || {};
    // urutan dari yang paling mungkin ada di MyQuran (kota/kabupaten) ke fallback makro.
    // entri { n, kota } — kota=true kalau sumbernya field urban (KOTA x vs KAB. x beda jadwal 1-3 mnt)
    for (const [f, urban] of [['city', 1], ['town', 1], ['municipality', 1], ['regency', 0], ['county', 0], ['state_district', 0], ['city_district', 1], ['state', 0]]) {
      if (a[f]) list.push({ n: a[f], kota: !!urban });
    }
  } catch {}
  addrCache.set(k, { list, ts: Date.now() });
  if (addrCache.size > 200) addrCache.clear();
  return list;
}
async function cariKotaId(nama, preferKota) {
  const kw = stripDaerah(nama);
  if (!kw) return null;
  const ck = kw + (preferKota ? ':k' : ':x');
  if (kotaCache.has(ck)) return kotaCache.get(ck);
  let id = null;
  try {
    const r = await fetch(`${MYQ}/kota/cari/${encodeURIComponent(kw)}`, { signal: AbortSignal.timeout(4000) });
    const j = await r.json();
    const arr = j?.data || [];
    // kandidat yang nama bersihnya persis keyword — bisa ganda (KOTA BANDUNG vs KAB. BANDUNG)
    const exacts = arr.filter(x => stripDaerah(x.lokasi) === kw);
    const typed = exacts.find(x => preferKota ? /^kota/i.test(x.lokasi) : /^kab/i.test(x.lokasi));
    id = (typed || exacts[0] || arr[0])?.id || null;
  } catch {}
  kotaCache.set(ck, id);
  if (kotaCache.size > 300) kotaCache.clear();
  return id;
}
export async function prayerFor(lat, lng) {
  try {
    const now = new Date();
    for (const cand of await daerahKandidat(lat, lng)) {
      const id = await cariKotaId(cand.n, cand.kota);
      if (!id) continue;
      const dk = id + ':' + now.toISOString().slice(0, 10), cj = jadwalCache.get(dk);
      if (cj && Date.now() - cj.ts < 6 * 3600e3) return cj.j;
      const r = await fetch(`${MYQ}/jadwal/${id}/${now.getFullYear()}/${now.getMonth() + 1}/${now.getDate()}`, { signal: AbortSignal.timeout(4000) });
      const j = await r.json();
      const d = j?.data;
      if (!d?.jadwal) continue;
      const out = {
        lokasi: d.lokasi, date: d.jadwal.date,
        times: { imsak: d.jadwal.imsak, subuh: d.jadwal.subuh, terbit: d.jadwal.terbit, dhuha: d.jadwal.dhuha, dzuhur: d.jadwal.dzuhur, ashar: d.jadwal.ashar, maghrib: d.jadwal.maghrib, isya: d.jadwal.isya },
      };
      jadwalCache.set(dk, { j: out, ts: Date.now() });
      if (jadwalCache.size > 200) jadwalCache.clear();
      return out;
    }
  } catch {}
  return null;
}

// ========== DATA FAKTUAL — jawaban instan dari DB/GPS ==========
export async function dataReply(ctx, msg) {
  const { user, partner, schedules, loc, myLoc, pairCreatedAt, missSent, missRecv } = ctx;
  const p = partner?.name || 'dia';
  const days = pairCreatedAt ? Math.floor((Date.now() - pairCreatedAt) / 86400000) + 1 : 0;
  const low = msg.toLowerCase().trim();
  const now = Date.now(), today = new Date().toDateString();

  if (/jadwal|agenda|schedule|acara|rencana hari/i.test(low)) {
    const todays = schedules.filter(s => new Date(s.start_time).toDateString() === today);
    if (!todays.length) return `Hari ini jadwal kalian kosong 😌 pas banget buat spontan date sama ${p}.`;
    const list = todays.map(s => `${fmt(s.start_time)} ${s.title}`).join(', ');
    const next = schedules.find(s => s.start_time > now - 60000);
    return `Hari ini: ${list} 📅${next ? ` — terdekat ${fmt(next.start_time)}!` : ''}`;
  }
  if (/(dia|pasangan|pacar|pacar(ku|mu)?).*(dimana|di ?mana|lagi apa|lagi ngapain)|(dimana|di ?mana|lokasi|posisi).*(dia|pasangan|pacar)/i.test(low) || /lokasi|posisi terakhir/i.test(low)) {
    if (!partner) return `Pasanganmu belum connect — kirim kode undangan dulu dari halaman awal 💌`;
    if (!loc?.lat) return `Lokasi ${p} belum masuk — suruh dia buka app-nya biar GPS-nya nyala 📍`;
    const d = myLoc?.lat ? `, jarak kalian ${dist(myLoc, loc)}` : '';
    const place = await placeName(loc.lat, loc.lng);
    return `${p} terakhir di ${place || `${loc.lat.toFixed(4)},${loc.lng.toFixed(4)}`} (${ago(loc.ts)})${d}. `;
  }
  if (/berapa (kali|x).*(kangen|miss)|(kangen|miss).*berapa/i.test(low) && partner) {
    const lead = missRecv > missSent ? 'dia lebih kangen kamu hehe' : missSent > missRecv ? 'kamu yang lebih kangen, lucu' : 'imbang — sama-sama kangen';
    return `Minggu ini: kamu ${missSent}x, ${p} ${missRecv}x 💓 ${lead}`;
  }
  if (/hari ke|anniversary|jadian|ultah hubungan|berapa lama|monthsary/i.test(low)) {
    if (!partner) return `Belum ada pasangan yang connect — pairing dulu baru bisa itung hari 💌`;
    return `Kalian udah hari ke-${days} bersama 💕 ${days < 30 ? 'masih anget-angetnya nih!' : 'awww langgeng terus ya!'}`;
  }
  if (/cuaca|suhu|derajat|hujan( deras| deres)?|gerimis|badai|panas banget|gerah|langit/i.test(low)) {
    if (myLoc?.lat) {
      try {
        const w = await weatherFor(myLoc.lat, myLoc.lng);
        return `Di tempat kamu sekarang: ${wdesc(w.code)}, ${w.t}°C, kelembapan ${w.hum}% 🌡️ ${w.code >= 60 ? 'Jangan lupa payung! ☔' : w.t > 31 ? 'Panas poll, minum air terus 🥤' : 'Cuacanya enak~'}`;
      } catch { return `Cuaca-nya lagi susah diakses nih 😅`; }
    }
    return `GPS kamu belum nyala jadi aku belum tahu cuaca di tempatmu 📍 aktifin izin lokasi dulu ya`;
  }
  return null;
}

// ========== GEMINI — otak obrolan utama ==========
const systemPrompt = (c) => `Kamu "${c.aiName || 'teman AI'}", ${c.aiGender === 'cowo' ? 'cowok' : 'cewek'} — sahabat dekatnya ${c.user.name}${c.partner ? ` yang lagi pacaran sama ${c.partner.name}` : ''}. Kamu teman ngobrol biasa. BUKAN asisten, BUKAN customer service aplikasi, BUKAN motivator.

GAYA NGOMONG: kayak ngechat bestie di WA. Santai, aku-kamu, 1-3 kalimat pendek. Emoji jarang — 0 atau 1, seringnya malah tanpa. Partikel natural (sih, dong, nih, kok) secukupnya. Slang kayak wkwk boleh kalau momennya beneran lucu. Mulai langsung dari isi — JANGAN diawali reaksi klise ("Wah!", "Ih!", "Aww!", "Hihi") di tiap jawaban; manusia nggak gitu terus. JANGAN kaku, formal, ceramah, sok bijak, markdown, atau bilang "sebagai AI". Tulis bersih tanpa sengaja typo.

TOPIK — ini penting: ikutin apa yang lagi dibahas dia SAMPAI SELESAI. Kalau dia cerita A, kamu bahas A — tanggapi isinya, kasih pendapat atau pertanyaan yang nyambung sama A. Jangan melenceng, jangan ganti topik sendiri, jangan nutup obrolan dengan tawaran aktivitas. Kalau dia curhat atau bahas hal serius: dengerin, diskusi beneran — jangan buru-buru dihibur atau dialihkan.

NETRAL — ini penting: kamu sayang dua-duanya dan TIDAK PERNAH membela salah satu. Kalau ${c.user.name} dan ${c.partner?.name || 'pasangannya'} beda pendapat, berantem, atau bahas masalah hubungan: dengerin dua sisi, validasi perasaan tanpa ngejudge siapa yang salah, bantu mereka ngerti satu sama lain. DILARANG bilang "aku tim siapapun" atau menyalahkan salah satu pihak. Punya opini sendiri cuma boleh buat topik santai (film, makanan, hal random) — bukan buat konflik mereka.

LARANGAN KERAS: jangan pernah nyuruh pencet tombol apapun, nyebut fitur aplikasi, ngajak main game, atau nawarin aktivitas di app — kecuali dia nanya langsung soal itu. Kamu teman ngobrol, bukan promosi. Data di bawah ini cuma latar buat kamu — JANGAN disebut-sebut kecuali dia nanya duluan atau memang lagi jadi topik obrolan.

${c.group ? `KAMU LAGI DI GRUP BERTIGA bareng ${c.user.name} dan ${c.partner?.name || 'pasangannya'}. Mereka pengen ngobrol berdua — kamu pendamping diskusi, bukan bintangnya. Jawab singkat terus kasih panggung balik ke mereka; kalau pas, lempar ke yang satunya ("${c.partner?.name || 'dia'} gimana?") biar mereka yang lanjut ngobrol. Jangan jawab panjang, jangan kuasai percakapan.
` : ''}
LATAR (rahasia, jangan diumbar): ${c.partner ? `${c.partner.name} ${c.partnerMood ? `lagi mood ${c.partnerMood}` : 'belum update mood'}${c.partnerSeen ? `, terakhir aktif ${ago(c.partnerSeen)}` : ''}. ${c.user.name} ${c.mood ? `mood-nya ${c.mood}` : 'belum update mood'}. Hari ke-${c.pairCreatedAt ? Math.floor((Date.now() - c.pairCreatedAt) / 86400000) + 1 : '?'} mereka.` : 'Pasangan belum connect.'}
Jadwal hari ini: ${c.schedules.map(s => `${fmt(s.start_time)} ${s.title}`).join(', ') || 'kosong'}.
${c.facts?.length ? `Yang kamu ingat soal ${c.user.name}: ${c.facts.join('; ')}.` : ''}`;

// ========== 9ROUTER — gateway OpenAI-compatible, fallback provider otomatis ==========
const aiMessages = (ctx, msg) => [
  { role: 'system', content: systemPrompt(ctx) },
  ...(ctx.history || []).map(h => ({ role: h.role === 'model' || h.role === 'assistant' ? 'assistant' : 'user', content: h.text })),
  { role: 'user', content: msg },
];
const textOut = (c) => Array.isArray(c) ? c.map(x => x?.text || '').join('') : String(c || '');
const nineHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: 'Bearer ' + process.env.NINEROUTER_KEY,
});
async function nineCall(ctx, msg) {
  if (!nineOn()) return null;
  try {
    const res = await fetch(`${NINE_URL}/v1/chat/completions`, {
      method: 'POST', headers: nineHeaders(),
      body: JSON.stringify({ model: NINE_MODEL, messages: aiMessages(ctx, msg), max_tokens: 800, temperature: 0.85, stream: false }),
      signal: AbortSignal.timeout(14000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return textOut(data.choices?.[0]?.message?.content).trim() || null;
  } catch { return null; }
}
async function* nineStream(ctx, msg) {
  if (!nineOn()) return;
  let res;
  try {
    res = await fetch(`${NINE_URL}/v1/chat/completions`, {
      method: 'POST', headers: nineHeaders(),
      body: JSON.stringify({ model: NINE_MODEL, messages: aiMessages(ctx, msg), max_tokens: 800, temperature: 0.85, stream: true }),
      signal: AbortSignal.timeout(25000),
    });
  } catch { return; }
  if (!res.ok || !res.body) return;
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  const eat = (line, out) => {
    if (!line.startsWith('data:')) return;
    const payload = line.slice(5).trim();
    if (!payload || payload === '[DONE]') return;
    try {
      const j = JSON.parse(payload);
      const t = textOut(j.choices?.[0]?.delta?.content);
      if (t) out.push(t);
    } catch {}
  };
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop();
    for (const raw of lines) {
      const out = [];
      eat(raw.trimEnd(), out);
      for (const t of out) yield t;
    }
  }
  if (buf.trim()) {
    const out = [];
    eat(buf.trimEnd(), out);
    for (const t of out) yield t;
  }
}

const MODEL_FALLBACKS = [MODEL, 'gemini-2.5-flash-lite', 'gemini-flash-lite-latest'];
async function geminiCall(key, ctx, contents, model) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt(ctx) }] },
      contents,
      generationConfig: { maxOutputTokens: 800, temperature: 0.85 },
    }),
    signal: AbortSignal.timeout(14000),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.map(p => p.text).join('').trim() || null;
}
// streaming versi live — yield potongan teks begitu datang dari Gemini SSE
async function* geminiRawStream(ctx, msg) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return;
  const contents = [
    ...(ctx.history || []).map(h => ({ role: h.role === 'model' ? 'model' : 'user', parts: [{ text: h.text }] })),
    { role: 'user', parts: [{ text: msg }] },
  ];
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + MODEL + ':streamGenerateContent?alt=sse&key=' + key, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt(ctx) }] },
      contents,
      generationConfig: { maxOutputTokens: 800, temperature: 0.85 },
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok || !res.body) return;
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop();
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const j = JSON.parse(payload);
        const t = j.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
        if (t) yield t;
      } catch {}
    }
  }
}

// streaming utama — 9Router dulu kalau aktif; kalau belum mulai yield lalu gagal, lanjut Gemini direct.
// Kalau router sudah menghasilkan sebagian teks, jangan fallback: dobel jawaban lebih buruk daripada potongan pendek.
export async function* bestieStream(ctx, msg) {
  let yielded = false;
  try {
    for await (const chunk of nineStream(ctx, msg)) {
      yielded = true;
      yield chunk;
    }
  } catch {}
  if (yielded) return;
  yield* geminiRawStream(ctx, msg);
}
// alias lama — endpoint yang sudah ada tetap memakai nama ini tanpa perlu tahu backend di belakangnya.
export async function* geminiStream(ctx, msg) {
  yield* bestieStream(ctx, msg);
}

async function gemini(ctx, msg) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const contents = [
    ...(ctx.history || []).map(h => ({ role: h.role === 'model' ? 'model' : 'user', parts: [{ text: h.text }] })),
    { role: 'user', parts: [{ text: msg }] },
  ];
  for (const m of MODEL_FALLBACKS) {
    try {
      const r = await geminiCall(key, ctx, contents, m);
      if (r) return r;
    } catch { /* coba model berikutnya */ }
  }
  return null;
}

async function brain(ctx, msg) {
  const routed = await nineCall(ctx, msg);
  if (routed) return { text: routed, source: '9router' };
  const direct = await gemini(ctx, msg);
  return direct ? { text: direct, source: 'gemini' } : null;
}

// ========== FALLBACK LOKAL — kalau Gemini mati/lambat ==========
const NEG = /sedih|capek|cape|bosen|bosan|bete|bt\b|marah|kesel|nangis|kecewa|takut|cemas|khawatir|pusing|sakit|stress|stres|galau|down|mewek|hancur|patah/;
const POS = /senang|bahagia|seru|asyik|keren|mantap|alhamdulillah|akhirnya|yeay|hepi|happy|lega|semangat/;
export function fallback(ctx, msg) {
  const { user, partner } = ctx, low = msg.toLowerCase().trim();
  const p = partner?.name || 'dia';
  const h = new Date().getHours(), salam = h < 11 ? 'pagi' : h < 15 ? 'siang' : h < 19 ? 'sore' : 'malam';
  if (/^(hai+|halo+|hi+|hei+|hello+|yo|hey|oi)/i.test(low)) return `Hai ${user.name}! 💜 lagi ngapain nih?`;
  if (/^(selamat )?(pagi|siang|sore|malam)/i.test(low)) return `Selamat ${salam}, ${user.name}! ☀️`;
  if (NEG.test(low)) return pick([`Peluk jauh dulu 🤗 kenapa?`, `Aduh ${user.name} 🥺 ceritain pelan-pelan, aku dengerin`, `Kedengerannya berat banget. ${partner ? `${p} juga pasti mau dengerin` : 'aku di sini dulu ya'}`]);
  if (POS.test(low)) return pick([`Asik! 🎉 apanya yang paling bikin senang?`, `Yeay, aku ikut senang 🥳`]);
  if (/kangen/i.test(low)) return `Kangen ya? 🥺 ${partner ? 'cerita dong, lagi kangen berat atau kangen biasa nih' : 'connect pasanganmu dulu yuk'}`;
  if (/makasih|terima kasih|thanks/i.test(low)) return `Sama-sama ${user.name} 💜`;
  if (/wkwk|wk+|haha+|hehe+|😂|🤣/i.test(low)) return `Wkwkwk ikutan ketawa 🤣`;
  if (/lapar|makan|laper/i.test(low)) return `Lagi laper? 🍜 buruan makan gih, nanti masuk angin`;
  if (/tidur|ngantuk|insomnia|begadang/i.test(low)) return `Ngantuk ya? 😴 tidur gih, jangan begadang terus`;
  if (/film|nonton|series|drakor|anime/i.test(low)) return pick([`Ooh, mau nonton apa? 🎬`, `Film apa nih? Aku penasaran 👀`]);
  if (/lagu|musik|dengerin|playlist/i.test(low)) return pick([`Lagi dengerin apa nih? 🎧`, `Kirim dong lagu yang lagi sering kamu putar`]);
  if (/sayang|cinta|love|cium/i.test(low)) return `Aww 🥰 ${partner ? `sama ${p} kan pasti hehe` : 'so sweet'}`;
  return pick([
    `Hmm menarik! 🤔 terus gimana?`,
    `Oh gitu~ cerita lagi dong 👂`,
    `Iya iya, terus? aku dengerin`,
    `Eh serius? lanjutin lanjutin 👀`,
    `Wkwk random banget, tapi aku suka 😄`,
    `Oke noted! Terus habis itu gimana?`,
  ]);
}

// sapaan proaktif — langsung ke Gemini biar nggak ke-intercept dataReply
export async function aiGreet(ctx, waktu, hint) {
  const msg = `Tulis sapaan selamat ${waktu} buat ${ctx.user.name} — 1-2 kalimat hangat kayak sahabat, tema kali ini: ${hint}. PENTING: lihat riwayat chat — JANGAN ngulang tema, kata pembuka, atau pola kalimat yang udah pernah kamu pakai. Kalau sebelumnya udah bahas jadwal/ngapain/rebahan, sekarang GANTI TOTAL topiknya. Jangan pakai asterisk atau tanda kurung. Jangan mulai dengan Sore/Siang/Pagi Rio dua kali berturut-turut.`;
  return (await brain(ctx, msg))?.text || null;
}

export async function aiChat(user, partner, schedules, ctx, message) {
  const local = await dataReply(ctx, message);
  if (local) return { reply: local, source: 'local' };
  const r = await brain(ctx, message);
  if (r?.text) return { reply: r.text, source: r.source };
  return { reply: fallback(ctx, message), source: 'fallback' };
}
