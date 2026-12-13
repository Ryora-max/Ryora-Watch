# LYNX LIFE by Ryora — Agent Context

## App
Couple-only PWA untuk Rio & Ara. Express + Socket.IO + SQLite lokal (`data/couple.db` via npm `libsql` — JANGAN better-sqlite3/@libsql/client). Server entry `server/boot.js` (port probe dulu, anti double-instance). Deploy: push ke `main` di github.com/Ryora-max/Ryora-Watch → `deploy/watch.cjs` poll 60s → restart. Live: https://ryora.lyrebird-butterfly.ts.net (Tailscale Funnel). SW cache `ryora-<commit>`. Auth header `x-token` (tabel `users`).

## DB facts
- `chat_msgs` = chat AI bestie; `couple_msgs` = chat pasangan. JANGAN tertukar.
- Arsitektur: SQLite lokal primary + mirror backup ke Turso tiap 5 menit (write-only). Embedded replica DIMATIKAN permanen (WalConflict bricking).
- Gender user sengaja NULL → one-time prompt "kamu yang mana?" → aktivasi mascot gendered.

## Verifikasi visual — playwright-cli (JANGAN puppeteer, flaky!)
```
playwright-cli open --browser chromium --mobile "http://localhost:3000"
playwright-cli snapshot   # cari ref e8/e9 dll
playwright-cli fill e8 "Rio"; playwright-cli click e9
playwright-cli screenshot --filename="C:\Invest\test\x.png"
playwright-cli close
```
Chrome sistem tidak ada — WAJIB `--browser chromium`. Nav pakai `data-t` bukan `data-tab`. Test script lama di `test/*.cjs` (puppeteer, unreliable). Chrome headless zombie: bersihkan berkala. Playwright ke localhost kadang timeout intermiten (Windows TCP flake, BUKAN bug app — curl+produksi normal): retry 2-3x, test harness sudah pakai pola retry.

## Desain state (17 commit rombak per 2025)
Palet pink hangat, Fredoka display + Quicksand body (SUDAH fix: body sempat reference Plus Jakarta yg tak ter-load). Spring easing `--spring`/`--springbig`. CSS strategy: override additive di akhir `public/style.css` (cek duplikat!). Landmark `public/app.js`: `renderChatTab` (input+sticker), `cmsgRow` (.cmsg.me .cbub), `renderKita` (.kitahero/.khday), `ding()` motif suara, `partner:status` hearts, `care:receive` hearts.
Stiker: 8 pose (4 mascot gendered `/m-(cewe|cowo)-(wave|love|phone|cal).png` + 4 `/couple-*.png`), whitelist server `/api/msg` kind=stk, mirror double-tap, panel di ATAS input.

## Skill repos terinstall di ~/.agents/skills/ (Des 2025)
impeccable, ui-ux-pro-max, unslop, humanizer, ponytail, frontend-design, web-design-guidelines, scroll-craft, security-audit, archify, design-taste + playwright-cli (npm global, chromium installed).

## RENCANA ROMBAK TOTAL (user minta pakai semua repo) — eksekusi berurutan:
1. impeccable critique SEMUA tab — manual playbook (JANGAN binary .exe — user pilih jalur aman). Baca ~/.agents/skills/impeccable/reference/critique.md + craft-floor.md sebelum edit UI. Ranking P0-P3.
2. web-design-guidelines — audit a11y: focus-visible, aria-label icon-buttons, semantic HTML, form labels.
3. unslop — deteksi AI-slop per screenshot tab.
4. ui-ux-pro-max — validasi palet/font pairing.
5. humanizer — rewrite copy AI bestie (server/ai.js) biar natural.
6. frontend-design + design-taste — validasi estetika + finish-gate.
7. security-audit — full pass (app exposed internet via funnel!). Baca SKILL.md-nya, mode focused review.
8. ponytail — disiplin saat refactor.
9. archify — diagram arsitektur app sbg dokumentasi.
10. scroll-craft — OPSIONAL: landing page sinematik LYNX LIFE (terpisah dari app).
11. daftar-api-lokal-indonesia (farizdotid) — referensi API: cuaca/sholat utk tab Map.
12. graphify (safi-shamsi) — DONE (9 Des): knowledge graph di `graphify-out/` (graph.html interaktif + GRAPH_REPORT.md, 356 nodes/21 komunitas, code-only AST + label Gemini). venv di ~/graphify-venv (BUKAN di repo — uv trampoline patah kalau venv dipindah, panggil `<venv>/Scripts/python.exe -m graphify`). Exclude wajib: test/* android/* public/vendor/* .archify/* — tanpa itu graph penuh vendor/test junk. Refresh setelah ubah kode: `graphify update .` (gratis). Labeling butuh `pip install openai` di venv + GOOGLE_API_KEY env.

## 6 repo BELUM ketemu — user harus paste link:
dsh free model, Hallmark, openmausbot, modern web guidance, design.md, 9 routerz

## Pelajaran insiden cleanup (Des 2026)
- Pair AKTIF Rio/Ara = 88fb6de7 (akun dibuat 30 Nov). Pernah hampir terhapus dalam cleanup karena nol couple_msgs — padahal last_seen 1.8 jam! ATURAN: nol aktivitas BUKAN bukti junk kalau last_seen user-nya baru. Cek last_seen SEBELUM hapus apapun.
- Snapshot pre-cleanup: data/couple.db.pre-cleanup-* (jangan dihapus sebelum yakin seminggu).
- Mirror Turso tidak pernah propagate DELETE — prune manual kalau cleanup lokal.

## ⚠️ PELAJARAN META DARI USER (paling penting!)
**"Banyak melenceng gak sesuai permintaan"** — user kritik sesi-sesi lalu terlalu banyak kerja di luar yang diminta (infra/audit/index/archify berlebihan) sementara yang USER MAU — visual 2D, maskot, tampilan — cuma 5/10. ATURAN BARU: kerjakan PERSIS yang diminta user, prioritas visual/konten yang mereka lihat tiap hari. Infra/audit cuma kalau diminta atau benar-benar blocking. Tanya dulu sebelum ekspansi scope.

## 🔥 PRIORITAS USER (feedback langsung — kerjakan duluan sesi depan!)
User nilai visual **5/10**. Keluhan nyata:
1. **Maskot banyak yang crop-nya KOTOR** — pinggiran tak clean/rapi, kemungkinan sisa background putih atau potongan kasar. Audit SEMUA PNG maskot (/m-*.png, /couple-*.png) — re-crop/remove background, pertimbangkan regenerate aset.
2. **"maksimalin 2D"** — user mau dunia 2D-nya dimaksimalkan: lebih banyak maskot/ilustrasi/doodle di lebih banyak tempat, bukan cuma tempelan.
3. **"belum ter-update semua"** — masih ada layar/komponen yang ketinggalan rombakan.
4. User terbuka banyak ide — kasih saran proaktif.
Kandidat repo: design-taste/hallmark/ui-ux-pro-max untuk push visual ke 8-9/10. scroll-craft untuk landing page kalau diminta.

## Fitur besar terpasang (Des 2025)
- **AI Live mode** (8c3766c): `enterLive/exitLive/liveFeed/liveTtsPump` di app.js — overlay Gemini-Live style, TTS streaming per-kalimat, STT continuous+interim. PENTING: regex liveFeed pakai `
` escape — saat edit via python heredoc backslash sering termakan, cek syntax dengan `new Function` sesudahnya!
- Streaming AI (f6ca195): `ai:gchunk` akumulatif → `ai:done` final, privat+group.
- Group chat AI: awali `/ai` atau sebut nama bestie di chat couple.
- Strip cuaca map (105ea8f): `renderWxStrip` — butuh lokasi di-share, auto-hide kalau null.
- Strip sholat map (b9d32e7): `renderPrStrip`+`prayerFor` (server/ai.js) — MyQuran API, chain coords→nominatim→cari kota (preferensi KOTA/KAB sesuai tipe nominatim!)→jadwal harian, semua di-cache. Countdown HANYA di kartu sendiri (tz kota dia tak diketahui). Tap strip = panel grid 6 waktu × 2 kota. Tombol pin/geo sekarang dalam flow flex `.strip-top`/`.mapbtns` — JANGAN kembalikan ke absolute top-right (overlap strip!).
- Push contextual card (3c663bf): JANGAN auto-requestPermission saat load — harus gestur user.
- created_at pair JANGAN dimanipulasi tanpa restore terverifikasi — test milestone lalu gagal restore diam-diam (counter hari salah berminggu).

## Infra warnings
- `ryora.vbs` startup jahat SUDAH di-disable (double server tanpa boot probe). Jangan re-enable.
- Watcher hardened + `deploy/loop.bat` watchdog. watch.cjs async anti-freeze (ffc7b2f) — execSync git fetch hang tak bisa lagi membekukan event loop. Heartbeat `[deploy] ♥` tiap 10 menit = bukti hidup. Kalau app mati: jalankan `start-ryora.bat`.
- Transient 502 saat deploy restart itu normal (~5-10 detik).
- Jangan pernah jalankan 2 node server bersamaan — DB corruption risk.
- Bersihkan pesan test dari couple_msgs setelah testing!

## Sesi maskot+2D (5 Des 2026) — DONE
- **Pipeline aset TERDOKUMENTASI**: test/build_assets.py (ekstrak 8 stiker m-* dari sheet), build_couples.py (komposit couple + mascot), build_extras.py (robot.png + doodle-heart.png). Teknik: flood-fill near-white dari border → connected components → distance-transform clustering ke 4 body terbesar. Robot cowo sempat salah-cluster — fixed pakai EDT bukan bbox distance. Stroke putih die-cut di-bake (bukan CSS).
- **couple-wave/love dikomposit** dari piece sheet (bukan art asli — sumber aslinya kepotong tak terselamatkan). Kalau user masih punya sprite sheet couple asli, bisa re-ekstrak lebih otentik — TANYA user.
- **bestie AI = robot** — kanon baru: avatar, bubble, orb live, empty state semua robot.png. Jangan balik ke mascot user.
- **FIX --acc zombie**: dipakai 56x tak pernah didefinisikan sisa refactor. Sekarang `--acc:var(--accent)` di body (bukan :root — accent di-override di body, bukan html!). Kalau tema custom berubah, cek rantai ini lagi.
- mascot-cewe/cowo.png = wave bersih body+robot, saat ini BELUM dipakai UI manapun — cadangan.
- Aset lama yang kotor disimpan di test/backup_orig/ (boleh dihapus kalau sudah yakin).
- Pin peta sekarang maskot die-cut (mkPin) — fallback dot huruf kalau gender null.

## Sesi animasi+aset bersih (6-7 Des 2026) — DONE
- **Standar aset BARU = body-only** (commit 87b1d22): semua m-*/couple-*/mascot-* diekstrak ulang hanya komponen maskot utama — prop menyatu (hati/HP/kalender) tetap, satelit lepas (robot mini, bintang, hati mengambang) DIBUANG. Alasan: di 64px satelit terbaca bintik kotor. Robot bestie tetap di couple-wave (tengah) & robot.png. Regenerasi: ubah group_comps thresh → render [body] saja (teknik sama, final4 = hasilnya).
- Animasi game lengkap: ular tangga (bidak hop per sel via ctr() zigzag, dadu kocok, ular/tangga slide), randShow (coin flip 3D/dice tumbling/dspin slot — settle() rewrite nobx, mascot di tail persist), xoxo tttp diff-pop, suit janken overlay shake→reveal, match/quiz pop-in, tappulse, focbreath ring, memory mflip (sudah ada), kado capunwrap (seen-set anti re-animasi via window._capSeen).
- fxPop clearProps:'all' MENGHAPUS inline font-size — ukuran teks hasil harus di class CSS (.nbfinal), bukan inline.
- nav button .click() via eval kadang tak memicu — panggil goTab('tab') langsung.
- **Injeksi token test**: `let token` dibaca sekali saat load. Set `localStorage.cw_token` saja TIDAK cukup — `api()` 401 → menghapus localStorage + reload. Cara benar: `token='…'; localStorage.cw_token=token` lalu panggil `boot()` manual, TANPA reload.
- **Proxy OSM** (1613922): `/api/tile/{z}/{x}/{y}.png` tanpa auth (img tak bisa kirim header) — path di-hardcode ke tile.openstreetmap.org, hanya pola numerik, rate-limit 300/menit. Ini sengaja terbuka; abuse hanya bandwidth tile. `/api/geo/rev` pakai auth.
- Audit runtime yang proven: pasang `window._errs` collector (error+unhandledrejection+console.error) → goTab semua tab → hitung error. Semua 8 tab 0 error, 16/16 API 200.

## Pelajaran sesi lanjutan (commit 0fed708) — night theme + robustness
- **Night theme scrapbook dulunya rusak tiap malam** (auto-switch 19:00-05:00!): hardcoded light !important di section scrapbook. Pola fix yang benar: `color-mix(in srgb, var(--ink) X%, transparent)` untuk border/tint — AUTO-FLIP karena --ink gelap↔terang. HATI-HATI: custom property yang isinya var() lain di-resolve di elemen tempat dia DIDEFINISIKAN — jadi --rose-soft dkk tetap butuh override eksplisit di `[data-theme=night] body`, sedangkan color-mix langsung di property (bukan di custom prop) aman.
- **Test regresi wajib dua tema** tiap edit CSS scrapbook — light harus identik, night koheren.
- `api()` return `{error:'offline'}` saat fetch gagal — SEMUA arraycache wajib lewat `syncSched()` pola Array.isArray (jangan assign langsung!). TypeError berulang di HP user tiap deploy restart kalau tidak.
- `catchUp` bisa kebutulan boot (me masih null) — sudah ada guard; pola yang sama mungkin perlu di handler socket lain kalau error serupa muncul.
- `.ailive` overlay sekarang `var(--paper)` — jangan pakai `--bg` (tak pernah ada).
- Verifikasi visual pin peta di headless: suntik L.marker manual via eval — geolocation mock telat kalau app sudah boot (watchPosition jalan saat load).
- Scroller miss tab = `.misspage` (bukan #view). Games = tab `miss` (label "🎮 Main"), tidak ada tab terpisah.
- Console error `ERR_CONNECTION_REFUSED` socket.io di log lama = jendela server mati, BUKAN bug — cek dulu server 200 apa tidak. TypeError yang beneran bug.

## Pelajaran sesi polish lanjutan (commit 18e5283)
- **TRAP CASCADE TEMA**: inline style di `documentElement` (html) KALAH sama rule CSS yang ngeset var di `body`. Custom theme bertahun mati karena ini. Kalau mau override var yang di-set di body, inline-nya harus di `document.body.style`. CSTYLES cleanup juga dua-duanya.
- **Tema scrapbook bekerja begini**: sakura/mint/peach = tint `--paper/--paper2/--ink/--stitch/--inputbg` di `[data-theme=X] body` (rose tetap konstan — arah seni). Custom: acc→`--rose/--rose-deep/--rose-soft`, bg→`--paper/--paper2/--inputbg`. Jangan tambah hex rose hardcoded baru — pakai var biar custom theme tetap jalan.
- Test game multiplayer di headless: inject state langsung (`ultaState = {...}; ultaOpen()`) — tak perlu dua browser.
- Token ular tangga pakai pola board-piece: `.x:has(img.masc) { background:none }` + img overflow `bottom:55%` — bidak berdiri di atas sel.
- kv store berisi vapid + state game per-pair (`spin:<pairid>`) — cleanup test pair harus cek kv juga.

## Pelajaran test harness + voice-first (Des 2026, sesi rombak AI)
- Test pair INSERT manual harus status 'sealed' di tabel pairs — 'paired' bikin boot mentok di pairScreen. Kolom wajib: id, code, status, created_at.
- Token auth = localStorage.cw_token. Bypass onboarding: cw_setup_done=1. Tour overlay: klik tombol 'Lewati' (tidak ada flag).
- Inject token HARUS eval terpisah dari location.reload — eval yang me-reload sering hilang tak ter eksekusi di playwright-cli Windows.
- Drawer tutup: document.getElementById('drawer').style.display='none' (bukan class .open).
- Voice AI: ensureAIRec() idempoten pembuat aiRec — JANGAN PERNAH hapus tanpa ganti, STT mati diam-diam (orb tampak listening tapi tidak ada recognition). Auto-start listening di renderAI adalah fitur 'langsung ngobrol' — jangan dihapus.
- Frame discipline: user benci elemen overflow/kepotong — maskot peek (top negatif/absolute keluar card) dilarang. Semua maskot harus di dalam kontainer. Verifikasi zoom screenshot.

## 🔥 Fix crash-loop deploy (3392ec6, Des 2026) — pelajaran penting
Server pernah crash-loop ratusan kali/hari (mati-hidup tiap 30-90d). Akar masalah GANDA:
1. `boot.js` zombie-killer dulu BUTA — taskkill apapun di :3000 termasuk instance sehat → 2 instance saling bunuh tanpa henti. Sekarang health-check HTTP dulu: respons apapun = sehat = exit sopan.
2. Watcher exit-handler tidak cek identitas proses (`server !== child`) — proses lama yang digantikan tetap memicu spawn → populasi meledak. WAJIB pertahankan identity check ini kalau edit watch.cjs!
3. `restart()` harus tunggu exit event betulan, bukan tebak timeout.
4. Watcher TIDAK pernah update dirinya sendiri — setelah edit watch.cjs, proses watcher harus dibunuh manual (loop.bat bangunkan dalam 10d). Cari pid: powershell Win32_Process filter CommandLine match watch.cjs. MSYS_NO_PATHCONV=1 untuk taskkill di Git Bash!
5. `deploy/watch.log` di disk STALE (logging ke jendela cmd loop.bat, bukan file). Verifikasi stabilitas: netstat pid :3000 harus SAMA selama 5+ menit.

## 🔥 Fix freeze total "terputus terus" (5ef9c89, 9 Des 2026) — akar masalah Windows console
Server berulang kali beku total (proses hidup, 0 CPU, SEMUA request hang — HTTP+socket mati tapiSW cache bikin app tampak hidup). AKAR MASALAH: seluruh rantai server→watcher→loop.bat menulis stdout ke SATU jendela console interaktif. **Di Windows console-write itu SINKRON** — kalau jendela masuk mode select/mark (user klik tak sengaja) atau macet, console.log pertama membekukan proses SELAMANYA. Bukan crash → tak ada exit event → watcher buta. Bukti waktu kejadian: server 0 CPU (blocked syscall), tanpa anak git/cmd, backup child ikut nyangkut jam sama, loop.bat sendiri tak bisa lanjut.
ATURAN BARU — JANGAN PERNAH tulis ke console interaktif:
- watch.cjs log ke `deploy/watch.log` (wlog), server di-spawn stdio fd → `deploy/server.log`. Cek kesehatan server: `tail deploy/server.log`, BUKAN jendela console.
- loop.bat redirect node ke `deploy/node-outer.log`.
- Health watchdog: watcher ping `/healthz` tiap 30d — 3x gagal = restart paksa. Freeze penyebab APAPUN sekarang self-healing ≤±90d.
- `execSync` tanpa timeout DILARANG di server runtime — gitHead dibaca murni dari file .git (lihat server/index.js). execSync git di Windows bisa hang (AV/lock) = freeze total.
- Backup child yang nyangkut dibunuh parent setelah 4.5 mnt.
- Client: connBar debounce 4d — reconnect singkat normal di HP tidak lagi menampilkan bar kuning. paintDot tetap jujur.
- Kalau mau restart rantai deploy: kill watch.cjs saja, loop.bat bangkitkan 10d. Kalau loop.bat juga mati: `powershell Start-Process cmd -ArgumentList '/c','deploy\loop.bat' -WorkingDirectory 'C:\Invest' -WindowStyle Minimized`.

## 🔥 PIVOT ARAH VISUAL (sesi pixel-cozy, user-approved eksplisit)
User minta desain diubah jadi **perpaduan Minecraft × Harvest Moon** untuk LANDING+APP, SATU dunia, **ganti total** (bukan tema). Yang disuka user: kotak-kotak voxel/pixel + dunia kecil yang hidup + cozy farming warm. Strategi maskot: CAMPUR — maskot existing di-pixel-kan (downscale+posterize+hard alpha, pipeline `test/pixelate.py`/`pixelbatch.py`), props pixel baru dari nol (`test/pixelprops.py`: grass block, hati, sprout, bunga, fence, awan, matahari, pohon, tulip, jamur, drop, star — grid 16x16 charset→palette).
- Batch 1 TERPASANG: semua m-*/couple-*/robot/mascot PNG ditimpa versi pixel (file lama aman di git history), `public/pixel/` berisi px-* + prop-*, lapisan `PIXEL-COZY WORLD` di akhir style.css (langit-rumput siang, indigo-bintang malam, panel perkamen chunky border coklat, tombol voxel tekan-turun, strip rumput di atas nav, input petak tanah). SW bump v90 — WAJIB tiap ganti aset karena image cache-first.
- BELUM (fase berikutnya): washi-tape pink scrapbook masih tersisa di kartu (perlu diganti motif voxel/kebun), grass strip nav belum diverifikasi visual, pixel font display (Press Start 2P/VT323) belum di-vendor, konversi per-tab (uang/jadwal/map/games), dunia-yang-hidup (tanaman tumbuh dari interaksi, hewan, cuaca), landing page scroll-craft pakai dunia ini (brief awal di scrollcraft/builds/lynx-life/BRIEF.md — perlu ditulis ulang ke dunia pixel, grammar split-stage masih cocok: dua ladang jadi satu).
- Maskot itu lynx cat (ungu=cowo, oranye=cewe). image-rendering:pixelated wajib di semua img sprite.

### Update batch 2-4 (commit 11c955b s/d e9a4e7b, 9 Des malam)
- Batch 2 (11c955b): Press Start 2P di-vendor di `public/vendor/fonts/pressstart2p.woff2` + fonts.css; tombol voxel menyeluruh `#view button`; hati pixel di miss; filter peta night; splash converted; theme-color siang/malam.
- Batch 3 (b0e86f4): login/pair screen masuk dunia (judul pixel font + strip rumput/tulip/bunga di tepi bawah via `.screen::after`), empty states tumbuh sprout/bunga, baris uang petak perkamen, awan kedua lambat di home, radius seragam 8px.
- Batch 4 (e9a4e7b): papan ular tangga petak tanah/rumput — nama kelas asli `.ultacell` (batch 2 salah tulis `.ulta-cell`); `.memcell` bukan `.memcard`; dadu `.uldie` blok kayu; kalender today petak daun; credit pixel font; `.gbar` progress daun; layar miss: `.miss-mascot` lepas bingkai scrapbook, `#missBig` petak voxel + hati pixel `prop-heart.png` (SVG glossy disembunyikan via CSS).
- Tema dikunci 2: Siang/Malam saja. Auto-malam 19:00-05:00. Migrasi otomatis tema lama.
- Batch 5+6 (592611d): polaroid/foto miring jadi petak lurus; SEMUA jahitan dashed dekoratif jadi solid; peta sepia-perkamen siang / indigo malam (`.leaflet-tile-pane` filter — jangan dikembalikan terang); ular tangga terverifikasi visual: petak tanah/rumput, dadu voxel, bidak mascot. Fix miss: rule scrapbook lama `#missBig` line ~1701 (outline dashed + blob glossy) HARUS tetap dinetralkan — hati pixel pakai `.hb` background (::before di button tidak reliable). touchbtn voxel solid.
- Drawer & home terverifikasi dua tema: sudah koheren voxel-cozy. Test injection game: `ultaState` itu let di script-scope — `window.ultaState=` TIDAK tembus; pakai bare `ultaState={order:[me.user.id,'x'],pos:{...},turn,dice}` di eval.
- Tanaman cinta 6 stage pixel (c241f86): `public/pixel/plant-0..5.png` digambar dari nol via `test/pixelplants.py` (grid charset 16x16, pola sama seperti pixelprops.py). gStage render `<img class="gplant" src="/pixel/plant-{stage}.png">` — stage di-cap 0-5. Pohon rindu stage 5 = kanopi hati besar. Tambah stage baru = tambah grid di pixelplants.py + naikkan cap.
- Presisi layout home (batch 7): ritme 8/12/16 seragam; `#gStage` sekarang petak grass-block mini (gradient rumput+tanah, border voxel) — tanaman tumbuh DI ATAS petaknya; nudge/mood/hero disejajarkan flex. Pola ini template untuk tab lain (uang/sched/chat belum dapat giliran presisi).
- Presisi uang+sched+games (batch 8-12, commit 13def29 s/d 9fd582a): hlabel global = judul pixel uppercase + hsub font body + garis tanah; chip/stat uang petak voxel dengan warna kontras dua tema; saldo emas pixel font; primary solid rose voxel (glossy mati); segtoggle aktif daun; sbtn/randbtn warna identitas --c solid voxel. PELAJARAN PENTING: rule primary rose memakai rantai :not panjang = specificity raksasa — komponen baru yang mau dikecualikan HARUS masuk daftar :not di rule itu sendiri (`:not(.segtoggle button)` dst), override terpisah akan KALAH walau !important. Kelas asli games: `.tttc` (xoxo), `.memcell`, `.suit`, `.tod`, `.qopt`, `.care`. Test game injection: renderTtt({board,turn,done}) & renderMem({cells,matched,scores,turn,done}) — keduanya render inline di miss tab, bukan modal.
- BELUM (lanjutan): layout/presisi struktural per tab (spacing rhythm, alignment — home dulu); dunia-yang-hidup deeper (bibit cinta jadi tanaman betulan yang tumbuh, cuaca/musim, hewan); landing page scroll-craft (brief di scrollcraft/builds/lynx-life/BRIEF.md — tulis ulang ke dunia pixel, grammar split-stage: dua ladang jadi satu); sprite pixel native digambar ulang (sekarang hasil konversi); modals lain (kado, letter, bucket) belum disurvei visual; memory/xoxo/suit board belum diverifikasi visual.
### Update batch 13-14 (commit 2ab84d0 + b49465f, 10 Des)
- MODAL SELESAI dikonversi + terverifikasi visual dua tema. Pelajaran penting:
  - **Overflow kado/settings**: `.card` base punya `width:100%` — absolute `.settings` dengan `left:16;right:16` jadi over-constrained, `right` diabaikan, kartu keluar layar 16px. Fix: `left:0;right:0;width:min(400px,calc(100% - 32px));margin auto`. Kado modal itu `.settings.card` di-append ke `#view`, BUKAN modal fixed.
  - **Modal surat** (`letterWrite/letterRead`) itu `.wmodal > .lettercard` di-append ke `document.body` — DI LUAR `#view`, jadi rule voxel `#view button` TIDAK kena. Rule modal harus eksplisit `.wmodal button`. Stripe airmail merah-biru di `.lettercard::before` dipertahankan (tema surat Harvest Moon) — hanya frame+tombol yang voxel.
  - `.gpickbig` gender picker, `.gpick` pill, `.wmonth` welcome juga sudah solid voxel/daun — tidak ada lagi `--grad` transparan text-clip di modal.
- Batch 14: SEMUA border dashed dekoratif di permukaan harian mati (league, stkpanel, nudge, pinhint, feedrow, rstbox, lmweek, code, hphotobtn) + night variant. Sisa `--grad` di base style.css (button/avatar/chat bubble) sudah termask dalam #view — aman.
- SW cache otomatis di-rewrite deploy watcher jadi `ryora-<commithash>` — bump manual v### tetap dilakukan sebagai fallback konvensi.
- Bucket list = section inline `.msect` di tab sched (BUKAN modal) — sudah kena voxel #view, tidak perlu kerjaan khusus.
- Batch 15 (e3e3a34): PRESISI KITA SELESAI — `.msect` dulunya transparan polos (flex column), sekarang panel perkamen voxel + night; `.mfold` dedupe bingkai; `.khground` hero = petak grass-block repeat-x (maskot couple berdiri di tanah); `.srow` berlapis inputbg; `.hsub` dalam msect dikunci body-font. Efek samping positif: bucket list sched ikut ter-panel.
- Batch 16 (10c8d75 + 43ca30e): KEBUN HIDUP — tanaman bisa disiram. `POST /api/garden/water` sekali/hari/orang (state kv `water:<pairid>` {total,log{uid:iso}} — tanpa migrasi), xp +4/siram masuk xp total; GET /garden sertakan wateredMe/wateredPartner/waters. Client: ketuk #gStage → waterAnim (5 wdrop prop-drop jatuh + gplant bounce .gwatered), refreshGarden() refactor. heartRain: glyph ❤ teks diganti `<img prop-heart.png>` di KEDUA path (GSAP+fallback) — glyph lama render hitam karena U+2764 tanpa FE0F jadi text-presentation. CATATAN TEST: GSAP cek pakai window.gsap BUKAN window.G (G itu const closure); heartRain global bisa dipanggil manual; mesin berat bikin img decode telat — verifikasi visual hujan hati di mesin ini tidak reliable, DOM+asset sudah terbukti benar.
- Verifikasi night games SELESAI (11 Des): memory (.memcell daun/paw gelap), suit/mulai tiles, love league — semua voxel koheren, 0 error. XOXO .tttc pakai var warna sama = otomatis dua tema.
- Batch 17 (7984564 + fix verifikasi): CRITTERS TERVERIFIKASI visual dua tema (12 Des). Kupu+burung siang / kunang-kunang malam di home. Sprite `public/pixel/crit-*.png` dari `test/pixelcritters.py`. Pelajaran fix: `.critters` harus ABSOLUTE di `.home` (bukan fixed) supaya ikut scroll pergi dan tak pernah menempel di kartu; kunang-kunang dipisah ke `.gardenflies` dalam `.garden` (di sekitar `#gStage`, tidak menimpa teks). Masuk/keluar layar di-fade, animasi horizontal pakai transform/translate (bukan left/margin), `prefers-reduced-motion` menyembunyikan critters. Screenshot bukti: `test/survey8/c17-home-day-final-abs.png` + `c17-home-night-final2.png`; 0 error runtime. test/crittercheck.cjs masih sering hang saat chromium.launch di mesin ini — playwright-cli session manual yang berhasil dipakai.
- Batch 18 (e6ee57d): PRESISI CHAT/KITA MINOR SELESAI — cpbtn header/input kini petak voxel terlihat (dulunya stiker+kamera mengambang tanpa hit-target visual), cdate/aiava/csitem masuk voxel, cmdel jadi netral kecil (bukan badge merah ramai), stkpanel flex-wrap 4 kolom sehingga 8 stiker tampil utuh tanpa crop horizontal. Di Kita: feedrow/statcell/tswatch/galcell/secitem/rstgrid/bakbox dibersihkan dari sisa scrapbook (pink tint/rotasi/sticky-note hardcoded). Statcell diperbaiki struktural: `.svgi` display block + `.statcell span` menelan `.sn` dulunya bikin ikon turun baris, angka 10px, tile 109px; sekarang icon+angka satu baris, angka Press Start 11px, tile 74px. Emoji paw 🐾 di appcredit dibuang — render OS seperti noda hitam. Terverifikasi visual dua tema (test/survey9/*-after.png), fresh load tanpa SW, 0 error runtime.
- Batch 19: CUACA AMBIENT HOME SELESAI + TERVERIFIKASI (12/13 Des). Helper `wxKind/wxSkyHtml/mountWxHome` di app.js; layer `.wxsky` absolute 310px di-prepend sebagai anak pertama `.home` (z-index 0, pointer-events none, ikut scroll, tidak menimpa kartu). Ambient memakai cuaca `w.me` saja — jangan fallback ke partner karena langit home adalah langit user. Kategori WMO: clear/cloud/rain/storm/fog/snow. Siang cerah = `prop-sun`, malam cerah = `prop-moon` baru + `prop-star`; hujan/badai = awan + `prop-drop`; kabut band transparan; salju = star diputihkan. Petak kebun dapat class `wxg-*`; rain/storm menggelapkan tanah + puddle pixel CSS. `html[data-wx]` meredupkan bintang global night saat cloud/fog/rain/storm. Chip `#hWx` sekarang sprite pixel + span flex dua baris rapi, bukan emoji OS. Animasi precip hanya finite 3.8d transform/opacity (bukan infinite, jadi tidak perlu pause control); reduced-motion mematikan animasi cuaca plus dekor home (`#gStage`, mascot float/zzz, lmheart) — critters memang sudah hilang. SW bump v112 karena aset baru `public/pixel/prop-moon.png` (digambar lewat pipeline pixelprops lokal; script pipeline pixel memang masih untracked seperti pipeline pixel lain). Test pair Sky/Sora kini punya row `latest_loc` sintetis supaya `/api/weather` mengembalikan data nyata — jangan bingung kalau strip cuaca map aktif di pair test. Bukti visual: `test/survey10/wx-final-day.png`, `wx-final-night.png`, `wx-storm-day-v2.png`, `wx-storm-night.png`, `wx-clear-night-moon.png`, `wx-fog-day.png`, `wx-chip-day-v2.png`, `wx-storm-night-reduced.png`; fresh load tanpa SW OK, semua tab 0 runtime error, computed reduced-motion semua animationName none.
- Batch 20: MUSIM TROPIS + GROUND HERO SELESAI (12 Des). `wxSeasonKind()` memetakan Nov–Apr = wet / Mei–Okt = dry. Hero `.mascot` kini punya petak tanah `::before` dari `prop-grassblock` TEPAT di dalam frame (bukan overlay fixed; z0 di belakang mascot+bubble) sehingga maskot benar-benar berdiri di dunia. `.seasonprop` memakai aset existing: wet = `prop-mushroom`, dry = `prop-flower` (bukan tulip — terlalu kecil/ngeprin), width 48px = integer scaling 3× dari sprite 16px. Dry men-sepiakan strip sedikit, night menggelapkan strip+prop. Verifikasi: `test/survey11/b20-final-day2.png` (wet day), `b20-final-dry-day.png` (dry forced), `b20-final-day.png` sebenarnya night karena applyTheme awal — tetap bukti night valid; reduced-motion prop/ground tetap tampil dan semua animasi dekor computed `none`; sweep home/chat/map/sched/uang/miss/ai/kita/home 0 error. PITFALL: set localStorage theme saja tidak cukup kalau halaman sudah load — panggil `applyTheme()` setelahnya karena tema awal sudah terlanjur di-set sebelum injeksi.
- Batch 21: SPRITE PIXEL CLEANUP TERVERIFIKASI (12/13 Des). Semua PNG mascot/couple/robot/mascot-*/doodle-heart ditimpa dari ulang source high-res body-only commit 87b1d22 (diekstrak ke `test/spriteaudit/orig87`), BUKAN dari PNG pixel yang sudah jadi. Pipeline final lokal `test/spriteaudit/finalize_native.py`: strip exterior white die-cut stroke dengan connected-component near-white yang menyentuh transparency (bagian putih interior seperti kalender/-highlight tetap ada), LANCZOS ke native res (single 56, couple 84, robot 48, doodle 32), quantize 16 warna `dither=NONE` (ini fix besar — pipeline lama default dithering sehingga noise), alpha hard binary 0/255, lalu edge opaque yang menyentuh transparency digelapkan 58% sebagai outline native per-hue. Jangan tambah stroke putih lagi. Hasil visual: halo/noise putih hilang, sprite lebih slim tapi tetap terbaca di home/chat/sticker/Kita/AI; couple-cal tidak rusak. SW bump v113 WAJIB karena PNG cache-first. Bukti: `test/survey12/sprite-home-day.png`, `sprite-home-night.png`, `sprite-chat-stickers-day.png`, `sprite-kita-day.png`; sweep semua tab 0 error. Catatan verifikasi: hapus/unregister SW+caches dulu karena PNG cache-first.
- Batch 22: LANDING SCROLL-CRAFT PIXEL WORLD TERVERIFIKASI (13 Des). Landing statis baru di `/landing` dan `/landing.html` (`public/landing.html/css/js` + `public/vendor/scrollcraft/`). Route `/landing` harus tetap SEBELUM auth gate di server/index.js karena ini halaman publik pertama. Journey: hero dua padang terpisah → malam jarak → hati/stiker/bunga menyeberang → fitur dunia bersama → climax stitch/merge → resolve CTA. Semua copy Indonesia, aset pixel asli, tanpa emoji OS. Satu action utama: masuk/buka app.
- Signature landing: `.act-merge` pinned via `--sc-p`; halves world digeser ±50vw→0, zigzag stitch menyusut lalu fade, couple-heart muncul berdiri di ground. Cross-object act memakai transform/rotate scroll-driven di landing.js. Posisi horizontal copy memakai CSS `translate` (BUKAN `transform`) karena engine scrollcraft/data-cue menulis transform inline.
- Verifikasi landing: desktop 1280×720 + mobile 360×732 semua act, reduced-motion, semua gambar complete, ScrollCraft instances=1, local refs lengkap, node --check. Bukti `test/survey12/landing-*.png`. Reduced-motion tetap memakai gerakan scroll-driven user-controlled untuk merge/cross karena itu inti narasi, bukan parallax/dekorasi infinite.
- SISA ROADMAP: sprite sekarang sudah conversion bersih; redraw hand-native hanya opsional kalau user masih merasa kurang.
- Batch 23: GAME PANEL PRECISION + GROUP CHAT CONVERSATIONAL (13 Des, user report). Fix root memory "gak kebuka": `.memboard/.tttboard` tidak punya width → grid shrink ke min-content, sel cuma 4×4px tak bisa ditap. WAJIB width:100%. Suit kepotong karena 3×64px fixed di playbox 142px — sekarang `.suitrow` grid 3 kolom fluid + playgrid 1 kolom di ≤560px. Care "gak presisi": ikon x19 vs x27 acak — sekarang flex-start icon fixed 22px, semua x14/x46 konsisten.
- GROUP CHAT AI overhaul: dulu AI grup one-way karena ctx tidak pernah berisi percakapan grup (cuma history privat). Sekarang: `couple_msgs.meta` JSON `{ai,chain,reply}`; `groupAIReply(pairId,personaOwner,otherUser,instr,chain)` shared responder dengan `groupLogText` 12 pesan terakhir sebagai konteks; trigger = /ai, sebut nama bestie sendiri ATAU bestie pasangan (cross-persona!), ATAU reply pesan bestie. `banterLoop` = AI↔AI saling balas kalau saling sebut nama (atau 22% spontan di volley pertama), cap keras chain 2 per trigger user — anti loop + hemat API.
- PITFALL partnerOf: dulu SELECT tidak include ai_name/ai_gender/pair_id → cross-persona + banter diam-diam mati. Sekarang include. Kalau tambah kolom user baru yang dipakai AI, cek query ini.
- Reply-to chat: meta.reply id pesan; client long-press bubble 450ms → reply bar; quote `.cquote` bisa di-tap buat loncat+flash ke pesan asli. Server validasi reply id harus sesama pair (store.cmsg).
- PITFALL Windows heredoc: bash di mesin ini MEMAKAN backslash walau delimiter di-quote (`<<'PY'`) — `\n` berubah jadi newline beneran dan regex `\s` rusak. JANGAN patch JS/regex pakai heredoc; pakai tool edit/write atau file script.
- Bukti: test/survey13/b23-memory-fixed.png, b23-suit-fixed.png, b23-care-fixed.png, b23-chat-replies.png, b23-banter-chain.png. Sweep 9 tab 0 error. Test pair dibersihkan sesudah verify.
- Batch 24: overflow sweep semua tab (audit sistematis rect.right > vw per elemen di #view). Dua temuan: select recurring sched +24px (flex item butuh `min-width:0` — datetime-local punya intrinsic width), tombol Kado sendgrid +10px (grid `1fr` = min-content floor — pakai `minmax(0,1fr)` + `.sbtn min-width:0`). DISIPLIN: flex/grid item tidak pernah shrink di bawah min-content secara default — setiap row input/tombol padat WAJIB min-width:0.
- Batch 25: AUDIT SYSTEMIC (13 Des). (1) `.hsub` dikeluarkan dari rule pixel-font — dulu SEMUA 48 kalimat instruksi app dipaksa Press Start 9px uppercase (kontradiksi desain terdokumentasi "hsub = font body"; patch per-kasus .msect/.hlabel dulu cuma gejala). Sekarang .hsub = Quicksand 11.5px eksplisit; judul tetap pixel. (2) geocard map pindah ke flow .mapstrips (anak terakhir) — dulu absolute top:12 full-width MENIMPA tombol geo tepat saat user butuh mengaktifkan lokasi; `.mapstrips .geocard` static + pointer-events:auto. (3) BACKUP MIRROR REWRITE: kuota write Turso free HABIS ("writes are blocked, do you need to upgrade your plan?") karena desain lama INSERT OR REPLACE seluruh ~6800 baris tiap 5 menit (~58jt write/bulan). Sekarang hash fingerprint per tabel (sha256 JSON rows, state deploy/mirror-state.json) — push HANYA tabel berubah, hari tanpa aktivitas = 0 write. Tabel gagal push tidak ditandai → retry siklus berikut. (4) Snapshot lokal harian data/backups/couple-YYYY-MM-DD.db via VACUUM INTO, rotasi 7 hari, jalan WALAU Turso mati — pertahanan terakhir. PENTING: write Turso masih diblokir sampai reset kuota bulanan/upgrade — data lokal aman, mirror stagnan sementara. Bukti: test/survey14/v25-*.png, sweep 16 kombinasi tab/tema 0 error 0 overflow (false positive tile leaflet wajar).
- Batch 26: DEEP AUDIT LAYAR TERSEMBUNyi (13 Des). (1) KALENDER: sel .calday tidak dikecualikan dari chain #view button — semua sel jadi tombol salmon raksasa + overflow kepotong tepi kanan (rule .today/.has terpisah KALAH specificity rantai :not 20+ kelas, sesuai pitfall terdokumentasi). Fix: :not(.calday) di KEDUA chain + style sel parchment khusus di akhir + grid repeat(7,minmax(0,1fr)). (2) STATISTIK GAME SELALU 0-0: shape mismatch — server kirim flat {me,them,draw} agregat SEMUA game, client baca ss[game].w/.l. Sekarang endpoint per-game {suit:{w,l,d},ttt:{...}} via store.suitStatsByGame (GROUP BY game,winner_id); panel skor suit pakai suit.suit (dulu agregat semua game!). (3) randbtn/sbtn deskripsi var(--dim) di atas tile coklat/gold tak terbaca → cream rgba(255,244,220,.92). SCROLLER per tab untuk test: home=.home, kita/sched/uang=.list, miss=.misspage, chat=#msgs — #view overflow:hidden BUKAN scroller. Bukti: test/survey15/d26-*.png.

- Test harness: token dibaca LIVE dari DB (`SELECT token FROM users WHERE name='Sky' AND pair_id='577ffae0983e3370'`) — token hardcode 'testtoken-sky' BIKIN RELOAD LOOP (api() 401 → wipe localStorage). Script kerja: test/survey8.cjs, missverify.cjs, boardcheck.cjs, logincheck.cjs. Kalau playwright-cli open hang/ERR_ABORTED lalu session "not open": cek chrome.exe dari `ms-playwright` — zombie profile harus dibunuh dulu (taskkill PID keluarga chrome headless itu), lalu open fresh. Setelah bersih, c19 langsung berhasil.
