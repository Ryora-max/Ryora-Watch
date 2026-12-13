# Batch 30: sprite peliharaan bareng — anak lynx 4 tahap tumbuh, 16x16 charset grid
# Palet disamakan dengan maskot: periwinkle/lavender + perut cream + jambul telinga gelap
import os
from PIL import Image

PAL = {
 'B': (170, 172, 235, 255),  # badan periwinkle
 'b': (138, 140, 205, 255),  # badan bayangan
 'C': (253, 243, 224, 255),  # cream perut/monyong
 'E': (42, 34, 44, 255),     # mata gelap
 'T': (74, 59, 92, 255),     # jambul/ujung telinga gelap
 'N': (240, 150, 165, 255),  # hidung pink
 'P': (240, 180, 200, 255),  # dalam telinga pink
 'W': (252, 252, 248, 255),  # kilau mata
 '.': (0, 0, 0, 0),
}

S = {}
# ---- stage 0: BAYI — bola bulu mungil, kepala besar, mata besar, telinga mungil ----
S['pet-0'] = [
'................',
'................',
'....T......T....',
'....TB....BT....',
'...BBBBBBBBB....',
'..BBBBBBBBBBB...',
'..BEBBBBBEBB....',
'..BBBBBBBBBB....',
'..BBBCNCBBBB....',
'..BBBCCCBBBB....',
'...bbbbbbb......',
'................',
]
# ---- stage 1: ANAK — duduk, telinga + jambul muncul, ekor melingkar ----
S['pet-1'] = [
'..T........T....',
'..TT......TT....',
'..TBB....BBT....',
'..TBBBBBBBBT....',
'..BBBBBBBBBB....',
'..BEBBBBEBB.....',
'..BBBBBBBBB.....',
'..BBCNNCB B.....'.replace(' ','.'),
'..BBCCCCCB......',
'..BCCCCCCB......',
'..BBCCCBbb......',
'...BBBBbb..BB...',
'....BB......BBB.',
'................',
]
# ---- stage 2: REMAJA — lebih tinggi, berdiri, jambul panjang ----
S['pet-2'] = [
'..T........T....',
'..TT......TT....',
'..TBT....TBT....',
'..TBBB..BBBT....',
'..TBBBBBBBBT....',
'..BBBBBBBBBB....',
'..BEBBBBEBBB....',
'..BBBBBBBBBB....',
'..BBCNNCBBBB....',
'..BBCCCCBBB.....',
'..BCCCCCCB......',
'..BCCCCCCB......',
'..BBCCCbbB......',
'..BB.BB.bb......',
'................',
]
# ---- stage 3: DEWASA — duduk anggun, dada fluffy, jambul panjang, ekor di sisi ----
S['pet-3'] = [
'.T..........T...',
'.TT........TT...',
'.TBT......TBT...',
'.TBBT....TBBT...',
'.TBBBBBBBBBBT...',
'.BBBBBBBBBBBB...',
'.BEBBBBBBEBB....',
'.BBBBBBBBBBBB...',
'.BBCNNNCBBBB....',
'.BBCCCCCBBBB....',
'.BCCCCCCCBB.....',
'.BCCCCCCCBB..BB.',
'.BCCCCCCCBB.BB..',
'.BBCCCbbbbbBB...',
'.BB.BB...bb.....',
'................',
]

out = 'public/pixel'
os.makedirs(out, exist_ok=True)
for name, grid in S.items():
    h = len(grid); w = len(grid[0])
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            img.putpixel((x, y), PAL.get(ch, (0, 0, 0, 0)))
    img.save(f'{out}/{name}.png')
    print(f'{name}.png {w}x{h}')

# preview strip 4 tahap, upscale 8x
imgs = [Image.open(f'public/pixel/pet-{i}.png') for i in range(4)]
mh = max(im.height for im in imgs)
scaled = [im.resize((128, int(im.height*128/16)), Image.NEAREST) for im in imgs]
strip = Image.new('RGBA', (128*4+40, 150), (60, 50, 45, 255))
x = 8
for im in scaled:
    strip.paste(im, (x, 10), im)
    x += 136
strip.save('test/survey14/preview-pets.png')
print('strip ok')
