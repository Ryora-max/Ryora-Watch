# Batch 31: tangan suit pixel 16x16 — rock/paper/scissors, kulit kuning hangat seperti angel
from PIL import Image

PAL = {
 'Y': (252, 208, 86, 255),   # kulit utama
 'y': (232, 176, 60, 255),   # kulit bayangan
 'd': (206, 148, 46, 255),   # garis/garis jari gelap
 '.': (0, 0, 0, 0),
}

S = {}
# ROCK: kepalan — buku-buku jari di atas, ibu jari di kanan, bentuk kotak bulat
S['suit-rock'] = [
'................',
'....YYYYYYY.....',
'...YYYYYYYYY....',
'..YYdYYdYYdYY...',
'..YYYYYYYYYYY...',
'..YYYYYYYYYYY...',
'..YYYYYYYYYy....',
'..YYYYYYYYYy....',
'..YYYYYYYYYyy...',
'...YYYYYYYy.....',
'....yyyyyy......',
'................',
]
# PAPER: telapak terbuka — 4 jari lurus ke atas + ibu jari nyamping
S['suit-paper'] = [
'...Y.Y.Y.Y......',
'...Y.Y.Y.Y......',
'...Y.Y.Y.Y......',
'...Y.Y.Y.Y......',
'...YYYYYYY......',
'..YYYYYYYYY.....',
'..YYYYYYYYY.....',
'.YYYYYYYYYY.....',
'.YYYYYYYYYy.....',
'.yYYYYYYYy......',
'..yyyyyyyy......',
'................',
]
# SCISSORS: dua jari V terbuka + jari lain menggenggam di bawah
S['suit-scissors'] = [
'....Y.....Y.....',
'....Y.....Y.....',
'....YY...YY.....',
'....YY...YY.....',
'.....YY.YY......',
'.....YYYY.......',
'....YYYYYY......',
'..YYYYYYYY......',
'..YYYYYYYY......',
'..yYYYYYYy......',
'...yyyyyy.......',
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

imgs = [Image.open(f'public/pixel/suit-{n}.png') for n in ['rock','paper','scissors']]
scaled = [im.resize((128, int(im.height*128/16)), Image.NEAREST) for im in imgs]
strip = Image.new('RGBA', (128*3+32, 140), (60, 50, 45, 255))
x = 8
for im in scaled:
    strip.paste(im, (x, 8), im)
    x += 136
strip.save('test/survey14/preview-suit.png')
print('suit iter1 ok')
