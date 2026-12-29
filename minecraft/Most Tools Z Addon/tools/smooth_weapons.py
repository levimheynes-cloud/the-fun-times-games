"""Redraw Most Tools Z weapons with smooth, anti-aliased edges."""

import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ITEMS = ROOT / "resource_pack" / "textures" / "items"
MODELS = ROOT / "resource_pack" / "textures" / "models"


def chunk(tag, data):
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def write_png(path, rows):
    height = len(rows)
    width = len(rows[0]) // 4
    raw = bytearray()
    for row in rows:
        raw.append(0)
        raw.extend(row)
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png)


class Picture:
    def __init__(self, size=64, samples=4):
        self.size = size
        self.samples = samples
        self.n = size * samples
        self.buf = [[None for _ in range(self.n)] for _ in range(self.n)]

    def _mark(self, sx, sy, color):
        if 0 <= sx < self.n and 0 <= sy < self.n:
            self.buf[sy][sx] = color if color[3] else None

    def disc(self, x, y, radius, color):
        reach = radius + 1
        x0 = max(0, int((x - reach) * self.samples))
        x1 = min(self.n, int((x + reach) * self.samples) + 1)
        y0 = max(0, int((y - reach) * self.samples))
        y1 = min(self.n, int((y + reach) * self.samples) + 1)
        for sy in range(y0, y1):
            py = (sy + 0.5) / self.samples
            for sx in range(x0, x1):
                px = (sx + 0.5) / self.samples
                if math.hypot(px - x, py - y) <= radius:
                    self._mark(sx, sy, color)

    def capsule(self, x0, y0, x1, y1, radius, color):
        pad = radius + 1
        left = min(x0, x1) - pad
        right = max(x0, x1) + pad
        top = min(y0, y1) - pad
        bottom = max(y0, y1) + pad
        ix0 = max(0, int(left * self.samples))
        ix1 = min(self.n, int(right * self.samples) + 1)
        iy0 = max(0, int(top * self.samples))
        iy1 = min(self.n, int(bottom * self.samples) + 1)
        dx, dy = x1 - x0, y1 - y0
        length2 = dx * dx + dy * dy or 1
        for sy in range(iy0, iy1):
            py = (sy + 0.5) / self.samples
            for sx in range(ix0, ix1):
                px = (sx + 0.5) / self.samples
                t = max(0, min(1, ((px - x0) * dx + (py - y0) * dy) / length2))
                if math.hypot(px - (x0 + dx * t), py - (y0 + dy * t)) <= radius:
                    self._mark(sx, sy, color)

    def tapered(self, tip, base, tip_half, base_half, painter):
        x0, y0 = tip
        x1, y1 = base
        dx, dy = x1 - x0, y1 - y0
        length = math.hypot(dx, dy) or 1
        ux, uy = dx / length, dy / length
        px, py = -uy, ux
        reach = max(tip_half, base_half) + 1.2
        left = min(x0, x1) - reach
        right = max(x0, x1) + reach
        top = min(y0, y1) - reach
        bottom = max(y0, y1) + reach
        ix0 = max(0, int(left * self.samples))
        ix1 = min(self.n, int(right * self.samples) + 1)
        iy0 = max(0, int(top * self.samples))
        iy1 = min(self.n, int(bottom * self.samples) + 1)
        for sy in range(iy0, iy1):
            py_ = (sy + 0.5) / self.samples
            for sx in range(ix0, ix1):
                px_ = (sx + 0.5) / self.samples
                vx, vy = px_ - x0, py_ - y0
                along = vx * ux + vy * uy
                if along < -0.8 or along > length + 0.8:
                    continue
                t = max(0, min(1, along / length))
                half = tip_half + (base_half - tip_half) * t
                across = vx * px + vy * py
                fade = half + 0.65 - abs(across)
                end = min(along + 0.8, length + 0.8 - along)
                if fade <= 0 or end <= 0:
                    continue
                color = painter(t, across / half if half else 0)
                if end < 0.65 or fade < 0.65:
                    scale = max(0, min(1, min(end, fade) / 0.65))
                    color = (color[0], color[1], color[2], int(color[3] * scale))
                self._mark(sx, sy, color)

    def finish(self):
        rows = []
        step = self.samples
        total = step * step
        for y in range(self.size):
            row = bytearray()
            for x in range(self.size):
                r = g = b = a = 0
                for sy in range(y * step, (y + 1) * step):
                    for sx in range(x * step, (x + 1) * step):
                        pixel = self.buf[sy][sx]
                        if pixel:
                            r += pixel[0]
                            g += pixel[1]
                            b += pixel[2]
                            a += pixel[3]
                row.extend((r // total, g // total, b // total, a // total))
            rows.append(row)
        return rows


def band(across, stops):
    spot = (across + 1) / 2
    for limit, color in stops:
        if spot <= limit:
            return color
    return stops[-1][1]


def sword(tip, base, colors, tip_half=0.7, base_half=3.4, guard=None, grip=None, pommel=None, marks=()):
    pic = Picture()
    pic.tapered(tip, base, tip_half, base_half, lambda _t, across: band(across, colors))
    for mark in marks:
        pic.capsule(*mark)
    if guard:
        pic.capsule(*guard)
    if grip:
        pic.capsule(*grip)
    if pommel:
        pic.disc(*pommel)
    return pic.finish()


def lightning_marks(tip, base):
    x0, y0 = tip
    x1, y1 = base
    marks = []
    core = (255, 252, 214, 255)
    bolt = (255, 214, 48, 255)
    glow = (120, 196, 255, 255)
    points = []
    for i in range(8):
        t = 0.12 + i * 0.1
        side = (0.55 if i % 2 == 0 else -0.35)
        px = x0 + (x1 - x0) * t + (y0 - y1) / 40 * side
        py = y0 + (y1 - y0) * t + (x1 - x0) / 40 * side
        points.append((px, py))
    for a, b in zip(points, points[1:]):
        marks.append((*a, *b, 0.55, glow))
        marks.append((*a, *b, 0.32, bolt))
    marks.append((*points[0], *points[-1], 0.16, core))
    return marks


def draw_lightning():
    tip, base = (54, 7), (22, 40)
    colors = (
        (0.18, (255, 186, 160, 255)),
        (0.4, (214, 54, 58, 255)),
        (0.68, (150, 18, 32, 255)),
        (0.86, (96, 8, 20, 255)),
        (1, (58, 4, 12, 255)),
    )
    dx, dy = base[0] - tip[0], base[1] - tip[1]
    length = math.hypot(dx, dy)
    ux, uy = dx / length, dy / length
    px, py = -uy, ux
    guard_c = (tip[0] + ux * length * 0.78, tip[1] + uy * length * 0.78)
    guard = (
        guard_c[0] - px * 6.2, guard_c[1] - py * 6.2,
        guard_c[0] + px * 6.2, guard_c[1] + py * 6.2,
        1.15, (214, 170, 70, 255),
    )
    grip = (
        guard_c[0] + ux * 2, guard_c[1] + uy * 2,
        guard_c[0] + ux * 10, guard_c[1] + uy * 10,
        1.35, (92, 54, 30, 255),
    )
    pommel = (grip[2], grip[3], 2.1, (186, 22, 36, 255))
    return sword(tip, base, colors, marks=lightning_marks(tip, base), guard=guard, grip=grip, pommel=pommel)


def draw_thunder():
    tip, base = (54, 7), (22, 40)
    colors = (
        (0.16, (196, 196, 208, 255)),
        (0.38, (108, 104, 120, 255)),
        (0.66, (58, 52, 68, 255)),
        (0.86, (32, 28, 38, 255)),
        (1, (14, 12, 18, 255)),
    )
    dx, dy = base[0] - tip[0], base[1] - tip[1]
    length = math.hypot(dx, dy)
    ux, uy = dx / length, dy / length
    px, py = -uy, ux
    guard_c = (tip[0] + ux * length * 0.78, tip[1] + uy * length * 0.78)
    guard = (
        guard_c[0] - px * 6.2, guard_c[1] - py * 6.2,
        guard_c[0] + px * 6.2, guard_c[1] + py * 6.2,
        1.15, (78, 36, 48, 255),
    )
    grip = (
        guard_c[0] + ux * 2, guard_c[1] + uy * 2,
        guard_c[0] + ux * 10, guard_c[1] + uy * 10,
        1.35, (24, 20, 28, 255),
    )
    pommel = (grip[2], grip[3], 2.1, (78, 36, 48, 255))
    sparks = lightning_marks(tip, base)
    for t, side in ((0.28, -1), (0.5, -1), (0.7, -1)):
        cx = tip[0] + ux * length * t + px * side * 4.2
        cy = tip[1] + uy * length * t + py * side * 4.2
        sparks.append((cx, cy, cx + px * side * 2.2, cy + py * side * 2.2, 0.7, (255, 236, 90, 255)))
    return sword(tip, base, colors, marks=sparks, guard=guard, grip=grip, pommel=pommel)


def draw_wood():
    tip, base = (54, 7), (22, 40)
    colors = (
        (0.16, (236, 214, 164, 255)),
        (0.4, (214, 176, 112, 255)),
        (0.68, (176, 128, 72, 255)),
        (0.88, (130, 88, 46, 255)),
        (1, (92, 58, 30, 255)),
    )
    dx, dy = base[0] - tip[0], base[1] - tip[1]
    length = math.hypot(dx, dy)
    ux, uy = dx / length, dy / length
    px, py = -uy, ux
    guard_c = (tip[0] + ux * length * 0.78, tip[1] + uy * length * 0.78)
    guard = (
        guard_c[0] - px * 6, guard_c[1] - py * 6,
        guard_c[0] + px * 6, guard_c[1] + py * 6,
        1.15, (206, 164, 96, 255),
    )
    grip = (
        guard_c[0] + ux * 2, guard_c[1] + uy * 2,
        guard_c[0] + ux * 10, guard_c[1] + uy * 10,
        1.35, (110, 68, 36, 255),
    )
    pommel = (grip[2], grip[3], 2.1, (206, 164, 96, 255))
    glints = []
    for i, color in enumerate(((186, 110, 255, 255), (120, 230, 255, 255), (255, 248, 255, 255))):
        t = 0.25 + i * 0.18
        glints.append((
            tip[0] + ux * length * t, tip[1] + uy * length * t,
            tip[0] + ux * length * (t + 0.08), tip[1] + uy * length * (t + 0.08),
            0.45, color,
        ))
    return sword(tip, base, colors, marks=glints, guard=guard, grip=grip, pommel=pommel)


def draw_emerald():
    tip, base = (54, 7), (24, 38)
    colors = (
        (0.2, (248, 252, 255, 255)),
        (0.55, (214, 224, 214, 255)),
        (1, (150, 164, 156, 255)),
    )
    dx, dy = base[0] - tip[0], base[1] - tip[1]
    length = math.hypot(dx, dy)
    ux, uy = dx / length, dy / length
    px, py = -uy, ux
    guard_c = (tip[0] + ux * length * 0.8, tip[1] + uy * length * 0.8)
    guard = (
        guard_c[0] - px * 5, guard_c[1] - py * 5,
        guard_c[0] + px * 5, guard_c[1] + py * 5,
        1.05, (64, 196, 96, 255),
    )
    grip = (
        guard_c[0] + ux * 2, guard_c[1] + uy * 2,
        guard_c[0] + ux * 9, guard_c[1] + uy * 9,
        1.25, (28, 140, 64, 255),
    )
    pommel = (grip[2], grip[3], 1.8, (18, 90, 40, 255))
    return sword(tip, base, colors, tip_half=0.55, base_half=2.6, guard=guard, grip=grip, pommel=pommel)


def draw_dagger(model=False):
    pic = Picture(32 if model else 64, 4)
    scale = 0.5 if model else 1
    tip = (50 * scale, 4 * scale)
    base = (28 * scale, 28 * scale)
    colors = (
        (0.18, (244, 248, 255, 255)),
        (0.45, (198, 206, 218, 255)),
        (0.75, (146, 154, 168, 255)),
        (1, (86, 92, 104, 255)),
    )
    pic.tapered(tip, base, 0.45 * scale, 2.2 * scale, lambda _t, across: band(across, colors))
    dx, dy = base[0] - tip[0], base[1] - tip[1]
    length = math.hypot(dx, dy) or 1
    ux, uy = dx / length, dy / length
    px, py = -uy, ux
    guard_c = (tip[0] + ux * length * 0.82, tip[1] + uy * length * 0.82)
    pic.capsule(
        guard_c[0] - px * 4.2 * scale, guard_c[1] - py * 4.2 * scale,
        guard_c[0] + px * 4.2 * scale, guard_c[1] + py * 4.2 * scale,
        0.9 * scale, (210, 176, 92, 255),
    )
    pic.capsule(
        guard_c[0] + ux * 1.5 * scale, guard_c[1] + uy * 1.5 * scale,
        guard_c[0] + ux * 7 * scale, guard_c[1] + uy * 7 * scale,
        1.05 * scale, (128, 78, 40, 255),
    )
    pic.disc(guard_c[0] + ux * 8 * scale, guard_c[1] + uy * 8 * scale, 1.5 * scale, (214, 36, 58, 255))
    pic.disc(guard_c[0] - ux * length * 0.18, guard_c[1] - uy * length * 0.18, 2.1 * scale, (214, 36, 58, 255))
    pic.disc(guard_c[0] - ux * length * 0.2 - px * 0.4 * scale, guard_c[1] - uy * length * 0.2 - py * 0.4 * scale, 0.7 * scale, (255, 190, 196, 255))
    return pic.finish()


def draw_bow():
    pic = Picture()
    points = []
    for i in range(28):
        t = i / 27
        ny = t * 2 - 1
        x = 18 + 16 * (1 - ny * ny)
        y = 6 + t * 52
        points.append((x, y))
    for a, b in zip(points, points[1:]):
        mid = (a[1] + b[1]) / 2
        if 28 < mid < 36:
            color = (150, 96, 54, 255)
        elif int(mid / 4) % 2 == 0:
            color = (240, 96, 96, 255)
        else:
            color = (236, 236, 242, 255)
        pic.capsule(*a, *b, 1.7, color)
    pic.capsule(46, 8, 46, 56, 0.45, (236, 236, 242, 255))
    pic.disc(30, 32, 1.5, (72, 214, 240, 255))
    pic.disc(29.4, 31.4, 0.55, (230, 255, 255, 255))
    return pic.finish()


def draw_axe():
    pic = Picture()
    pic.capsule(32, 30, 42, 58, 1.7, (146, 92, 48, 255))
    pic.capsule(33, 30, 41, 58, 0.75, (196, 140, 82, 255))
    pic.disc(24, 16, 11, (255, 176, 210, 255))
    pic.disc(28, 20, 8.4, (240, 92, 156, 255))
    pic.disc(32, 24, 6.2, (0, 0, 0, 0))
    pic.capsule(16, 24, 30, 30, 1.15, (255, 214, 228, 255))
    pic.disc(22, 15, 2.3, (196, 16, 52, 255))
    pic.disc(21.2, 14.2, 0.75, (255, 186, 198, 255))
    return pic.finish()


def draw_gun():
    pic = Picture()
    pic.capsule(18, 20, 52, 20, 3.2, (54, 60, 70, 255))
    pic.capsule(18, 18.6, 50, 18.6, 1.1, (118, 128, 142, 255))
    pic.capsule(16, 24, 30, 36, 4.2, (72, 80, 92, 255))
    pic.capsule(22, 38, 18, 56, 2.6, (36, 38, 46, 255))
    pic.capsule(34, 20, 46, 20, 1.5, (42, 196, 232, 255))
    pic.disc(40, 20, 1.1, (230, 252, 255, 255))
    pic.disc(54, 20, 2.2, (210, 250, 255, 255))
    return pic.finish()


def draw_whistle():
    pic = Picture()
    pic.capsule(10, 32, 54, 32, 4.4, (150, 96, 48, 255))
    pic.capsule(12, 29.5, 50, 29.5, 1.5, (236, 196, 122, 255))
    pic.disc(8, 32, 3.2, (196, 142, 74, 255))
    pic.disc(6.5, 32, 1.3, (20, 12, 8, 255))
    for x in (20, 30, 40):
        pic.disc(x, 32, 1.5, (28, 16, 8, 255))
    pic.capsule(16, 32, 18, 32, 4.6, (232, 190, 84, 255))
    pic.capsule(48, 32, 50, 32, 4.6, (232, 190, 84, 255))
    return pic.finish()


def draw_fists():
    pic = Picture()
    for ox in (16, 36):
        pic.disc(ox + 6, 22, 8, (186, 186, 190, 255))
        pic.disc(ox + 4, 20, 3.2, (230, 230, 234, 255))
        pic.capsule(ox + 2, 28, ox + 4, 48, 3.4, (150, 150, 156, 255))
        pic.capsule(ox + 8, 28, ox + 10, 46, 2.8, (120, 120, 126, 255))
    return pic.finish()


def draw_chainsaw():
    pic = Picture()
    pic.capsule(14, 40, 30, 56, 3.2, (32, 32, 34, 255))
    pic.capsule(20, 18, 48, 34, 7, (242, 102, 18, 255))
    pic.capsule(22, 16, 46, 28, 2.2, (255, 154, 52, 255))
    pic.capsule(18, 34, 50, 40, 1.3, (176, 176, 178, 255))
    for i in range(7):
        pic.disc(20 + i * 4.2, 40, 1.5, (68, 68, 72, 255))
    return pic.finish()


def main():
    icons = {
        "lightning_sword.png": draw_lightning(),
        "thunder_dasher.png": draw_thunder(),
        "wooden_wrath.png": draw_wood(),
        "emerald_sword.png": draw_emerald(),
        "lifeleech_dagger.png": draw_dagger(),
        "homing_bow.png": draw_bow(),
        "friend_axe.png": draw_axe(),
        "energy_gun.png": draw_gun(),
        "companion_whistle.png": draw_whistle(),
        "rubber_fists.png": draw_fists(),
        "tree_capacitor.png": draw_chainsaw(),
    }
    for name, rows in icons.items():
        write_png(ITEMS / name, rows)
    write_png(MODELS / "lifeleech_dagger.png", draw_dagger(model=True))
    print("smoothed", len(icons) + 1)


if __name__ == "__main__":
    main()
