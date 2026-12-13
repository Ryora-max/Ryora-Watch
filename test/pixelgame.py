# Sprite pixel untuk game marks — xoxo X/O, digambar tangan 16x16 seperti pixelprops.py
import os
from PIL import Image

PAL = {
 'X': (224, 72, 99, 255),    # rose utama
 'x': (180, 48, 74, 255),    # rose bayangan
 'O': (92, 164, 230, 255),   # biru langit
 'o': (60, 120, 190, 255),   # biru bayangan
 '.': (0, 0, 0, 0),
}

SPRITES = {
'xoxo-x': [
'................',
'..XX........XX..',
'..XXX......XXX..',
'...XXX....XXX...',
'....XXX..XXX....',
'.....XXXXXX.....',
'......XXXX......',
'......XXXX......',
'.....XXXXXX.....',
'....XXX..XXX....',
'...XXX....XXX...',
'..XXX......XXX..',
'..XX........XX..',
'...x........x...',
'................',
'................',
],
'xoxo-o': [
'................',
'....OOOOOO......',
'...OOOOOOOO.....',
'..OOO....OOO....',
'..OO......OO....',
'.OO........OO...',
'.OO........OO...',
'.OO........OO...',
'.OO........OO...',
'.OO........oo...',
'..OO......oo....',
'..OOO....ooo....',
'...OOOOOOOO.....',
'....OOOOOO......',
'......o.........',
'................',
],
}

out = 'public/pixel'
os.makedirs(out, exist_ok=True)
for name, grid in SPRITES.items():
    h = len(grid); w = len(grid[0])
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            img.putpixel((x, y), PAL.get(ch, (0, 0, 0, 0)))
    img.save(f'{out}/{name}.png')
    print(f'{name}.png {w}x{h}')
