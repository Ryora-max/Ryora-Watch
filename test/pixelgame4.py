# iterasi 3 snake: kepala atas-kanan, badan S turun ke horizontal — siluet ular klasik
from PIL import Image
PAL = {'N':(108,188,92,255),'n':(78,152,66,255),'E':(40,32,30,255),'T':(238,120,128,255),'.':(0,0,0,0)}
grid = [
'......NNNN......',
'.....NNNNNN.....',
'.....NENNNNTT...',
'.....NNNNNN.....',
'......NNNN......',
'.......NNN......',
'........NNN.....',
'.........NNN....',
'..NN.....NNN....',
'..NNN...NNN.....',
'...NNNNNNN......',
'....nnnnn.......',
'................',
]
img = Image.new('RGBA',(len(grid[0]),len(grid)),(0,0,0,0))
for y,row in enumerate(grid):
    for x,ch in enumerate(row):
        img.putpixel((x,y),PAL.get(ch,(0,0,0,0)))
img.save('public/pixel/game-snake.png')
img.resize((128,128),Image.NEAREST).save('test/survey14/preview-snake3.png')
print('iter3 ok')
