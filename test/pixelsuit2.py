# iterasi 2: paper jari tebal 2px merapat, scissors alas lebih jelas
from PIL import Image
PAL = {'Y':(252,208,86,255),'y':(232,176,60,255),'d':(206,148,46,255),'.':(0,0,0,0)}

S = {}
# PAPER v2: 4 jari rapat (masing 2px di area 8px), ibu jari kiri, telapak lebar
S['suit-paper'] = [
'....YYYYYYY.....',
'....YYYYYYY.....',
'....YYYYYYY.....',
'....YdYdYdY.....',
'....YYYYYYY.....',
'..YYYYYYYYY.....',
'.YYYYYYYYYY.....',
'.YYYYYYYYYY.....',
'.YYYYYYYYYy.....',
'.yYYYYYYYyy.....',
'..yyyyyyyy......',
'................',
]
# SCISSORS v2: V lebih lebar, alas genggaman lebih solid
S['suit-scissors'] = [
'...Y.......Y....',
'...YY.....YY....',
'...YY.....YY....',
'....Y.....Y.....',
'....YY...YY.....',
'.....Y...Y......',
'.....YY.YY......',
'....YYYYYY......',
'..YYYYYYYYYY....',
'..YYYYYYYYYY....',
'..yYYYYYYYy.....',
'...yyyyyyyy.....',
'................',
]
for name, grid in S.items():
    h = len(grid); w = len(grid[0])
    assert all(len(r)==w for r in grid), f'{name} tidak rata'
    img = Image.new('RGBA',(w,h),(0,0,0,0))
    for y,row in enumerate(grid):
        for x,ch in enumerate(row):
            img.putpixel((x,y),PAL.get(ch,(0,0,0,0)))
    img.save(f'public/pixel/{name}.png')

imgs=[Image.open(f'public/pixel/suit-{n}.png').resize((128,128),Image.NEAREST) for n in ['paper','scissors']]
strip=Image.new('RGBA',(128*2+24,140),(60,50,45,255))
x=8
for im in imgs:
    strip.paste(im,(x,6),im); x+=136
strip.save('test/survey14/preview-suit2.png')
print('iter2 ok')
