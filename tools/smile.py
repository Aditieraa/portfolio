"""Build the subtle closed-lip smile patch for the hero portrait.

A pure geometric warp of the mouth region of the existing faceted portrait:
lip corners lift and widen a touch, the cheeks rise with them, and nothing
else on the face moves. The patch is cropped from the very webp the page
renders, so outside the warped core it is pixel-identical to the portrait.
"""
from PIL import Image
import numpy as np

SRC = "assets/portrait-cutout.webp"
OUT = "assets/smile.webp"

# patch box in source pixels (1672x941 artwork)
X0, Y0, X1, Y1 = 643, 330, 983, 590
CX, CY = 813.0, 459.0            # mouth centre

LIP_L = (752.0, 446.0)
LIP_R = (875.0, 442.0)
CHEEK_L = (735.0, 412.0)
CHEEK_R = (892.0, 410.0)

GAUSS = lambda x, y, mx, my, sx, sy: np.exp(
    -(((x - mx) ** 2) / (2 * sx ** 2) + ((y - my) ** 2) / (2 * sy ** 2))
)

base = Image.open(SRC).convert("RGBA")
patch = base.crop((X0, Y0, X1, Y1))
w, h = patch.size
arr = np.asarray(patch).astype(np.float32)

xs, ys = np.meshgrid(np.arange(w, dtype=np.float32) + X0,
                     np.arange(h, dtype=np.float32) + Y0)

# offset added to the *sample* coordinate: +y pulls content up, so corners rise
sx_off = np.zeros((h, w), np.float32)
sy_off = np.zeros((h, w), np.float32)

for corner, sign in ((LIP_L, +1.0), (LIP_R, -1.0)):
    g = GAUSS(xs, ys, corner[0], corner[1], 18.0, 13.0)
    sy_off += 6.6 * g                 # ~4.9px of visible lift at the corners
    sx_off += sign * 4.0 * g          # corners widen the mouth line

for cheek in (CHEEK_L, CHEEK_R):
    sy_off += 2.2 * GAUSS(xs, ys, cheek[0], cheek[1], 30.0, 22.0)

# keep the field exactly zero at the patch edges so the overlay cannot seam
def window(d, inner, outer):
    t = (np.abs(d) - inner) / max(outer - inner, 1e-6)
    t = np.clip(t, 0.0, 1.0)
    return 1.0 - (t * t * (3 - 2 * t))

wx = window(xs - CX, 96.0, 158.0)
wy = window(ys - CY, 62.0, 118.0)
edge = wx * wy
sx_off *= edge
sy_off *= edge

# bilinear resample (inverse map)
mx = np.clip(xs + sx_off - X0, 0, w - 1.001)
my = np.clip(ys + sy_off - Y0, 0, h - 1.001)
x0i = np.floor(mx).astype(np.int32)
y0i = np.floor(my).astype(np.int32)
fx = (mx - x0i)[..., None]
fy = (my - y0i)[..., None]

rgb = arr[..., :3]
out = (rgb[y0i, x0i] * (1 - fx) * (1 - fy)
       + rgb[y0i, x0i + 1] * fx * (1 - fy)
       + rgb[y0i + 1, x0i] * (1 - fx) * fy
       + rgb[y0i + 1, x0i + 1] * fx * fy)

# alpha feather: opaque through the mouth, soft only in the outer gutter
ax = window(xs - CX, 128.0, 168.0)
ay = window(ys - CY, 96.0, 128.0)
# never paint over the cut-out silhouette: keep the portrait's own alpha
alpha = (ax * ay)[..., None] * (arr[..., 3:4] / 255.0)
alpha = np.clip(alpha, 0, 1)

res = np.concatenate([out, alpha * 255.0], axis=2)
res = np.clip(res, 0, 255).astype(np.uint8)
Image.fromarray(res, "RGBA").save(OUT, lossless=True, quality=100, method=6)
print("wrote", OUT, (w, h))

# previews: neutral vs smiling, at page scale (portrait shown ~1240px wide)
full = base.copy()
full.alpha_composite(Image.fromarray(res, "RGBA"), (X0, Y0))

disp_w = 1240
scale = disp_w / 1672.0
box = (660, 380, 960, 520)
def shot(im):
    c = im.crop(box)
    return c.resize((int(c.width * scale * 2.2), int(c.height * scale * 2.2)), Image.LANCZOS)

a = shot(base)
b = shot(full)
canvas = Image.new("RGB", (a.width * 2 + 16, a.height), (12, 12, 12))
canvas.paste(a.convert("RGB"), (0, 0))
canvas.paste(b.convert("RGB"), (a.width + 16, 0))
canvas.save("shots/smile-compare.png")

# zoomed seam check
z = full.crop((X0 - 30, Y0 - 30, X1 + 30, Y1 + 30)).resize((760, 580), Image.LANCZOS)
z.save("shots/smile-zoom.png")
