# Analyze alpha edges of mascot PNGs - how much subject bleeds off each edge
import os
from PIL import Image
import numpy as np

pub = r"C:\Invest\public"
files = ["m-cewe-wave.png","m-cewe-love.png","m-cewe-phone.png","m-cewe-cal.png",
         "m-cowo-wave.png","m-cowo-love.png","m-cowo-phone.png","m-cowo-cal.png",
         "couple-wave.png","couple-love.png","couple-phone.png","couple-cal.png",
         "mascot-cewe.png","mascot-cowo.png","logo-mascot.png","logo-badge.png"]

for f in files:
    p = os.path.join(pub, f)
    im = Image.open(p).convert("RGBA")
    a = np.array(im)
    alpha = a[:,:,3]
    h, w = alpha.shape
    solid = alpha > 128
    # count solid pixels in the outermost 3 rows/cols
    top = solid[:3,:].sum(); bot = solid[-3:,:].sum()
    lef = solid[:,:3].sum(); rig = solid[:,-3:].sum()
    # total solid
    tot = solid.sum()
    print(f"{f:22s} {w}x{h}  edge-solid px: top={top:4d} bot={bot:4d} left={lef:4d} right={rig:4d}  total={tot}")
