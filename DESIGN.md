# LYNX LIFE — Design System

## Identity
Couple-only private PWA for two people in an LDR. Mood: playful, warm, intimate — like a shared secret scrapbook, NOT a productivity app. Mascot: two lynx (cewe pink 🎀, cowo blue ⚡).

## Color
- Base: warm pink — `--bg:#fff5f7`, cards `#ffffff`, ink `#4a3542`
- Primary gradient: violet→pink `#8b5cf6 → #ec4899` (chat bubbles mine, Masuk button)
- Accent gold-pink gradient for money numbers
- Avoid: cold navy/purple-dark corporate palettes, pure gray text on color

## Typography
- Display: **Fredoka** (rounded, chunky) — headings, big numbers, buttons
- Body: **Quicksand 600** — everything else. Never system-ui fallback.

## Motion
- Spring physics everywhere: `--spring: cubic-bezier(.34,1.56,.64,1)`, `--springbig: cubic-bezier(.34,1.8,.64,1)`
- Squishy buttons: scale(.94) on :active
- Mascots float gentle bob; hearts burst (14 hearts rising) on partner-online & virtual-hug
- Stickers pop in with scale+rotate spring

## Shape & Layout
- Sticker-style cards: thick borders, offset shadows, alternating ±0.7° tilt on game cards
- Pill rows with dashed borders for stats
- Chat bubbles: mine = gradient violet→pink white text; theirs = white card
- Photos in chat = polaroid (white border, slight tilt)
- Letter feature = airmail letter: cream paper, red/blue edge stripes, dashed inner border
- Secret box notes = rotated sticky-notes

## Assets
- `/m-cewe-*.png` `/m-cowo-*.png` (wave|love|phone|cal) — gendered mascot poses
- `/couple-*.png` — couple poses, fallback when gender unset
- `/logo-badge.png` — app icon, two lynx + hearts
- Chat stickers: whitelist `/m-*` + `/couple-*` paths only

## Voice & Copy
- Indonesian, intimate lowercase-ish playful tone, emoji-rich but purposeful
- Pet names: user-configured (default pengu/penyu)
- Empty states always have mascot + playful copy, never bare text

## Anti-patterns (slop to avoid)
- Generic purple-glow AI gradients, glassmorphism blobs
- Uppercase tracked micro-labels, "New ✨" badges
- Bare `…` loading text (use shimmer skeleton)
- Flat sharp-cornered corporate cards
