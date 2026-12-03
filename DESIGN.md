# LYNX LIFE — Design Direction

## Dunia: scrapbook & surat cinta fisik
Bukan app digital template — tapi buku tempel milik berdua: kertas krim, potongan notes miring, selotip washi, sticker die-cut, jahitan tangan. LDR itu fisik — rindu itu tangible. Material dunia ini yang jadi jiwa app.

## Tokens
- Canvas: kertas krim `#f6eddc` + grain noise SVG
- Kertas kartu: `#fffdf6` dengan shadow coklat hangat
- Tinta: coklat hangat `#43322e` / muted `#97817a`
- Aksen: rose perangko `#e14d6e` / deep `#c23757` / soft `#f9d9e2`
- Selotip: washi pink `rgba(242,168,196,.5)`
- Jahitan: dashed `#c9a591`
- Font: Fredoka (display) + Quicksand (body)

## Signature moves
1. **Die-cut sticker** — border putih tebal + shadow + rotasi kecil (mascot, tombol utama)
2. **Selotip washi** — strip semi-transparan di atas kartu (::before)
3. **Jahitan dashed** — divider header/nav, outline dalam sphere, kupon touch
4. **Rotasi bergantian** — kartu miring ±0.5deg kayak ditempel tangan
5. **Hati SVG crafted** — bukan emoji: gradient felt + stitch putih dashed, berdenyut 2x (hbbeat)
6. **Hard-bottom shadow** — tombol sticker 3px solid bawah, press = turun 2px

## Moments (pembawa kekayaan visual)
- Sphere hati kangen (home) — satu-satunya elemen besar berwarna
- Ilustrasi kucing lynx couple — die-cut sticker hero
- Sisanya kalem: kertas, tinta, garis

## Anti-slop rules
- DILARANG glow biru/ungu digital, blob gradient, glassmorphism
- DILARANG emoji sebagai ikon chrome — emoji cuma di konten (care gesture, stiker)
- Aksen cuma muncul pas bermakna (angka nol = muted)
- Toast tidak boleh block tap (pointer-events:none)
- uppercase tracking labels dilarang — sentence case hangat
