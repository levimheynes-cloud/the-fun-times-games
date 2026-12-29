"""Draw the Most Tools Z weapon icons and the held dagger texture."""

import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ITEMS = ROOT / "resource_pack" / "textures" / "items"
MODEL = ROOT / "resource_pack" / "textures" / "models" / "lifeleech_dagger.png"


class Canvas:
    def __init__(self, size=32):
        self.w = self.h = size
        self.px = [[(0, 0, 0, 0) for _ in range(size)] for _ in range(size)]

    def set(self, x, y, color):
        if 0 <= int(x) < self.w and 0 <= int(y) < self.h and color[3]:
            self.px[int(y)][int(x)] = color

    def get(self, x, y):
        if 0 <= int(x) < self.w and 0 <= int(y) < self.h:
            return self.px[int(y)][int(x)]
        return (0, 0, 0, 0)

    def outline(self, color):
        marks = []
        for y in range(self.h):
            for x in range(self.w):
                if self.px[y][x][3]:
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < self.w and 0 <= ny < self.h and self.px[ny][nx][3]:
                        marks.append((x, y))
                        break
        for x, y in marks:
            self.px[y][x] = color


def write_png(path, canvas):
    raw = bytearray()
    for row in canvas.px:
        raw.append(0)
        for pixel in row:
            raw.extend(pixel)
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    ihdr = struct.pack(">IIBBBBB", canvas.w, canvas.h, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    path.write_bytes(png)


def heart(c, x, y, fill, shine):
    dots = [
        (1, 0), (2, 0), (4, 0), (5, 0),
        (0, 1), (1, 1), (2, 1), (3, 1), (4, 1), (5, 1), (6, 1),
        (1, 2), (2, 2), (3, 2), (4, 2), (5, 2),
        (2, 3), (3, 3), (4, 3),
        (3, 4),
    ]
    for dx, dy in dots:
        c.set(x + dx, y + dy, fill)
    c.set(x + 1, y + 1, shine)
    c.set(x + 2, y + 1, shine)


def draw_lightning_sword():
    c = Canvas()
    edge = (255, 176, 150, 255)
    light = (214, 54, 58, 255)
    mid = (150, 18, 32, 255)
    dark = (96, 8, 20, 255)
    shade = (58, 4, 12, 255)
    bolt = (255, 230, 90, 255)
    bolt_core = (255, 252, 210, 255)
    gold = (232, 188, 78, 255)
    gold_d = (140, 96, 32, 255)
    grip = (92, 54, 30, 255)
    grip_d = (54, 30, 16, 255)
    wrap = (196, 48, 42, 255)
    pommel = (186, 22, 36, 255)

    def blade_pixel(i, k, color):
        c.set(27 - i + k, 2 + i + k, color)

    for i in range(18):
        if i == 0:
            ks = [0]
        elif i == 1:
            ks = [-1, 0, 1]
        elif i >= 16:
            ks = [-1, 0, 1, 2]
        else:
            ks = [-2, -1, 0, 1, 2]
        for k in ks:
            color = { -2: edge, -1: light, 0: mid, 1: dark, 2: shade }[k if k in (-2, -1, 0, 1, 2) else 2]
            if k == 2 and i < 16:
                color = shade
            blade_pixel(i, k, color)
        if 3 <= i <= 14:
            zig = [0, 0, 1, 1, 2, 1, 0, -1, -1, 0]
            z = zig[(i - 3) % len(zig)]
            blade_pixel(i, z, bolt_core if i % 2 == 0 else bolt)

    for k in range(-5, 6):
        c.set(11 + k, 18 + k, gold if abs(k) < 4 else gold_d)
        c.set(12 + k, 19 + k, gold_d)
    for i in range(18, 25):
        for k in (-1, 0, 1):
            color = wrap if i in (19, 21, 23) and k == 0 else (grip if k < 1 else grip_d)
            blade_pixel(i, k, color)
    for k in range(-2, 3):
        blade_pixel(25, k, pommel)
        blade_pixel(26, k, (120, 10, 22, 255) if abs(k) == 2 else pommel)
    c.set(27 - 26, 2 + 26, (255, 80, 90, 255))
    c.outline((24, 0, 6, 255))
    return c


def draw_dagger_icon():
    c = Canvas()
    edge = (244, 248, 255, 255)
    light = (198, 206, 218, 255)
    mid = (146, 154, 168, 255)
    dark = (86, 92, 104, 255)
    grip = (128, 78, 40, 255)
    grip_d = (74, 44, 24, 255)
    guard = (210, 176, 92, 255)
    guard_d = (120, 84, 36, 255)
    red = (214, 36, 58, 255)

    def pixel(i, k, color):
        c.set(25 - i + k, 4 + i + k, color)

    for i in range(13):
        ks = [0] if i == 0 else ([-1, 0, 1] if i < 3 else [-1, 0, 1, 2])
        for k in ks:
            pixel(i, k, { -1: edge, 0: light, 1: mid, 2: dark }.get(k, dark))
    heart(c, 12, 12, red, (255, 170, 180, 255))
    for k in range(-4, 5):
        pixel(13, k, guard if abs(k) < 3 else guard_d)
        c.set(25 - 13 + k, 5 + 13 + k, guard_d)
    for i in range(14, 20):
        for k in (0, 1):
            pixel(i, k, grip if i % 2 == 0 else grip_d)
    for k in (-1, 0, 1, 2):
        pixel(20, k, red)
    c.outline((18, 18, 24, 255))
    return c


def draw_bow():
    c = Canvas()
    red = (186, 32, 40, 255)
    red_l = (240, 96, 96, 255)
    red_d = (110, 14, 22, 255)
    white = (248, 248, 252, 255)
    white_d = (176, 184, 196, 255)
    white_s = (120, 128, 140, 255)
    grip = (86, 50, 30, 255)
    grip_l = (150, 96, 54, 255)
    string = (236, 236, 242, 255)
    gem = (72, 214, 240, 255)
    gem_l = (230, 255, 255, 255)

    spine = []
    for y in range(3, 30):
        ny = (y - 16) / 13
        x = int(round(16 - 10 * (1 - ny * ny)))
        spine.append((x, y))
    for x, y in spine:
        band = ((y // 2) % 2) == 0
        if 14 <= y <= 18:
            cols = [grip_l, grip, (48, 28, 16, 255)]
        elif band:
            cols = [red_l, red, red_d]
        else:
            cols = [white, white_d, white_s]
        for t, color in enumerate(cols):
            c.set(x + t, y, color)
        if y in (4, 28):
            c.set(x + 3, y, red_d)
            c.set(x + 4, y, red)
    for y in range(5, 28):
        c.set(24, y, string if y % 3 else (186, 190, 200, 255))
    c.set(24, 5, (255, 255, 255, 255))
    c.set(24, 27, (255, 255, 255, 255))
    c.set(13, 15, gem_l)
    c.set(14, 15, gem)
    c.set(13, 16, gem)
    c.set(14, 16, (20, 120, 150, 255))
    c.outline((32, 8, 12, 255))
    return c


def draw_whistle():
    c = Canvas()
    hi = (236, 196, 122, 255)
    light = (196, 142, 74, 255)
    mid = (150, 96, 48, 255)
    dark = (104, 62, 30, 255)
    shade = (62, 36, 18, 255)
    hole = (28, 16, 8, 255)
    hole_rim = (86, 48, 24, 255)
    brass = (232, 190, 84, 255)
    brass_d = (150, 104, 36, 255)
    mouth = (20, 12, 8, 255)

    for x in range(5, 29):
        for y, color in (
            (12, hi), (13, light), (14, light), (15, mid),
            (16, mid), (17, dark), (18, shade),
        ):
            if (x < 7 or x > 27) and y in (12, 18):
                continue
            grain = dark if (x + y) % 7 == 0 and y >= 15 else color
            c.set(x, y, grain)
    for y in (13, 14, 15, 16, 17):
        c.set(3, y, light if y < 15 else mid)
        c.set(4, y, hi if y == 13 else light)
    c.set(3, 14, mouth)
    c.set(3, 15, mouth)
    c.set(4, 14, (40, 22, 12, 255))
    for y in range(12, 19):
        c.set(8, y, brass if y < 15 else brass_d)
        c.set(26, y, brass if y < 15 else brass_d)
    for x in (11, 14, 17, 20, 23):
        c.set(x, 14, hole_rim)
        c.set(x + 1, 14, hole)
        c.set(x, 15, hole)
        c.set(x + 1, 15, hole)
        c.set(x + 1, 16, hole_rim)
    for y in (13, 14, 15, 16, 17):
        c.set(28, y, dark if y > 15 else mid)
        c.set(29, y, shade)
    c.set(27, 13, hi)
    c.outline((36, 18, 8, 255))
    return c


def draw_axe():
    c = Canvas()
    shine = (255, 214, 228, 255)
    light = (255, 150, 196, 255)
    mid = (240, 92, 156, 255)
    dark = (186, 48, 112, 255)
    shade = (120, 24, 70, 255)
    wood = (146, 92, 48, 255)
    wood_l = (196, 140, 82, 255)
    wood_d = (86, 50, 26, 255)
    wrap = (120, 36, 72, 255)
    heart_c = (196, 16, 52, 255)
    heart_s = (255, 186, 198, 255)

    profile = {
        3: (9, 15),
        4: (6, 17),
        5: (4, 18),
        6: (3, 18),
        7: (3, 17),
        8: (4, 16),
        9: (6, 15),
        10: (8, 14),
        11: (10, 14),
        12: (12, 14),
    }
    for y, (x0, x1) in profile.items():
        for x in range(x0, x1):
            t = (x - x0) / max(1, x1 - x0 - 1)
            if t < 0.18:
                color = shine
            elif t < 0.45:
                color = light
            elif t < 0.72:
                color = mid
            elif t < 0.9:
                color = dark
            else:
                color = shade
            c.set(x, y, color)
    heart(c, 7, 5, heart_c, heart_s)
    for i in range(16):
        x = 14 + (i // 2)
        y = 12 + i
        c.set(x, y, wood_l)
        c.set(x + 1, y, wood)
        c.set(x + 2, y, wood_d)
        if i in (4, 5, 9, 10):
            c.set(x + 1, y, wrap)
    for y in range(11, 15):
        c.set(13, y, shine)
        c.set(14, y, light)
    c.outline((70, 10, 36, 255))
    return c


def draw_gun():
    c = Canvas()
    steel = (54, 60, 70, 255)
    steel_l = (118, 128, 142, 255)
    steel_d = (28, 32, 38, 255)
    panel = (72, 80, 92, 255)
    energy = (42, 196, 232, 255)
    energy_l = (210, 250, 255, 255)
    energy_d = (10, 110, 150, 255)
    grip = (36, 38, 46, 255)
    grip_l = (78, 84, 96, 255)

    for x in range(8, 29):
        c.set(x, 9, steel_d)
        c.set(x, 10, steel_l)
    for y in (11, 12, 13, 14, 15):
        for x in range(13, 28):
            c.set(x, y, steel_l if y == 11 else steel if y < 15 else steel_d)
    for x in range(16, 24):
        c.set(x, 12, energy_l if 18 <= x <= 20 else energy)
        c.set(x, 13, energy if 18 <= x <= 20 else energy_d)
    c.set(19, 12, (255, 255, 255, 255))
    for y in range(11, 16):
        c.set(27, y, energy_l)
        c.set(28, y, (255, 255, 255, 255) if y in (12, 13) else energy)
        c.set(29, y, energy_l if y in (12, 13, 14) else energy)
    for y in range(11, 19):
        for x in range(6, 15):
            c.set(x, y, steel_l if y == 11 else panel if y == 16 else steel)
    for x in range(7, 14):
        c.set(x, 16, energy_d)
    c.set(8, 14, steel_l)
    c.set(11, 14, steel_d)
    for i in range(10):
        x = 7 + i // 3
        y = 18 + i
        for k in range(5):
            c.set(x + k, y, grip_l if k == 0 else grip)
        if i in (2, 5, 8):
            c.set(x + 2, y, steel_l)
    for x, y in ((14, 17), (15, 18), (15, 19), (14, 20), (13, 20)):
        c.set(x, y, steel_d)
    c.set(15, 18, steel_l)
    c.outline((8, 10, 14, 255))
    return c


def draw_dagger_model():
    c = Canvas()
    edge = (236, 242, 250, 255)
    light = (190, 198, 210, 255)
    mid = (132, 140, 154, 255)
    dark = (78, 84, 96, 255)
    guard = (214, 178, 96, 255)
    guard_d = (122, 86, 38, 255)
    grip = (132, 82, 44, 255)
    grip_d = (70, 42, 24, 255)
    red = (210, 34, 56, 255)
    red_d = (120, 12, 28, 255)

    for y in range(1, 20):
        half = 1 if y < 3 else 2 if y < 6 else 4
        for x in range(16 - half, 16 + half):
            dist = abs(x - 15.5)
            if dist > half - 1.2:
                color = edge if x < 16 else dark
            elif dist > 1.2:
                color = light if x < 16 else mid
            else:
                color = mid
            c.set(x, y, color)
    for x in range(16, 20):
        c.set(x, 8, red)
        c.set(x, 9, red)
    c.set(17, 8, (255, 180, 188, 255))
    for x in range(8, 24):
        c.set(x, 20, guard)
        c.set(x, 21, guard_d)
    for y in range(22, 28):
        for x in range(14, 18):
            c.set(x, y, grip if (y % 2 == 0 or x == 14) else grip_d)
    for y in (28, 29):
        for x in range(13, 19):
            c.set(x, y, red if y == 28 else red_d)
    c.set(14, 28, (255, 160, 170, 255))
    c.set(31, 31, (110, 116, 128, 255))
    return c


def draw_wooden_wrath():
    c = Canvas()
    edge = (236, 214, 164, 255)
    light = (214, 176, 112, 255)
    mid = (176, 128, 72, 255)
    dark = (130, 88, 46, 255)
    shade = (92, 58, 30, 255)
    grip = (110, 68, 36, 255)
    grip_d = (68, 40, 22, 255)
    guard = (206, 164, 96, 255)
    guard_d = (128, 86, 44, 255)
    glint = (186, 110, 255, 255)
    glint2 = (120, 230, 255, 255)
    shine = (255, 248, 255, 255)

    def blade_pixel(i, k, color):
        c.set(27 - i + k, 2 + i + k, color)

    for i in range(18):
        if i == 0:
            ks = [0]
        elif i == 1:
            ks = [-1, 0, 1]
        elif i >= 16:
            ks = [-1, 0, 1, 2]
        else:
            ks = [-2, -1, 0, 1, 2]
        for k in ks:
            color = {-2: edge, -1: light, 0: mid, 1: dark, 2: shade}.get(k, shade)
            blade_pixel(i, k, color)
        if 3 <= i <= 15:
            zig = [0, 0, -1, -1, 0, 1, 1, 0]
            spark = shine if i % 4 == 0 else (glint if i % 2 == 0 else glint2)
            blade_pixel(i, zig[(i - 3) % len(zig)], spark)

    for k in range(-5, 6):
        c.set(11 + k, 18 + k, guard if abs(k) < 4 else guard_d)
        c.set(12 + k, 19 + k, guard_d)
    for i in range(18, 25):
        for k in (-1, 0, 1):
            color = grip if k < 1 else grip_d
            blade_pixel(i, k, color)
    for k in range(-2, 3):
        blade_pixel(25, k, guard)
        blade_pixel(26, k, guard_d if abs(k) == 2 else guard)
    c.outline((48, 28, 14, 255))
    return c


def draw_thunder_dasher():
    c = Canvas()
    edge = (186, 186, 198, 255)
    light = (108, 104, 120, 255)
    mid = (58, 52, 68, 255)
    dark = (32, 28, 38, 255)
    shade = (14, 12, 18, 255)
    core = (255, 252, 220, 255)
    bolt = (255, 228, 64, 255)
    glow = (110, 196, 255, 255)
    guard = (78, 36, 48, 255)
    guard_d = (42, 18, 28, 255)
    grip = (24, 20, 28, 255)
    grip_d = (12, 10, 16, 255)
    wrap = (255, 236, 120, 255)

    def blade_pixel(i, k, color):
        c.set(27 - i + k, 2 + i + k, color)

    for i in range(18):
        if i == 0:
            ks = [0]
        elif i == 1:
            ks = [-1, 0, 1]
        elif i >= 16:
            ks = [-1, 0, 1, 2]
        else:
            ks = [-2, -1, 0, 1, 2]
        for k in ks:
            blade_pixel(i, k, {-2: edge, -1: light, 0: mid, 1: dark, 2: shade}.get(k, shade))
        if 2 <= i <= 15:
            zig = [1, 1, 0, -1, -1, 0]
            k = zig[(i - 2) % len(zig)]
            blade_pixel(i, k, core if i % 2 == 0 else bolt)
            blade_pixel(i, k + 1, glow)
        if i in (4, 9, 13):
            blade_pixel(i, -4, bolt)
            blade_pixel(i, -5, core)
            blade_pixel(i + 1, -4, glow)

    for k in range(-5, 6):
        c.set(11 + k, 18 + k, guard if abs(k) < 4 else guard_d)
        c.set(12 + k, 19 + k, guard_d)
    blade_pixel(18, 0, core)
    blade_pixel(18, 1, bolt)
    for i in range(18, 25):
        for k in (-1, 0, 1):
            color = wrap if i in (20, 22) and k == 0 else (grip if k < 1 else grip_d)
            blade_pixel(i, k, color)
    for k in range(-2, 3):
        blade_pixel(25, k, guard)
        blade_pixel(26, k, guard_d if abs(k) == 2 else guard)
    c.outline((8, 6, 12, 255))
    return c


def main():
    write_png(ITEMS / "lightning_sword.png", draw_lightning_sword())
    write_png(ITEMS / "thunder_dasher.png", draw_thunder_dasher())
    write_png(ITEMS / "wooden_wrath.png", draw_wooden_wrath())
    write_png(ITEMS / "lifeleech_dagger.png", draw_dagger_icon())
    write_png(ITEMS / "homing_bow.png", draw_bow())
    write_png(ITEMS / "companion_whistle.png", draw_whistle())
    write_png(ITEMS / "friend_axe.png", draw_axe())
    write_png(ITEMS / "energy_gun.png", draw_gun())
    write_png(MODEL, draw_dagger_model())
    print("drew weapons")


if __name__ == "__main__":
    main()
