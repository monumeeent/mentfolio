"""
prep_covers.py — Generates vector cover art for the 7 MENT builds.
Outputs:
  assets/images/projects/{ment,syllabuscanvas,dayframe,rcube3d,mentsic,mentoney,studyos}.svg
Run:  python tools/prep_covers.py
"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "images", "projects")
os.makedirs(OUT, exist_ok=True)

W, H = 800, 500

BASE_DEFS = """
  <defs>
    <radialGradient id="vig" cx="50%" cy="42%" r="75%">
      <stop offset="0%" stop-color="#a1b5d8" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M40 0H0V40" fill="none" stroke="#fffcf7" stroke-opacity="0.045" stroke-width="1"/>
    </pattern>
    <filter id="soft" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="6"/>
    </filter>
  </defs>
"""


def wrap(body, extra_defs=""):
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" role="img" aria-hidden="true">\n'
        + BASE_DEFS
        + extra_defs
        + '\n  <rect width="800" height="500" fill="#08090b"/>\n'
        + '  <rect width="800" height="500" fill="url(#grid)"/>\n'
        + '  <rect width="800" height="500" fill="url(#vig)"/>\n'
        + body
        + "\n</svg>\n"
    )


def cover_ment():
    d = "M 90 330 C 170 190, 250 250, 300 170 C 340 105, 420 120, 430 205 C 438 275, 350 320, 338 250 C 328 190, 420 150, 500 185 C 560 212, 590 290, 690 225"
    dots = [(120, 150), (215, 330), (330, 110), (505, 95), (655, 150), (700, 330)]
    body = (
        f'  <path d="{d}" fill="none" stroke="#a1b5d8" stroke-opacity="0.5" stroke-width="12" stroke-linecap="round" filter="url(#soft)"/>\n'
        f'  <path d="{d}" fill="none" stroke="#fffcf7" stroke-width="3.5" stroke-linecap="round"/>\n'
        '  <circle cx="430" cy="250" r="118" fill="none" stroke="#fffcf7" stroke-opacity="0.12" stroke-width="1" stroke-dasharray="3 7"/>\n'
        + "".join(
            f'  <circle cx="{x}" cy="{y}" r="7" fill="#c2d8b9" fill-opacity="0.85"/>\n' for x, y in dots
        )
    )
    return wrap(body)


def cover_syllabuscanvas():
    nodes = [
        (130, 140, 150, 64, "#a1b5d8"),
        (360, 90, 130, 56, "#738290"),
        (600, 150, 120, 60, "#c2d8b9"),
        (190, 300, 170, 70, "#c2d8b9"),
        (430, 250, 150, 80, "#a1b5d8"),
        (620, 340, 120, 56, "#738290"),
        (310, 400, 130, 52, "#a1b5d8"),
    ]
    edges = [(0, 1), (1, 2), (0, 3), (1, 4), (2, 4), (4, 5), (3, 6), (6, 4), (3, 4)]
    body = ""
    for a, b in edges:
        x1, y1 = nodes[a][0] + nodes[a][2] / 2, nodes[a][1] + nodes[a][3] / 2
        x2, y2 = nodes[b][0] + nodes[b][2] / 2, nodes[b][1] + nodes[b][3] / 2
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2 - 24
        body += f'  <path d="M {x1} {y1} Q {mx} {my} {x2} {y2}" fill="none" stroke="#fffcf7" stroke-opacity="0.22" stroke-width="1.5"/>\n'
    for x, y, w, h, c in nodes:
        body += f'  <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="#111316" fill-opacity="0.9" stroke="{c}" stroke-opacity="0.7" stroke-width="1.5"/>\n'
        body += f'  <rect x="{x + 16}" y="{y + 16}" width="{w * 0.45:.0f}" height="8" rx="4" fill="{c}" fill-opacity="0.85"/>\n'
        body += f'  <rect x="{x + 16}" y="{y + 34}" width="{w * 0.68:.0f}" height="6" rx="3" fill="#fffcf7" fill-opacity="0.28"/>\n'
    return wrap(body)


def cover_dayframe():
    rows = [
        (150, [(110, 190, "#a1b5d8"), (330, 120, "#738290"), (480, 90, "#c2d8b9")]),
        (235, [(110, 120, "#738290"), (260, 210, "#c2d8b9"), (500, 130, "#a1b5d8")]),
        (320, [(110, 240, "#c2d8b9"), (380, 110, "#a1b5d8"), (520, 140, "#738290")]),
        (405, [(110, 150, "#a1b5d8"), (290, 170, "#738290"), (490, 100, "#c2d8b9")]),
    ]
    body = ""
    for y, blocks in rows:
        body += f'  <line x1="90" y1="{y + 28}" x2="710" y2="{y + 28}" stroke="#fffcf7" stroke-opacity="0.1" stroke-width="1"/>\n'
        for x, w, c in blocks:
            body += f'  <rect x="{x}" y="{y}" width="{w}" height="56" rx="12" fill="{c}" fill-opacity="0.22" stroke="{c}" stroke-opacity="0.75" stroke-width="1.5"/>\n'
            body += f'  <rect x="{x + 16}" y="{y + 22}" width="{w * 0.5:.0f}" height="10" rx="5" fill="{c}" fill-opacity="0.9"/>\n'
    body += '  <line x1="452" y1="110" x2="452" y2="460" stroke="#e4f0d0" stroke-width="2"/>\n'
    body += '  <circle cx="452" cy="110" r="6" fill="#e4f0d0"/>\n'
    return wrap(body)


def cover_rcube3d():
    cx, cy, s = 400, 265, 46

    def iso(gx, gy, gz):
        x = cx + (gx - gy) * s * 0.866
        y = cy + (gx + gy) * s * 0.5 - gz * s
        return x, y

    def face(points, stroke, fill):
        pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in points)
        return f'  <polygon points="{pts}" fill="{fill}" stroke="{stroke}" stroke-width="2" stroke-linejoin="round"/>\n'

    body = ""
    # three visible faces of a 3x3x3 cube
    top = [iso(0, 0, 3), iso(3, 0, 3), iso(3, 3, 3), iso(0, 3, 3)]
    left = [iso(0, 3, 3), iso(3, 3, 3), iso(3, 3, 0), iso(0, 3, 0)]
    right = [iso(3, 0, 3), iso(3, 3, 3), iso(3, 3, 0), iso(3, 0, 0)]
    body += face(top, "#a1b5d8", "rgba(161,181,216,0.14)")
    body += face(left, "#c2d8b9", "rgba(194,216,185,0.10)")
    body += face(right, "#738290", "rgba(115,130,144,0.16)")
    for i in (1, 2):
        a, b = iso(i, 0, 3), iso(i, 3, 0)
        body += f'  <line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="#fffcf7" stroke-opacity="0.35" stroke-width="1.5"/>\n'
        a, b = iso(0, i, 3), iso(3, i, 0)
        body += f'  <line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="#fffcf7" stroke-opacity="0.35" stroke-width="1.5"/>\n'
        a, b = iso(3, i, 3), iso(3, i, 0)
        body += f'  <line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="#fffcf7" stroke-opacity="0.35" stroke-width="1.5"/>\n'
        a, b = iso(3, 0, i), iso(3, 3, i)
        body += f'  <line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="#fffcf7" stroke-opacity="0.35" stroke-width="1.5"/>\n'
    # highlighted corner tile
    tile = [iso(0, 0, 3), iso(1, 0, 3), iso(1, 1, 3), iso(0, 1, 3)]
    body += face(tile, "#e4f0d0", "rgba(228,240,208,0.55)")
    return wrap(body)


def cover_mentsic():
    heights = [36, 64, 96, 58, 128, 84, 150, 110, 72, 140, 92, 60, 118, 80, 52, 30]
    body = '  <circle cx="400" cy="250" r="150" fill="none" stroke="#fffcf7" stroke-opacity="0.16" stroke-width="1.5"/>\n'
    body += '  <circle cx="400" cy="250" r="118" fill="none" stroke="#a1b5d8" stroke-opacity="0.5" stroke-width="2" stroke-dasharray="6 8"/>\n'
    body += '  <circle cx="400" cy="250" r="26" fill="#08090b" stroke="#c2d8b9" stroke-width="2"/>\n'
    n = len(heights)
    for i, h in enumerate(heights):
        x = 116 + i * 36
        y = 250 - h / 2
        c = "#c2d8b9" if i in (4, 7, 11) else "#fffcf7"
        op = 0.9 if i in (4, 7, 11) else 0.55
        body += f'  <rect x="{x}" y="{y:.0f}" width="10" height="{h}" rx="5" fill="{c}" fill-opacity="{op}"/>\n'
    return wrap(body)


def cover_mentoney():
    body = '  <g transform="rotate(-6 400 250)">\n'
    body += '    <rect x="250" y="96" width="300" height="330" rx="22" fill="#111316" stroke="#a1b5d8" stroke-opacity="0.65" stroke-width="1.5"/>\n'
    body += '    <rect x="286" y="136" width="110" height="12" rx="6" fill="#fffcf7" fill-opacity="0.7"/>\n'
    for i in range(4):
        y = 186 + i * 34
        body += f'    <rect x="286" y="{y}" width="{150 - i * 18}" height="8" rx="4" fill="#fffcf7" fill-opacity="0.26"/>\n'
        body += f'    <rect x="466" y="{y}" width="48" height="8" rx="4" fill="#a1b5d8" fill-opacity="0.6"/>\n'
    body += '    <line x1="286" y1="342" x2="514" y2="342" stroke="#fffcf7" stroke-opacity="0.18" stroke-dasharray="4 6"/>\n'
    body += '    <rect x="286" y="364" width="130" height="16" rx="8" fill="#c2d8b9" fill-opacity="0.9"/>\n'
    body += '    <circle cx="490" cy="372" r="14" fill="none" stroke="#e4f0d0" stroke-width="2"/>\n'
    body += "  </g>\n"
    body += '  <circle cx="196" cy="176" r="34" fill="none" stroke="#c2d8b9" stroke-width="2" stroke-opacity="0.8"/>\n'
    body += '  <circle cx="196" cy="176" r="22" fill="none" stroke="#c2d8b9" stroke-width="1.5" stroke-opacity="0.5"/>\n'
    body += '  <circle cx="620" cy="348" r="28" fill="none" stroke="#a1b5d8" stroke-width="2" stroke-opacity="0.8"/>\n'
    body += '  <path d="M 620 334 V 348 L 630 354" fill="none" stroke="#a1b5d8" stroke-width="2" stroke-linecap="round"/>\n'
    return wrap(body)


def cover_studyos():
    body = '  <circle cx="250" cy="250" r="112" fill="none" stroke="#fffcf7" stroke-opacity="0.12" stroke-width="14"/>\n'
    body += '  <circle cx="250" cy="250" r="112" fill="none" stroke="#c2d8b9" stroke-width="14" stroke-linecap="round" stroke-dasharray="440 704" transform="rotate(-90 250 250)"/>\n'
    body += '  <rect x="216" y="226" width="68" height="48" rx="10" fill="none" stroke="#fffcf7" stroke-opacity="0.7" stroke-width="2"/>\n'
    body += '  <rect x="232" y="242" width="16" height="16" rx="3" fill="#a1b5d8"/>\n'
    body += '  <rect x="254" y="242" width="16" height="16" rx="3" fill="#fffcf7" fill-opacity="0.35"/>\n'
    for i in range(4):
        y = 160 + i * 56
        done = i < 2
        body += f'  <rect x="430" y="{y}" width="26" height="26" rx="8" fill="{"#c2d8b9" if done else "none"}" fill-opacity="0.85" stroke="#c2d8b9" stroke-width="1.5"/>\n'
        if done:
            body += f'  <path d="M 437 {y + 13} l 5 6 l 10 -12" fill="none" stroke="#08090b" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>\n'
        body += f'  <rect x="478" y="{y + 8}" width="{170 - i * 24}" height="10" rx="5" fill="#fffcf7" fill-opacity="{0.6 if done else 0.22}"/>\n'
    return wrap(body)


COVERS = {
    "ment": cover_ment,
    "syllabuscanvas": cover_syllabuscanvas,
    "dayframe": cover_dayframe,
    "rcube3d": cover_rcube3d,
    "mentsic": cover_mentsic,
    "mentoney": cover_mentoney,
    "studyos": cover_studyos,
}


if __name__ == "__main__":
    for name, fn in COVERS.items():
        path = os.path.join(OUT, f"{name}.svg")
        with open(path, "w", encoding="utf-8") as f:
            f.write(fn())
        print("cover ->", name, os.path.getsize(path), "bytes")
