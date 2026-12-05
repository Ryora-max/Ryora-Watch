# extract extra art pieces: robot solo, heart/star decoration clusters
import os
import numpy as np
from PIL import Image
from scipy import ndimage

pub = r"C:\Invest\public"
outdir = r"C:\Invest\test\final"

def load_sheet(src):
    im = Image.open(os.path.join(pub, src)).convert("RGB")
    rgb8 = np.array(im)
    rgb = rgb8.astype(np.int16)
    nw = np.all(rgb > 235, axis=2)
    lab, n = ndimage.label(nw, structure=np.ones((3,3), int))
    bl = set(np.unique(np.concatenate([lab[0,:], lab[-1,:], lab[:,0], lab[:,-1]]))); bl.discard(0)
    fg = ~np.isin(lab, list(bl))
    flab, fn = ndimage.label(fg, structure=np.ones((3,3), int))
    return rgb8, flab

def render_ids(rgb, flab, ids, pad=4):
    xs0=[]; ys0=[]; xs1=[]; ys1=[]
    for i in ids:
        ys, xs = np.where(flab == i)
        xs0.append(xs.min()); ys0.append(ys.min()); xs1.append(xs.max()+1); ys1.append(ys.max()+1)
    x0=max(0,min(xs0)-pad); y0=max(0,min(ys0)-pad)
    x1=min(flab.shape[1],max(xs1)+pad); y1=min(flab.shape[0],max(ys1)+pad)
    region = flab[y0:y1, x0:x1]
    mask = np.isin(region, list(ids))
    alpha = ndimage.gaussian_filter(mask.astype(np.float32)*255, sigma=0.7).clip(0,255).astype(np.uint8)
    return Image.fromarray(np.dstack([rgb[y0:y1, x0:x1], alpha]), "RGBA")

def bake_stroke(img):
    a = np.array(img)
    alpha = a[:,:,3] > 40
    r = max(3, round(max(a.shape[0], a.shape[1])/55))
    dil = ndimage.distance_transform_edt(~alpha) <= r
    white = np.zeros_like(a)
    white[:,:,0]=255; white[:,:,1]=255; white[:,:,2]=255
    white[:,:,3]=(dil*255).astype(np.uint8)
    wa=white[:,:,3:4].astype(np.float32)/255; oa=a[:,:,3:4].astype(np.float32)/255
    frgb = a[:,:,:3].astype(np.float32)*oa + white[:,:,:3].astype(np.float32)*wa*(1-oa)
    fa = ndimage.gaussian_filter(np.clip(oa+wa*(1-oa),0,1)*255, sigma=0.6).clip(0,255)
    return Image.fromarray(np.dstack([frgb.clip(0,255).astype(np.uint8), fa.astype(np.uint8)]), "RGBA")

def tight_crop(img, pad=6):
    a = np.array(img)
    ys, xs = np.where(a[:,:,3] > 8)
    return img.crop((max(0,xs.min()-pad), max(0,ys.min()-pad), min(a.shape[1],xs.max()+pad), min(a.shape[0],ys.max()+pad)))

def square_canvas(img, margin=0.04):
    w,h = img.size
    side = int(max(w,h)*(1+margin*2))
    c = Image.new("RGBA",(side,side),(0,0,0,0))
    c.paste(img, ((side-w)//2,(side-h)//2), img)
    return c

rgb, flab = load_sheet("lynx-cewe-src.png")
# robot id 6 (wave) from cewe sheet — cleanest full robot
robot = render_ids(rgb, flab, [6])
robot = bake_stroke(robot)
robot = tight_crop(robot, pad=4)
robot = square_canvas(robot)
robot.save(os.path.join(outdir, "robot.png"))
print("robot.png", robot.size)

# decoration pieces: find small heart/star comps in cewe sheet, group a nice cluster
# pick a few mid-size comps that are pink hearts (mean R high, B mid) or yellow stars
objs = ndimage.find_objects(flab)
hearts = []
stars = []
for i, sl in enumerate(objs, start=1):
    if sl is None: continue
    m = flab == i
    area = int(m.sum())
    if 150 < area < 1200:
        sel = rgb[m]
        mean = sel.mean(axis=0)
        ys, xs = sl
        r, g, b = mean
        if r > 200 and b > 120 and g < 150:   # pink heart
            hearts.append((area, i, (xs.start, ys.start, xs.stop, ys.stop)))
        elif r > 200 and g > 170 and b < 130:  # yellow star
            stars.append((area, i, (xs.start, ys.start, xs.stop, ys.stop)))
hearts.sort(key=lambda t: -t[0]); stars.sort(key=lambda t: -t[0])
print("hearts:", hearts[:6])
print("stars:", stars[:6])
# single heart pick biggest, single star pick biggest — save as doodles
if hearts:
    h = render_ids(rgb, flab, [hearts[0][1]])
    h = bake_stroke(h); h = tight_crop(h, pad=3); h = square_canvas(h)
    h.save(os.path.join(outdir, "doodle-heart.png"))
    print("doodle-heart", h.size)
if stars:
    s = render_ids(rgb, flab, [stars[0][1]])
    s = bake_stroke(s); s = tight_crop(s, pad=3); s = square_canvas(s)
    s.save(os.path.join(outdir, "doodle-star.png"))
    print("doodle-star", s.size)
# cluster of 2 hearts + 1 star for scatter deco
if len(hearts) >= 2 and stars:
    cl = render_ids(rgb, flab, [hearts[0][1], hearts[1][1]])
    # not spatially grouped — skip cluster, individual doodles suffice
print("DONE")
