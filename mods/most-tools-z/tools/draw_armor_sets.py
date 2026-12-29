"""Paint detailed Speedster and Blaze armour on the shared high-resolution layout."""

import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ITEMS = ROOT / "resource_pack" / "textures" / "items"
ARMOR = ROOT / "resource_pack" / "textures" / "models" / "armor"
TOOLS = ROOT / "tools"

SPEEDSTER = {
    "hi": (236, 78, 72, 255),
    "mid": (176, 28, 40, 255),
    "shade": (112, 12, 24, 255),
    "deep": (64, 6, 14, 255),
    "mark": (255, 214, 64, 255),
    "core": (255, 248, 196, 255),
    "visor": (36, 6, 10, 255),
}
BLAZE = {
    "hi": (214, 132, 58, 255),
    "mid": (150, 74, 28, 255),
    "shade": (102, 48, 18, 255),
    "deep": (58, 26, 10, 255),
    "mark": (255, 112, 28, 255),
    "core": (255, 214, 80, 255),
    "visor": (42, 16, 8, 255),
}


def write_png(path, pixels):
    height = len(pixels)
    width = len(pixels[0])
    raw = bytearray()
    for row in pixels:
        raw.append(0)
        for pixel in row:
            raw.extend(pixel)

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png)


def blank(width, height):
    return [[(0, 0, 0, 0) for _ in range(width)] for _ in range(height)]


def put(pixels, x, y, color):
    if 0 <= x < len(pixels[0]) and 0 <= y < len(pixels):
        pixels[y][x] = color


def fill(pixels, x, y, width, height, color):
    for yy in range(y, y + height):
        for xx in range(x, x + width):
            put(pixels, xx, yy, color)


def frame(pixels, x, y, width, height, color, thickness=1):
    fill(pixels, x, y, width, thickness, color)
    fill(pixels, x, y + height - thickness, width, thickness, color)
    fill(pixels, x, y, thickness, height, color)
    fill(pixels, x + width - thickness, y, thickness, height, color)


def plate(pixels, x, y, width, height, pal):
    for yy in range(height):
        for xx in range(width):
            edge = xx < 2 or yy < 2 or xx >= width - 2 or yy >= height - 2
            if edge:
                color = pal["hi"] if xx < 2 or yy < 2 else pal["deep"]
            elif xx < width * 0.3:
                color = pal["hi"]
            elif xx > width * 0.72:
                color = pal["shade"]
            else:
                color = pal["mid"]
            put(pixels, x + xx, y + yy, color)


def rivet(pixels, x, y, pal):
    fill(pixels, x, y, 3, 3, pal["deep"])
    put(pixels, x + 1, y + 1, pal["core"])


def bolt(pixels, x, y, height, pal):
    zig = [0, 0, 1, 2, 2, 1, 0, -1, -2, -2, -1, 0]
    for i in range(height):
        shift = zig[i % len(zig)]
        put(pixels, x + shift, y + i, pal["mark"])
        put(pixels, x + shift + 1, y + i, pal["core"])


def flames(pixels, x, y, width, height, pal):
    tongues = max(2, width // 14)
    for index in range(tongues):
        cx = x + 6 + index * ((width - 10) // tongues)
        tongue = 8 + (index % 3) * 6
        for step in range(tongue):
            half = 1 if step > tongue * 0.6 else 2
            color = pal["core"] if step > tongue * 0.55 else pal["mark"]
            for dx in range(-half, half + 1):
                put(pixels, cx + dx, y + height - 8 - step, color)


def motif(pixels, x, y, width, height, pal, kind):
    if kind == "plain":
        return
    if kind == "bolt":
        bolt(pixels, x + width // 2 - 1, y + 4, height - 8, pal)
    else:
        flames(pixels, x, y, width, height, pal)


def paint_layer(pal, kind):
    pixels = blank(256, 512)
    for origin in ((0, 0), (48, 0), (96, 0), (144, 0), (192, 0), (192, 48)):
        plate(pixels, origin[0], origin[1], 48, 48, pal)
    fill(pixels, 8, 16, 32, 14, pal["visor"])
    frame(pixels, 7, 15, 34, 16, pal["mark"], 1)
    fill(pixels, 22, 15, 4, 22, pal["hi"])
    fill(pixels, 6, 8, 36, 4, pal["core"])
    rivet(pixels, 10, 34, pal)
    rivet(pixels, 35, 34, pal)
    motif(pixels, 0, 0, 48, 48, pal, kind)
    for origin in (96, 144):
        fill(pixels, origin + 16, 18, 16, 16, pal["visor"])
        frame(pixels, origin + 14, 16, 20, 20, pal["mark"], 1)
    fill(pixels, 212, 8, 8, 32, pal["mark"])

    for origin, size in (
        ((0, 112), (64, 96)),
        ((64, 112), (64, 96)),
        ((128, 112), (32, 96)),
        ((160, 112), (32, 96)),
        ((192, 112), (64, 32)),
        ((192, 144), (64, 32)),
    ):
        plate(pixels, origin[0], origin[1], size[0], size[1], pal)
    fill(pixels, 0, 112, 64, 8, pal["hi"])
    fill(pixels, 30, 120, 4, 76, pal["deep"])
    frame(pixels, 8, 128, 20, 36, pal["mark"], 1)
    frame(pixels, 36, 128, 20, 36, pal["mark"], 1)
    rivet(pixels, 10, 126, pal)
    rivet(pixels, 50, 126, pal)
    rivet(pixels, 10, 156, pal)
    rivet(pixels, 50, 156, pal)
    fill(pixels, 8, 192, 48, 4, pal["mark"])
    motif(pixels, 0, 112, 64, 96, pal, kind)
    for origin in (128, 160):
        fill(pixels, origin, 112, 32, 6, pal["hi"])
        fill(pixels, origin + 14, 140, 4, 48, pal["mark"])

    for origin in ((0, 224), (32, 224), (64, 224), (96, 224)):
        plate(pixels, origin[0], origin[1], 32, 96, pal)
        fill(pixels, origin[0], origin[1], 32, 14, pal["hi"])
        fill(pixels, origin[0] + 4, origin[1] + 40, 24, 6, pal["mark"])
        fill(pixels, origin[0], origin[1] + 86, 32, 10, pal["core"])
        rivet(pixels, origin[0] + 6, origin[1] + 18, pal)
        rivet(pixels, origin[0] + 22, origin[1] + 18, pal)
        motif(pixels, origin[0], origin[1], 32, 96, pal, kind)
    plate(pixels, 128, 224, 32, 32, pal)
    plate(pixels, 160, 224, 32, 32, pal)

    for origin in ((0, 336), (32, 336), (64, 336), (96, 336)):
        plate(pixels, origin[0], origin[1], 32, 40, pal)
        fill(pixels, origin[0], origin[1], 32, 6, pal["core"])
        fill(pixels, origin[0] + 4, origin[1] + 14, 24, 4, pal["mark"])
        fill(pixels, origin[0], origin[1] + 30, 32, 10, pal["deep"])
        rivet(pixels, origin[0] + 6, origin[1] + 8, pal)
        rivet(pixels, origin[0] + 22, origin[1] + 8, pal)
        motif(pixels, origin[0], origin[1], 32, 40, pal, kind)
    plate(pixels, 128, 336, 32, 32, pal)
    plate(pixels, 160, 336, 32, 32, pal)
    return pixels


def paint_legs(pal, kind):
    pixels = blank(256, 256)
    for origin in ((0, 0), (48, 0), (96, 0), (144, 0)):
        plate(pixels, origin[0], origin[1], 48, 96, pal)
        fill(pixels, origin[0], origin[1], 48, 8, pal["hi"])
        frame(pixels, origin[0] + 8, origin[1] + 16, 32, 28, pal["mark"], 1)
        fill(pixels, origin[0] + 6, origin[1] + 48, 36, 8, pal["core"])
        fill(pixels, origin[0] + 20, origin[1] + 58, 8, 28, pal["mark"])
        rivet(pixels, origin[0] + 10, origin[1] + 12, pal)
        rivet(pixels, origin[0] + 34, origin[1] + 12, pal)
        motif(pixels, origin[0], origin[1], 48, 96, pal, kind)
    plate(pixels, 192, 0, 48, 48, pal)
    plate(pixels, 192, 48, 48, 48, pal)
    return pixels


def icon_helmet(pal, kind):
    pixels = blank(32, 32)
    for y in range(3, 22):
        inset = 0 if y > 7 else max(0, (8 - y) // 2)
        for x in range(6 + inset, 26 - inset):
            pixels[y][x] = pal["hi"] if x < 12 or y < 7 else pal["mid"] if x < 22 else pal["shade"]
    for y in range(11, 18):
        for x in range(10, 22):
            pixels[y][x] = pal["visor"]
    frame(pixels, 10, 10, 12, 9, pal["mark"], 1)
    for y in range(11, 21):
        pixels[y][15] = pal["mark"]
        pixels[y][16] = pal["core"]
    for x in range(8, 24):
        pixels[20][x] = pal["core"]
        pixels[21][x] = pal["deep"]
    if kind == "flame":
        flames(pixels, 8, 4, 16, 12, pal)
    rivet(pixels, 9, 19, pal)
    rivet(pixels, 20, 19, pal)
    return pixels


def icon_chest(pal, kind):
    pixels = blank(32, 32)
    rows = {
        2: (3, 29), 3: (3, 29), 4: (4, 28), 5: (6, 26),
        6: (7, 25), 7: (7, 25), 8: (7, 25), 9: (7, 25),
        10: (8, 24), 11: (8, 24), 12: (8, 24), 13: (8, 24),
        14: (9, 23), 15: (9, 23), 16: (10, 22), 17: (11, 21),
        18: (12, 20), 19: (13, 19),
    }
    for y, (x0, x1) in rows.items():
        for x in range(x0, x1):
            pixels[y][x] = pal["hi"] if y < 5 or x < x0 + 3 else pal["mid"] if x < 20 else pal["shade"]
    for x in range(7, 25):
        pixels[5][x] = pal["core"]
    frame(pixels, 8, 8, 6, 7, pal["mark"], 1)
    frame(pixels, 18, 8, 6, 7, pal["mark"], 1)
    motif(pixels, 6, 6, 20, 14, pal, kind)
    rivet(pixels, 8, 7, pal)
    rivet(pixels, 20, 7, pal)
    return pixels


def icon_legs(pal, kind):
    pixels = blank(32, 32)
    for y in range(3, 28):
        for x in range(7, 14):
            pixels[y][x] = pal["hi"] if x < 9 or y < 6 else pal["mid"]
        for x in range(18, 25):
            pixels[y][x] = pal["mid"] if x < 22 else pal["shade"]
    for x in range(7, 25):
        pixels[3][x] = pal["core"]
        pixels[4][x] = pal["hi"]
        pixels[14][x] = pal["mark"] if 8 <= x <= 13 or 19 <= x <= 24 else pixels[14][x]
    motif(pixels, 8, 6, 6, 18, pal, kind)
    motif(pixels, 18, 6, 6, 18, pal, kind)
    rivet(pixels, 8, 6, pal)
    rivet(pixels, 20, 6, pal)
    return pixels


def icon_boots(pal, kind):
    pixels = blank(32, 32)
    for y in range(10, 27):
        for x in range(4, 14):
            pixels[y][x] = pal["hi"] if y < 14 or x < 6 else pal["mid"]
        for x in range(18, 28):
            pixels[y][x] = pal["mid"] if y < 14 or x < 21 else pal["shade"]
    for x0 in (4, 18):
        for x in range(x0, x0 + 10):
            pixels[10][x] = pal["core"]
            pixels[16][x] = pal["mark"]
            pixels[25][x] = pal["deep"]
            pixels[26][x] = pal["deep"]
    motif(pixels, 4, 12, 10, 12, pal, kind)
    motif(pixels, 18, 12, 10, 12, pal, kind)
    rivet(pixels, 6, 12, pal)
    rivet(pixels, 20, 12, pal)
    return pixels


def preview(pal, kind):
    pixels = blank(64, 96)
    under = (214, 164, 120, 255)
    under_d = (168, 116, 78, 255)
    cloth = pal["deep"]
    for y in range(10, 30):
        for x in range(20, 44):
            put(pixels, x, y, under if x < 38 else under_d)
    for y in range(32, 58):
        for x in range(20, 44):
            put(pixels, x, y, cloth)
        for x in range(8, 20):
            put(pixels, x, y, under if y < 50 else cloth)
        for x in range(44, 56):
            put(pixels, x, y, under_d if y < 50 else cloth)
    for y in range(58, 88):
        for x in range(20, 31):
            put(pixels, x, y, cloth)
        for x in range(33, 44):
            put(pixels, x, y, pal["shade"])

    def cover(x0, x1, y0, y1, color):
        for y in range(y0, y1):
            for x in range(x0, x1):
                put(pixels, x, y, color)

    cover(18, 46, 6, 32, pal["mid"])
    cover(20, 44, 8, 14, pal["hi"])
    cover(26, 38, 18, 28, pal["visor"])
    frame(pixels, 25, 17, 14, 12, pal["mark"], 1)
    for x in range(20, 44):
        put(pixels, x, 30, pal["core"])
    cover(18, 46, 32, 60, pal["mid"])
    cover(8, 20, 32, 60, pal["hi"])
    cover(44, 56, 32, 60, pal["shade"])
    frame(pixels, 22, 38, 8, 10, pal["mark"], 1)
    frame(pixels, 34, 38, 8, 10, pal["mark"], 1)
    for x in range(10, 18):
        put(pixels, x, 46, pal["mark"])
    for x in range(46, 54):
        put(pixels, x, 46, pal["mark"])
    motif(pixels, 22, 34, 20, 22, pal, kind)
    cover(18, 32, 58, 90, pal["mid"])
    cover(32, 46, 58, 90, pal["shade"])
    for x in range(18, 46):
        put(pixels, x, 58, pal["core"])
        put(pixels, x, 72, pal["mark"])
    cover(16, 33, 82, 90, pal["hi"])
    cover(31, 48, 82, 90, pal["deep"])
    motif(pixels, 20, 60, 10, 20, pal, kind)
    motif(pixels, 34, 60, 10, 20, pal, kind)
    return pixels


def save_set(name, pal, kind):
    write_png(ARMOR / f"{name}_1.png", paint_layer(pal, kind))
    write_png(ARMOR / f"{name}_2.png", paint_legs(pal, kind))
    write_png(ITEMS / f"{name}_helmet.png", icon_helmet(pal, kind))
    write_png(ITEMS / f"{name}_chestplate.png", icon_chest(pal, kind))
    write_png(ITEMS / f"{name}_leggings.png", icon_legs(pal, kind))
    write_png(ITEMS / f"{name}_boots.png", icon_boots(pal, kind))
    write_png(TOOLS / f"{name}_preview.png", preview(pal, kind))


def main():
    save_set("speedster", SPEEDSTER, "bolt")
    save_set("blaze", BLAZE, "flame")
    print("drew armour sets")


if __name__ == "__main__":
    main()
