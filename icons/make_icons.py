"""Draw the extension icon (blue rounded square, white flashcard, blue ">_" prompt) as PNG
16/32/48/128 with plain Python (zlib + struct), anti-aliased by 4x4 supersampling.
The same geometry, in a 128-unit box, is written to icon.svg. Run: python icons/make_icons.py"""
import math, os, struct, sys, zlib

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))
os.makedirs(OUT, exist_ok=True)

BG_TOP = (56, 139, 253)   # #388bfd
BG_BOT = (31, 111, 235)   # #1f6feb
CARD = (255, 255, 255)
INK = (31, 111, 235)
SHADOW = (13, 65, 157)

# Geometry in a 128 x 128 box.
BG = (4, 4, 124, 124, 26)          # x0, y0, x1, y1, radius
CARD_R = (24, 34, 104, 94, 10)
CARD_SH = (24, 38, 104, 98, 10)    # card shadow, a little lower
STROKE = 9
CHEVRON = [((40, 50), (56, 64)), ((56, 64), (40, 78))]
UNDERSCORE = [((64, 78), (86, 78))]


def sd_round_rect(px, py, r):
    x0, y0, x1, y1, rad = r
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    hx, hy = (x1 - x0) / 2 - rad, (y1 - y0) / 2 - rad
    dx, dy = abs(px - cx) - hx, abs(py - cy) - hy
    out = math.hypot(max(dx, 0), max(dy, 0))
    return out + min(max(dx, dy), 0) - rad


def sd_segment(px, py, a, b):
    (ax, ay), (bx, by) = a, b
    vx, vy = bx - ax, by - ay
    t = max(0, min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)))
    return math.hypot(px - (ax + t * vx), py - (ay + t * vy)) - STROKE / 2


def color_at(px, py):
    """RGBA of one sample point (in 128-unit coordinates)."""
    if sd_round_rect(px, py, BG) > 0:
        return (0, 0, 0, 0)
    t = py / 128
    c = tuple(round(BG_TOP[i] + (BG_BOT[i] - BG_TOP[i]) * t) for i in range(3))
    if sd_round_rect(px, py, CARD_SH) <= 0:
        c = SHADOW
    if sd_round_rect(px, py, CARD_R) <= 0:
        c = CARD
        if min(sd_segment(px, py, a, b) for a, b in CHEVRON + UNDERSCORE) <= 0:
            c = INK
    return c + (255,)


def render(size, ss=4):
    rows = []
    k = 128 / size
    for y in range(size):
        row = bytearray([0])  # filter type 0
        for x in range(size):
            acc = [0, 0, 0, 0]
            for sy in range(ss):
                for sx in range(ss):
                    r, g, b, a = color_at((x + (sx + 0.5) / ss) * k, (y + (sy + 0.5) / ss) * k)
                    acc[0] += r * a; acc[1] += g * a; acc[2] += b * a; acc[3] += a
            n = ss * ss
            a = acc[3] / n
            if a == 0:
                row += bytes(4)
            else:
                row += bytes([round(acc[0] / acc[3]), round(acc[1] / acc[3]), round(acc[2] / acc[3]), round(a)])
        rows.append(bytes(row))
    raw = b"".join(rows)

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


for size in (16, 32, 48, 128):
    p = os.path.join(OUT, f"icon{size}.png")
    open(p, "wb").write(render(size))
    print(p, os.path.getsize(p))

hexc = lambda c: "#%02x%02x%02x" % c
seg = lambda a, b: f'M{a[0]} {a[1]}L{b[0]} {b[1]}'
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="{hexc(BG_TOP)}"/><stop offset="1" stop-color="{hexc(BG_BOT)}"/></linearGradient></defs>
  <rect x="4" y="4" width="120" height="120" rx="26" fill="url(#bg)"/>
  <rect x="24" y="38" width="80" height="60" rx="10" fill="{hexc(SHADOW)}"/>
  <rect x="24" y="34" width="80" height="60" rx="10" fill="{hexc(CARD)}"/>
  <path d="M40 50L56 64L40 78M64 78L86 78" fill="none" stroke="{hexc(INK)}" stroke-width="{STROKE}" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
'''
open(os.path.join(OUT, "icon.svg"), "w", encoding="utf-8").write(svg)
print("svg ok")
