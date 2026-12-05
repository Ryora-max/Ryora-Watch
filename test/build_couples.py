# Compose couple-wave / couple-love from clean sheet pieces,
# clean stray fragments in couple-phone / couple-cal,
# regenerate mascot-cewe / mascot-cowo.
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
    objs = ndimage.find_objects(flab)
    comps = []
    for i, sl in enumerate(objs, start=1):
        if sl is None: continue
        area = int((flab[sl] == i).sum())
        if area < 40: continue
        ys, xs = sl
        comps.append(dict(id=i, area=area, bbox=(xs.start, ys.start, xs.stop, ys.stop)))
    comps.sort(key=lambda c: -c["area"])
    return rgb8, flab, comps

def render_ids(rgb, flab, ids, pad=4):
    xs0 = []; ys0 = []; xs1 = []; ys1 = []
    objs = {}
    for i in ids:
        m = flab == i
        ys, xs = np.where(m)
        xs0.append(xs.min()); ys0.append(ys.min()); xs1.append(xs.max()+1); ys1.append(ys.max()+1)
    x0 = max(0, min(xs0)-pad); y0 = max(0, min(ys0)-pad)
    x1 = min(flab.shape[1], max(xs1)+pad); y1 = min(flab.shape[0], max(ys1)+pad)
    region = flab[y0:y1, x0:x1]
    mask = np.isin(region, list(ids))
    alpha = ndimage.gaussian_filter(mask.astype(np.float32)*255, sigma=0.7).clip(0,255).astype(np.uint8)
    out = np.dstack([rgb[y0:y1, x0:x1], alpha])
    return Image.fromarray(out, "RGBA"), (x0, y0)

def bake_stroke(img):
    a = np.array(img)
    alpha = a[:,:,3] > 40
    side = max(a.shape[0], a.shape[1])
    r = max(4, round(side/55))
    dil = ndimage.distance_transform_edt(~alpha) <= r
    white = np.zeros_like(out := a.copy())
    white[:,:,0] = 255; white[:,:,1] = 255; white[:,:,2] = 255
    white[:,:,3] = (dil*255).astype(np.uint8)
    wa = white[:,:,3:4].astype(np.float32)/255
    oa = a[:,:,3:4].astype(np.float32)/255
    rgb_w = white[:,:,:3].astype(np.float32)
    rgb_o = a[:,:,:3].astype(np.float32)
    final_rgb = rgb_o*oa + rgb_w*wa*(1-oa)
    final_a = ndimage.gaussian_filter(np.clip(oa + wa*(1-oa), 0, 1)*255, sigma=0.6).clip(0,255)
    res = np.dstack([final_rgb.clip(0,255).astype(np.uint8), final_a.astype(np.uint8)])
    return Image.fromarray(res, "RGBA")

def tight_crop(img, pad=6):
    a = np.array(img)
    ys, xs = np.where(a[:,:,3] > 8)
    x0, x1 = max(0,xs.min()-pad), min(a.shape[1], xs.max()+pad)
    y0, y1 = max(0,ys.min()-pad), min(a.shape[0], ys.max()+pad)
    return img.crop((x0, y0, x1, y1))

def square_canvas(img, margin=0.03):
    w, h = img.size
    side = int(max(w,h)*(1+margin*2))
    c = Image.new("RGBA", (side, side), (0,0,0,0))
    c.paste(img, ((side-w)//2, (side-h)//2), img)
    return c

def scale_h(img, target_h):
    w, h = img.size
    s = target_h/h
    return img.resize((round(w*s), target_h), Image.LANCZOS)

def scale_to(img, longest):
    w, h = img.size
    m = max(w,h)
    if m <= longest: return img
    s = longest/m
    return img.resize((round(w*s), round(h*s)), Image.LANCZOS)

# load sheets, find comps
sheets = {}
for src, tag in [("lynx-cewe-src.png","cewe"), ("lynx-cowo-src.png","cowo")]:
    rgb, flab, comps = load_sheet(src)
    sheets[tag] = dict(rgb=rgb, flab=flab, comps=comps)

# known ids from analysis:
# cewe robots: 6 (wave area), 41 (phone), 36 (cal). bodies: use clustering again here.
# rebuild groups with edt like before
def group_comps(flab, comps):
    bodies = comps[:4]
    dist_maps = {b["id"]: ndimage.distance_transform_edt(~(flab == b["id"])) for b in bodies}
    groups = {b["id"]: [b] for b in bodies}
    for c in comps[4:]:
        cmask = flab == c["id"]
        d = sorted((dist_maps[b["id"]][cmask].min(), k) for k, b in enumerate(bodies))
        if d[0][0] < 200:
            groups[bodies[d[0][1]]["id"]].append(c)
    return bodies, groups

ROBOTS = {"cewe": {6, 41, 36}, "cowo": {5, 24, 36}}
info = {}
for tag in ["cewe", "cowo"]:
    rgb, flab, comps = sheets[tag]["rgb"], sheets[tag]["flab"], sheets[tag]["comps"]
    bodies, groups = group_comps(flab, comps)
    def key_pos(b):
        cx = (b["bbox"][0]+b["bbox"][2])/2; cy = (b["bbox"][1]+b["bbox"][3])/2
        return (cy > 240, cx)
    bs = sorted(bodies, key=key_pos)
    info[tag] = dict(zip(["wave","love","phone","cal"], [groups[b["id"]] for b in bs]))

def render_group(tag, pose, drop_robots=True, drop_ids=()):
    grp = info[tag][pose]
    ids = [c["id"] for c in grp]
    if drop_robots:
        ids = [i for i in ids if i not in ROBOTS[tag]]
    ids = [i for i in ids if i not in drop_ids]
    rgb, flab = sheets[tag]["rgb"], sheets[tag]["flab"]
    return render_ids(rgb, flab, ids)

# ---------- couple-wave ----------
# cewe wave left (as-is), cowo wave right mirrored; one robot top center
cw, _ = render_group("cewe", "wave")
co, _ = render_group("cowo", "wave")
co = co.transpose(Image.FLIP_LEFT_RIGHT)
# robot piece from cewe sheet
robot, _ = render_ids(sheets["cewe"]["rgb"], sheets["cewe"]["flab"], [6])
H = 300
cw = scale_h(cw, H); co = scale_h(co, H)
rb = scale_h(robot, 110)
gap = -30  # overlap
W = cw.width + co.width + gap + 60
Hh = H + 120
canvas = Image.new("RGBA", (W, Hh), (0,0,0,0))
canvas.paste(cw, (10, Hh - cw.height - 20), cw)
canvas.paste(co, (W - co.width - 10, Hh - co.height - 20), co)
canvas.paste(rb, ((W - rb.width)//2, 6), rb)
st = bake_stroke(canvas)
st = tight_crop(st, pad=5)
st = square_canvas(st)
st = scale_to(st, 460)
st.save(os.path.join(outdir, "couple-wave.png"))
print("couple-wave", st.size)

# ---------- couple-love ----------
cw, _ = render_group("cewe", "love")
co, _ = render_group("cowo", "love")
cw = cw.transpose(Image.FLIP_LEFT_RIGHT)
H = 300
cw = scale_h(cw, H); co = scale_h(co, H)
overlap = 70
W = cw.width + co.width - overlap + 40
Hh = H + 60
canvas = Image.new("RGBA", (W, Hh), (0,0,0,0))
canvas.paste(cw, (8, Hh - cw.height - 16), cw)
canvas.paste(co, (W - co.width - 8, Hh - co.height - 16), co)
st = bake_stroke(canvas)
st = tight_crop(st, pad=5)
st = square_canvas(st)
st = scale_to(st, 460)
st.save(os.path.join(outdir, "couple-love.png"))
print("couple-love", st.size)

# ---------- mascot-cewe / cowo: body + robot only ----------
for tag in ["cewe", "cowo"]:
    grp = info[tag]["wave"]
    body = grp[0]
    robot_ids = [c["id"] for c in grp if c["id"] in ROBOTS[tag]]
    rgb, flab = sheets[tag]["rgb"], sheets[tag]["flab"]
    piece, _ = render_ids(rgb, flab, [body["id"]] + robot_ids)
    piece = bake_stroke(piece)
    piece = tight_crop(piece, pad=5)
    piece = square_canvas(piece)
    piece = scale_to(piece, 440)
    piece.save(os.path.join(outdir, f"mascot-{tag}.png"))
    print(f"mascot-{tag}", piece.size)

# ---------- clean couple-phone / couple-cal ----------
for f in ["couple-phone.png", "couple-cal.png"]:
    im = Image.open(os.path.join(pub, f)).convert("RGBA")
    a = np.array(im)
    alpha = a[:,:,3] > 40
    lab, n = ndimage.label(alpha, structure=np.ones((3,3), int))
    objs = ndimage.find_objects(lab)
    kill = np.zeros_like(alpha)
    for i, sl in enumerate(objs, start=1):
        if sl is None: continue
        area = int((lab[sl] == i).sum())
        ys, xs = sl
        hgt = ys.stop - ys.start; wid = xs.stop - xs.start
        # stray fragments: thin wide slices in upper area, detached from main scene
        if hgt < 32 and wid > 55 and ys.stop < 95 and area > 400:
            kill |= (lab == i)
            print(f"{f}: kill frag area={area} bbox=({xs.start},{ys.start},{xs.stop},{ys.stop})")
    # erase with slight dilation to catch halo
    killd = ndimage.binary_dilation(kill, iterations=2)
    a2 = a.copy()
    a2[killd, 3] = 0
    out = Image.fromarray(a2, "RGBA")
    out = tight_crop(out, pad=4)
    out = square_canvas(out)
    out.save(os.path.join(outdir, f))
    print(f, out.size)
print("DONE")
