"""
prep_assets.py — Build-time asset pipeline for the MENT portfolio.
Outputs:
  assets/images/MEBG.webp          monochrome cutout + edge feather, transparent
  assets/images/_me-lqip.png       tiny blurred placeholder for skeleton handoff
  assets/images/og-image.jpg       1200x630 social card
NOTE: assets/svg/signature.svg is supplied (traced externally) and is never overwritten here.
Run:  python tools/prep_assets.py
Deps: Pillow only (no numpy / opencv / rembg).
"""
import os
from collections import deque

from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_PORTRAIT = os.path.join(ROOT, "MEBG.jpeg")
OUT_IMAGES = os.path.join(ROOT, "assets", "images")
OUT_PROJECTS = os.path.join(OUT_IMAGES, "projects")
OUT_SVG = os.path.join(ROOT, "assets", "svg")
OUT_FRAMES = os.path.join(ROOT, "assets", "frames")

for _d in (OUT_IMAGES, OUT_PROJECTS, OUT_SVG, OUT_FRAMES):
    os.makedirs(_d, exist_ok=True)


# ---------------------------------------------------------------------------
# 1. PORTRAIT CUTOUT — flood-fill the photo's own backdrop from the borders
# ---------------------------------------------------------------------------
def prep_portrait():
    im = Image.open(SRC_PORTRAIT).convert("RGB")
    w, h = im.size
    px = im.load()

    # Sample the backdrop from the top edge (bright studio sweep)
    samples = [px[4, 4], px[w - 5, 4], px[w // 2, 4], px[4, h // 6], px[w - 5, h // 6], px[w // 4, 6]]
    bg = tuple(sum(c[i] for c in samples) // len(samples) for i in range(3))

    def is_bg(c, tol=18):
        return abs(c[0] - bg[0]) + abs(c[1] - bg[1]) + abs(c[2] - bg[2]) < tol * 3

    # Pass 1: flood-fill from borders to find the connected backdrop (tight tolerance)
    def flood(tol):
        seen = bytearray(w * h)
        bgmask = Image.new("L", (w, h), 0)
        mp = bgmask.load()
        q = deque()
        for x in range(w):
            q.append((x, 0))
            q.append((x, h - 1))
        for y in range(h):
            q.append((0, y))
            q.append((w - 1, y))
        while q:
            x, y = q.popleft()
            idx = y * w + x
            if seen[idx]:
                continue
            seen[idx] = 1
            if not is_bg(px[x, y], tol):
                continue
            mp[x, y] = 255
            if x > 0:
                q.append((x - 1, y))
            if x < w - 1:
                q.append((x + 1, y))
            if y > 0:
                q.append((x, y - 1))
            if y < h - 1:
                q.append((x, y + 1))
        return bgmask

    # Grow the backdrop into soft shadows / near-backdrop gaps with a looser pass
    # that is only seeded from the already-detected backdrop edge.
    bg1 = flood(18)
    # Pass 2: allow a wider tolerance but only expand into pixels near the existing backdrop
    bgmask = bg1.copy()
    mp = bgmask.load()
    b1 = bg1.load()
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            if b1[x, y]:
                continue
            near = b1[x - 1, y] or b1[x + 1, y] or b1[x, y - 1] or b1[x, y + 1]
            if not near:
                continue
            # looser test for shadow gradient adjacent to the sweep
            c = px[x, y]
            if abs(c[0] - bg[0]) + abs(c[1] - bg[1]) + abs(c[2] - bg[2]) < 30 * 3 and min(c) > 150:
                mp[x, y] = 255

    fg = ImageOps.invert(bgmask)  # 255 = subject
    # Close interior holes (bright highlights inside face/hair)
    fg = fg.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))
    # Erode 2px to remove the light paper fringe
    fg = fg.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(3))
    alpha = fg.filter(ImageFilter.GaussianBlur(11))
    alpha = alpha.point(lambda v: max(0, min(255, int((v - 60) * 255 / 150))))

    # Monochrome grade (MEBG reference: high-contrast silver on black)
    gray = ImageOps.grayscale(im)
    gray = ImageOps.autocontrast(gray, cutoff=0.6)
    gray = ImageOps.colorize(gray, black="#0a0b0d", white="#f6f3ec")

    out = gray.convert("RGBA")
    out.putalpha(alpha)

    bbox = out.getbbox()
    if bbox:
        pad = 24
        bbox = (max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(w, bbox[2] + pad), min(h, bbox[3] + pad))
        out = out.crop(bbox)

    target_h = 900
    ratio = target_h / out.height
    out = out.resize((int(out.width * ratio), target_h), Image.LANCZOS)
    out.save(os.path.join(OUT_IMAGES, "MEBG.webp"), "WEBP", quality=86, method=6)
    print("portrait ->", out.size, "bg sample", bg)

    # Tiny blur-up placeholder (intentional skeleton handoff)
    tiny = out.resize((30, int(30 * out.height / out.width)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))
    tiny.save(os.path.join(OUT_IMAGES, "_me-lqip.png"), optimize=True)


# ---------------------------------------------------------------------------
# 3. OG IMAGE — 1200x630 card using the cutout + brand lockup
# ---------------------------------------------------------------------------
def prep_og():
    canvas = Image.new("RGB", (1200, 630), "#000000")
    glow = Image.new("L", (1200, 630), 0)
    gd = ImageDraw.Draw(glow)
    gd.ellipse((260, -280, 1120, 560), fill=50)
    glow = glow.filter(ImageFilter.GaussianBlur(130))
    canvas = Image.composite(Image.new("RGB", (1200, 630), "#a1b5d8"), canvas, glow)
    draw = ImageDraw.Draw(canvas)

    p_path = os.path.join(OUT_IMAGES, "MEBG.webp")
    if os.path.exists(p_path):
        p = Image.open(p_path).convert("RGBA")
        p.thumbnail((400, 560), Image.LANCZOS)
        canvas.paste(p, (1200 - p.width - 80, 630 - p.height - 28), p)

    draw.rectangle((90, 196, 96, 452), fill="#c2d8b9")
    draw.text((122, 196), "MENT", fill="#fffcf7", font_size=40)
    draw.text((122, 256), "Building minimal tools", fill="#a1b5d8", font_size=56)
    draw.text((122, 326), "& web apps.", fill="#fffcf7", font_size=56)
    draw.text((122, 430), "@monumeeent  ·  Montasir Karim", fill="#8f9aa6", font_size=22)

    canvas.save(os.path.join(OUT_IMAGES, "og-image.jpg"), "JPEG", quality=88, optimize=True)
    print("og-image ->", canvas.size)


if __name__ == "__main__":
    prep_portrait()
    prep_og()
    # signature.svg is user-supplied (traced from Signature.jpeg) — not regenerated here.
