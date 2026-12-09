# Recolour the KayKit hexagon atlas: lord colours (blue roofs/flags -> another hue) and island grounds (green -> autumn ash).
# python3 -I tools/recolor_hex.py <hexagons_medieval.png> <out_dir>
import sys, colorsys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
img = Image.open(src).convert('RGBA'); W, H = img.size; px = img.load()
def remap(fn, name):
    o = img.copy(); q = o.load()
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]; h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            nh, ns, nv = fn(h * 360, s, v)
            rr, gg, bb = colorsys.hsv_to_rgb((nh % 360) / 360, max(0, min(1, ns)), max(0, min(1, nv)))
            q[x, y] = (int(rr * 255), int(gg * 255), int(bb * 255), a)
    o.save(f'{out}/hexagons_medieval_{name}.png'); print('wrote', name)
blue = lambda h, s: 185 <= h <= 255 and s > 0.25
remap(lambda h, s, v: (h - 40, s * 0.95, v) if blue(h, s) else (h, s, v), 'teal')
remap(lambda h, s, v: (h, s * 0.12, min(1, v * 1.25 + 0.08)) if blue(h, s) else (h, s, v), 'bone')
# Ashen Isle ground: greens to dry autumn gold/rust, sea a darker slate
def ash(h, s, v):
    if 55 <= h <= 190 and s > 0.12: return (32 + (h - 100) * 0.1, s * 0.45, v * 0.86)
    if 185 <= h <= 255 and s > 0.25: return (h + 10, s * 0.75, v * 0.85)
    return (h, s, v)
remap(ash, 'ash')
