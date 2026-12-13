# Tambah outline gelap 1px di sekitar shape — pixel art standar, kontras di atas parchment
# Teknik: tiap pixel transparan yang bertetangga pixel terisi -> jadi outline gelap
from PIL import Image

OUTLINE = (62, 44, 36, 255)  # coklat gelap dunia voxel

def outline(path):
    img = Image.open(path).convert('RGBA')
    w, h = img.size
    px = img.load()
    src = [[px[x, y] for x in range(w)] for y in range(h)]
    for y in range(h):
        for x in range(w):
            if src[y][x][3] == 0:  # transparan
                # cek 8 tetangga
                hit = False
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h and src[ny][nx][3] > 0:
                            hit = True
                if hit:
                    px[x, y] = OUTLINE
    img.save(path)

for n in ['suit-rock', 'suit-paper', 'suit-scissors']:
    outline(f'public/pixel/{n}.png')

imgs = [Image.open(f'public/pixel/suit-{n}.png').resize((128, 128), Image.NEAREST) for n in ['rock', 'paper', 'scissors']]
strip = Image.new('RGBA', (128*3+32, 140), (240, 230, 210, 255))  # bg parchment biar mirip tile
x = 8
for im in imgs:
    strip.paste(im, (x, 6), im)
    x += 136
strip.save('test/survey14/preview-suit3.png')
print('outline ok')
