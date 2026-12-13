# iterasi 2: simetri ketat (pasangan mirror x2<->x13 dst), mata 1px simetris, monyong center
from PIL import Image

PAL = {
 'B': (170, 172, 235, 255), 'b': (138, 140, 205, 255),
 'C': (253, 243, 224, 255), 'E': (42, 34, 44, 255),
 'T': (74, 59, 92, 255), 'N': (240, 150, 165, 255),
 'P': (240, 180, 200, 255), '.': (0, 0, 0, 0),
}

S = {}
# stage 0: bayi — bola bulu, telinga mungil, mata besar lucu (2x2 dengan kilau?)
S['pet-0'] = [
'................',
'....T......T....',
'....TB....BT....',
'....TBB..BBT....',
'...BBBBBBBBBB...',
'...BEBBBBEBB....',
'...BBBBBBBBB....',
'...BBBCNCB B....'.replace(' ','.'),
'....BBCCCB......',
'....bbbbbb......',
'................',
]
# stage 1: anak duduk — kepala x3..x12, mata x5/x10, monyong cream x6..x9, ekor kanan
S['pet-1'] = [
'..T........T....',
'..TT......TT....',
'..TBB....BBT....',
'..TBBBBBBBBT....',
'..BBBBBBBBBB....',
'..BEBBBBEBBB....',
'..BBBBBBBBBB....',
'..BBBCNNCBBB....',
'...BBCCCCBB.....',
'...BCCCCCCB.BB..',
'...BBCCCbb..BB..',
'....BBBBB....B..',
'................',
]
# stage 2: remaja berdiri — badan memanjang, kaki terlihat
S['pet-2'] = [
'..T........T....',
'..TT......TT....',
'..TBT....TBT....',
'..TBBBBBBBBT....',
'..BBBBBBBBBB....',
'..BEBBBBEBBB....',
'..BBBBBBBBBB....',
'..BBBCNNCBBB....',
'...BBCCCCBB.....',
'...BCCCCCCB.....',
'...BCCCCCCB.....',
'...BBCCCbb......',
'...BB.BB.B......',
'................',
]
# stage 3: dewasa — dada lebar fluffy, ekor melingkar di kanan
S['pet-3'] = [
'.T..........T...',
'.TT........TT...',
'.TBT......TBT...',
'.TBBBBBBBBBBT...',
'.BBBBBBBBBBBB...',
'.BEBBBBBBEBBB...',
'.BBBBBBBBBBBB...',
'.BBBCNNNCBBB....',
'.BBBCCCCCCBB....',
'.BBCCCCCCCCB....',
'.BBCCCCCCCCB.BB.',
'.BBCCCCCbbB.BB..',
'.BBBCCCbbbBB....',
'.BB.BB...b......',
'................',
]

for name, grid in S.items():
    h = len(grid); w = len(grid[0])
    assert all(len(r) == w for r in grid), f'{name} rows tidak rata: {[len(r) for r in grid]}'
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            img.putpixel((x, y), PAL.get(ch, (0, 0, 0, 0)))
    img.save(f'public/pixel/{name}.png')

imgs = [Image.open(f'public/pixel/pet-{i}.png') for i in range(4)]
scaled = [im.resize((128, int(im.height*128/16)), Image.NEAREST) for im in imgs]
strip = Image.new('RGBA', (128*4+40, 150), (60, 50, 45, 255))
x = 8
for im in scaled:
    strip.paste(im, (x, 10), im)
    x += 136
strip.save('test/survey14/preview-pets2.png')
print('iter2 ok')
