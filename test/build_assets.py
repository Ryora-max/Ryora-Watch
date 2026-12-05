# Build final mascot assets:
#  - extract 8 single stickers from sheets with baked white die-cut stroke
#  - compose couple-wave / couple-love from extracted components
#  - clean stray fragments from couple-phone / couple-cal (original art is complete)
#  - regenerate mascot-cewe/cowo from clean wave pose
import os
import numpy as np
from PIL import Image
from scipy import ndimage

pub = r"C:\Invest\public"
outdir = r"C:\Invest\test\final"
os.makedirs(outdir, exist_ok=True)

# ---------- shared extraction machinery ----------
def load_sheet(src):
    im = Image.open(os.path.join(pub, src)).convert("RGB")
    rgb = np.array(im).astype(np.int16)
    nearwhite = np.all(rgb > 235, axis=2)
    lab, n = ndimage.label(nearwhite, structure=np.ones((3,3), int))
    bl = set(np.unique(np.concatenate([lab[0,:], lab[-1,:], lab[:,0], lab[:,-1]])))
    bl.discard(0)
    bg = np.isin(lab, list(bl))
    fg = ~bg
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
    return im, np.array(im), flab, comps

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

def cut_piece(rgb, flab, comp_ids, pad=0):
    """crop region covering comps, returns rgba array + mask, tight to comps+pad"""
    x0 = max(0, min(cbbox[0] for cbbox in [c["bbox"] for c in comp_ids]) - pad)
    # handled outside; here simple: full image pieces
    raise NotImplementedError

def sticker_rgba(rgb, flab, group, pad=6):
    """render group of components to tight RGBA with feathered alpha (no white stroke yet)"""
    x0 = min(c["bbox"][0] for c in group); y0 = min(c["bbox"][1] for c in group)
    x1 = max(c["bbox"][2] for c in group); y1 = max(c["bbox"][3] for c in group)
    x0 = max(0, x0-pad); y0 = max(0, y0-pad); x1 = min(rgb.shape[1], x1+pad); y1 = min(rgb.shape[0], y1+pad)
    ids = set(c["id"] for c in group)
    region_lab = flab[y0:y1, x0:x1]
    mask = np.isin(region_lab, list(ids))
    alpha = mask.astype(np.float32)*255
    alpha = ndimage.gaussian_filter(alpha, sigma=0.7)
    out = np.dstack([rgb[y0:y1, x0:x1], alpha.clip(0,255).astype(np.uint8)])
    return Image.fromarray(out, "RGBA"), mask

def bake_stroke(img, radius=None):
    """add white die-cut stroke around all opaque content"""
    a = np.array(img)
    alpha = a[:,:,3] > 40
    side = max(a.shape[0], a.shape[1])
    r = radius or max(4, round(side/55))
    dil = ndimage.distance_transform_edt(~alpha) <= r
    ring = dil & ~alpha
    out = a.copy()
    # white fill in ring (respecting soft edge: use full white, feather alpha after)
    white = np.zeros_like(out)
    white[:,:,0] = 255; white[:,:,1] = 255; white[:,:,2] = 255
    white[:,:,3] = (dil*255).astype(np.uint8)
    # composite: white dilated layer UNDER original
    wa = white[:,:,3:4].astype(np.float32)/255
    oa = out[:,:,3:4].astype(np.float32)/255
    rgb_w = white[:,:,:3].astype(np.float32)
    rgb_o = out[:,:,:3].astype(np.float32)
    final_rgb = rgb_o*oa + rgb_w*wa*(1-oa)
    final_a = np.clip(oa + wa*(1-oa), 0, 1)
    # feather alpha edge
    final_a = ndimage.gaussian_filter(final_a*255, sigma=0.6).clip(0,255)
    res = np.dstack([final_rgb.clip(0,255).astype(np.uint8), final_a.astype(np.uint8)])
    return Image.fromarray(res, "RGBA")

def tight_crop(img, pad=8):
    a = np.array(img)
    ys, xs = np.where(a[:,:,3] > 8)
    if len(xs) == 0: return img
    x0, x1 = max(0,xs.min()-pad), min(a.shape[1], xs.max()+pad)
    y0, y1 = max(0,ys.min()-pad), min(a.shape[0], ys.max()+pad)
    return img.crop((x0, y0, x1, y1))

def square_canvas(img, margin=0.03):
    w, h = img.size
    side = int(max(w,h)*(1+margin*2))
    c = Image.new("RGBA", (side, side), (0,0,0,0))
    c.paste(img, ((side-w)//2, (side-h)//2), img)
    return c

def scale_to(img, longest):
    w, h = img.size
    m = max(w,h)
    if m <= longest: return img
    s = longest/m
    return img.resize((round(w*s), round(h*s)), Image.LANCZOS)

# ---------- 1. extract singles ----------
sheets = {}
for src, tag in [("lynx-cewe-src.png","cewe"), ("lynx-cowo-src.png","cowo")]:
    im, rgb, flab, comps = load_sheet(src)
    bodies, groups = group_comps(flab, comps)
    # order: wave(top-left), love(top-right), phone(bottom-left), cal(bottom-right)
    # identify by bbox positions
    def key_pos(b):
        cx = (b["bbox"][0]+b["bbox"][2])/2; cy = (b["bbox"][1]+b["bbox"][3])/2
        return (cy > 240, cx)  # row then x
    bs = sorted(bodies, key=key_pos)
    sheets[tag] = dict(im=im, rgb=rgb, flab=flab, bodies=bs, groups=groups, comps=comps)
    names = ["wave","love","phone","cal"]
    if tag == "cowo":
        # cowo layout: wave TL, love TR, phone BL(center), cal BR — same ordering works
        pass
    for b, name in zip(bs, names):
        st, _ = sticker_rgba(rgb, flab, groups[b["id"]])
        st = bake_stroke(st)
        st = tight_crop(st, pad=5)
        st = square_canvas(st)
        st = scale_to(st, 440)
        st.save(os.path.join(outdir, f"m-{tag}-{name}.png"))
        print(f"m-{tag}-{name}.png", st.size)
    sheets[tag]["names"] = dict(zip(names, bs))

print("singles done")
