# Batch 29 lanjutan: ikon game truth/dare + ular — gaya pixel-cozy tebal seperti prop lain
import os
from PIL import Image

PAL = {
 'Y': (252, 208, 86, 255),   # kuning muka angel
 'y': (232, 176, 60, 255),   # kuning bayangan
 'G': (255, 230, 140, 255),  # halo emas terang
 'W': (252, 252, 248, 255),  # sayap putih
 'w': (228, 236, 240, 255),
 'R': (224, 72, 99, 255),    # merah devil (rose dunia)
 'r': (178, 48, 72, 255),
 'H': (90, 60, 50, 255),     # tanduk coklat gelap
 'N': (108, 188, 92, 255),   # ular hijau
 'n': (78, 152, 66, 255),
 'E': (40, 32, 30, 255),     # mata gelap
 'T': (238, 120, 128, 255),  # lidah
 '.': (0, 0, 0, 0),
}

SPRITES = {
# angel: muka bulat kuning + halo emas melayang + mata pixel + senyum
'game-angel': [
'.....GGGGG......',
'....G.....G.....',
'.....GGGGG......',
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
# devil: muka rose + dua tanduk + mata miring jail
'game-devil': [
'..HH........HH..',
'..HHH......HHH..',
'..RHRR....RRHR..',
'..RRRRRRRRRRR...',
'..RRRRRRRRRRR...',
'..RERRRRRRER....',
'..RRRRRRRRRR....',
'..RRRRRRRrrr....',
'..RRRRRRRrrr....',
'...RRRRRrrr.....',
'....RRRrrr......',
'................',
],
# snake: lilitan S hijau + kepala + mata + lidah
'game-snake': [
'.....NNNN.......',
'....NNNNNN......',
'....NENNNN......',
'....NNNNN.......',
'.....NNN........',
'....NNN.........',
'...NNNNNN.......',
'...NNNNNNN......',
'....nnnNNN......',
'......nnn.......',
'....NNNNNnn.....',
'...NNNNNN.......',
'....NNNN........',
'................',
],
}

out = 'public/pixel'
for name, grid in SPRITES.items():
    h = len(grid); w = len(grid[0])
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            img.putpixel((x, y), PAL.get(ch, (0, 0, 0, 0)))
    img.save(f'{out}/{name}.png')
    print(f'{name}.png {w}x{h}')
