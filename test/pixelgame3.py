# iterasi 2: angel halo melayang jelas, snake cobra melingkar
from PIL import Image

PAL = {
 'Y': (252, 208, 86, 255), 'y': (232, 176, 60, 255),
 'G': (255, 230, 140, 255),
 'W': (252, 252, 248, 255),
 'N': (108, 188, 92, 255), 'n': (78, 152, 66, 255),
 'E': (40, 32, 30, 255), 'T': (238, 120, 128, 255),
 '.': (0, 0, 0, 0),
}

SPRITES = {
# angel v2: halo ring tipis melayang dengan jarak, muka bulat, mata dua pixel, senyum
'game-angel': [
'....GGGGGG......',
'....G....G......',
'....GGGGGG......',
'................',
'...YYYYYYYY.....',
'..YYYYYYYYYY....',
'..YEYYYYYYEY....',
'..YYYYYYYYYY....',
'..YYYWYYYyyy....',
'..YYYYYYYyyy....',
'...YYYYYYyy.....',
'....YYYYyy......',
'................',
],
# snake v2: cobra — kepala jelas di kanan atas, badan melingkar di bawah, ekor keluar
'game-snake': [
'........NNNNN...',
'.......NNNNNNN..',
'.......NENNNN...',
'.......NNNNNTT..',
'........NNNNN...',
'........NNN.....',
'.......NNN......',
'...NNNNNN.......',
'..NNNNNNNNN.....',
'..NNN...NNN.....',
'..NNN...NNN.....',
'...NNNNNNN......',
'................',
],
}

for name, grid in SPRITES.items():
    h = len(grid); w = len(grid[0])
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            img.putpixel((x, y), PAL.get(ch, (0, 0, 0, 0)))
    img.save(f'public/pixel/{name}.png')
# preview strip
imgs = [Image.open(f'public/pixel/{n}.png').resize((128,128), Image.NEAREST) for n in ['game-angel','game-snake']]
strip = Image.new('RGBA', (128*2+24, 128+16), (60,50,45,255))
x = 8
for im in imgs:
    strip.paste(im, (x, 8), im)
    x += 136
strip.save('test/survey14/preview-icons2.png')
print('iter2 ok')
