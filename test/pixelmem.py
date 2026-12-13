# Batch 32: kartu memory pixel — 8 wajah kartu 16x16 + outline otomatis
from PIL import Image

PAL = {
 'R': (224, 72, 99, 255), 'r': (178, 48, 72, 255),     # rose/merah strawberry
 'G': (108, 188, 92, 255), 'g': (78, 152, 66, 255),    # hijau daun
 'Y': (252, 208, 86, 255), 'y': (232, 176, 60, 255),   # kuning
 'O': (245, 164, 74, 255), 'o': (220, 128, 50, 255),   # oranye kucing
 'P': (240, 150, 200, 255), 'p': (215, 110, 170, 255), # pink pita/frosting
 'W': (252, 252, 248, 255),                             # putih
 'C': (253, 243, 224, 255),                             # cream
 'B': (140, 198, 240, 255),                             # biru pelangi
 'D': (150, 104, 63, 255), 'd': (118, 78, 45, 255),    # coklat donat
 'E': (42, 34, 44, 255),                                # mata
 'V': (168, 130, 230, 255), 'v': (132, 92, 200, 255),   # ungu hati/pelangi
 'S': (252, 244, 180, 255),                             # biji strawberry
 '.': (0, 0, 0, 0),
}

S = {}
# strawberry: buah merah bentuk hati terbalik + daun hijau + biji
S['mem-strawberry'] = [
'................',
'......g.........',
'.....gGg........',
'....gGGGg.......',
'...RRRRRRRRR....',
'..RRSRRRSRRR....',
'..RRRRRRRSR.....',
'..RSRRSRRRR.....',
'..RRRRRRSRR.....',
'...RSRRRRR......',
'....RRRSR.......',
'.....rrr........',
'................',
]
# kucing jahe: muka bulat oranye + telinga segitiga + mata + hidung pink
S['mem-cat'] = [
'................',
'..O........O....',
'..OO......OO....',
'..OOOOOOOOOO....',
'..OOOOOOOOOO....',
'..OEOOOOEOO.....',
'..OOOOOOOOOO....',
'..OOOONOOOO.....'.replace('N','p'),
'..OOOOOOOOO.....',
'...ooooooo......',
'................',
]
# pita: dua sayap segitiga + simpul tengah
S['mem-ribbon'] = [
'................',
'..PP.......PP...',
'..PPPP...PPPP...',
'..PPPPPPPPPPP...',
'...PPPPPPPPP....',
'....PPPpPPP.....',
'.....PPpPP......',
'....PPPPPPP.....',
'...PPPPPPPPP....',
'..PPPPP.PPPPP...',
'..PPP.....PPP...',
'................',
]
# pelangi: 3 busur warna + awan kecil di kaki
S['mem-rainbow'] = [
'................',
'.....RRRR.......',
'...RRRRRRRR.....',
'..RRYYYYYYRR....',
'..RYYGGGGYYR....',
'..RYGBBBBGYR....',
'..RYGBBBBGYR....',
'..RYGBBBBGYR....',
'WW.RYGBBGYR.WW..',
'WWWW.RRRR.WWWW..',
'.WWWW....WWWW...',
'................',
]
# donat: coklat ring + frosting pink + meses
S['mem-donut'] = [
'................',
'....DDDDDD......',
'..DDPPPPPPDD....',
'.DPPpPPPpPPPD...',
'.DPpPPPPPPpPD...',
'.DPPPPPPPPPPD...',
'.DPPP....PPPD...',
'.DPPP....PPPD...',
'.DPPPPPPPPPD....',
'..DDPPPPPDD.....',
'....dddddd......',
'................',
]
# hati ungu (💜) — beda dari prop-heart rose
S['mem-heart'] = [
'................',
'..VV...VV.......',
'.VVVV.VVVV......',
'.VvVVVVVVV......',
'.VVVVVVVVV......',
'.VVVVVVVVV......',
'..VVVVVVV.......',
'...VVVVV........',
'....VVV.........',
'.....V..........',
'................',
]

for name, grid in S.items():
    h = len(grid); w = len(grid[0])
    assert all(len(r) == w for r in grid), f'{name}: {[len(r) for r in grid]}'
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            img.putpixel((x, y), PAL.get(ch, (0, 0, 0, 0)))
    img.save(f'public/pixel/{name}.png')

# outline otomatis — pelajaran batch 31
OUTLINE = (62, 44, 36, 255)
def outline(path):
    img = Image.open(path).convert('RGBA')
    w, h = img.size
    px = img.load()
    src = [[px[x, y] for x in range(w)] for y in range(h)]
    for y in range(h):
        for x in range(w):
            if src[y][x][3] == 0:
                hit = False
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        nx, ny = x+dx, y+dy
                        if 0 <= nx < w and 0 <= ny < h and src[ny][nx][3] > 0:
                            hit = True
                if hit: px[x, y] = OUTLINE
    img.save(path)

import glob
for f in glob.glob('public/pixel/mem-*.png'):
    outline(f)

# preview strip: 5 baru + heart + reuse (moon star)
names = ['mem-heart','mem-strawberry','mem-cat','mem-ribbon','mem-rainbow','mem-donut']
imgs = [Image.open(f'public/pixel/{n}.png').resize((96,96), Image.NEAREST) for n in names]
strip = Image.new('RGBA', (96*len(names)+8*(len(names)+1), 112), (240, 230, 210, 255))
x = 8
for im in imgs:
    strip.paste(im, (x, 8), im)
    x += 104
strip.save('test/survey14/preview-mem.png')
print('mem sprites ok:', len(names), '+ reuse moon/star')
