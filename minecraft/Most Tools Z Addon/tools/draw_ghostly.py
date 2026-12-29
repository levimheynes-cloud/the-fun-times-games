"""Draw the detailed Ghostly Armour icons, worn faces, and front-view preview."""

import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ITEMS = ROOT / "resource_pack" / "textures" / "items"
ARMOR = ROOT / "resource_pack" / "textures" / "models" / "armor"
PREVIEW = ROOT / "tools" / "ghostly_preview.png"

HI = (255, 255, 255, 248)
PALE = (236, 246, 255, 220)
MID = (214, 228, 242, 210)
SHADE = (186, 204, 224, 200)
DEEP = (150, 172, 198, 220)
VEIL = (236, 246, 255, 150)
GLOW = (210, 236, 255, 190)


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
    if color[3] == 0:
        return
    height = len(pixels)
    width = len(pixels[0])
    if 0 <= x < width and 0 <= y < height:
        pixels[y][x] = color


def fill(pixels, x, y, width, height, color):
    for yy in range(y, y + height):
        for xx in range(x, x + width):
            put(pixels, xx, yy, color)


def frame(pixels, x, y, width, height, color, thickness=2):
    fill(pixels, x, y, width, thickness, color)
    fill(pixels, x, y + height - thickness, width, thickness, color)
    fill(pixels, x, y, thickness, height, color)
    fill(pixels, x + width - thickness, y, thickness, height, color)


def plate(pixels, x, y, width, height):
    for yy in range(height):
        for xx in range(width):
            edge = xx < 2 or yy < 2 or xx >= width - 2 or yy >= height - 2
            if edge:
                color = HI if xx < 2 or yy < 2 else DEEP
            elif xx < width * 0.28:
                color = HI
            elif xx > width * 0.72:
                color = SHADE
            else:
                color = PALE if (xx + yy) % 7 else MID
            put(pixels, x + xx, y + yy, color)


def rivet(pixels, x, y):
    fill(pixels, x, y, 3, 3, DEEP)
    put(pixels, x + 1, y + 1, HI)


def worn_textures():
    layer = blank(256, 512)
    paint_helmet(layer)
    paint_chest(layer)
    paint_arm(layer)
    paint_boot(layer)
    legs = blank(256, 256)
    paint_leg(legs)
    write_png(ARMOR / "ghostly_1.png", layer)
    write_png(ARMOR / "ghostly_2.png", legs)


def paint_helmet(pixels):
    faces = ((0, 0), (48, 0), (96, 0), (144, 0), (192, 0), (192, 48))
    for origin in faces:
        plate(pixels, origin[0], origin[1], 48, 48)
    front_x, front_y = 0, 0
    fill(pixels, front_x + 8, front_y + 16, 32, 14, VEIL)
    frame(pixels, front_x + 7, front_y + 15, 34, 16, HI, 1)
    fill(pixels, front_x + 22, front_y + 15, 4, 22, MID)
    fill(pixels, front_x + 23, front_y + 16, 2, 8, GLOW)
    fill(pixels, front_x + 6, front_y + 8, 36, 4, HI)
    rivet(pixels, front_x + 10, front_y + 34)
    rivet(pixels, front_x + 35, front_y + 34)
    for origin in ((96, 0), (144, 0)):
        fill(pixels, origin[0] + 18, origin[1] + 18, 12, 16, VEIL)
        frame(pixels, origin[0] + 16, origin[1] + 16, 16, 20, HI, 1)
    fill(pixels, 192 + 20, 8, 8, 32, HI)
    fill(pixels, 192 + 8, 22, 32, 4, MID)


def paint_chest(pixels):
    plate(pixels, 0, 112, 64, 96)
    plate(pixels, 64, 112, 64, 96)
    plate(pixels, 128, 112, 32, 96)
    plate(pixels, 160, 112, 32, 96)
    plate(pixels, 192, 112, 64, 32)
    plate(pixels, 192, 144, 64, 32)
    fill(pixels, 0, 112, 64, 8, HI)
    fill(pixels, 30, 120, 4, 76, DEEP)
    fill(pixels, 31, 128, 2, 28, GLOW)
    frame(pixels, 8, 128, 20, 36, HI, 1)
    frame(pixels, 36, 128, 20, 36, HI, 1)
    fill(pixels, 14, 140, 8, 14, VEIL)
    fill(pixels, 42, 140, 8, 14, VEIL)
    rivet(pixels, 10, 126)
    rivet(pixels, 50, 126)
    rivet(pixels, 10, 156)
    rivet(pixels, 50, 156)
    fill(pixels, 8, 192, 48, 4, HI)
    for origin in (128, 160):
        fill(pixels, origin, 112, 32, 6, HI)
        fill(pixels, origin + 14, 140, 4, 48, DEEP)


def paint_arm(pixels):
    for origin in ((0, 224), (32, 224), (64, 224), (96, 224)):
        plate(pixels, origin[0], origin[1], 32, 96)
        fill(pixels, origin[0], origin[1], 32, 14, HI)
        fill(pixels, origin[0] + 4, origin[1] + 40, 24, 6, DEEP)
        fill(pixels, origin[0] + 6, origin[1] + 42, 20, 2, GLOW)
        fill(pixels, origin[0], origin[1] + 86, 32, 10, HI)
        rivet(pixels, origin[0] + 6, origin[1] + 18)
        rivet(pixels, origin[0] + 22, origin[1] + 18)
    plate(pixels, 128, 224, 32, 32)
    plate(pixels, 160, 224, 32, 32)
    fill(pixels, 128 + 12, 224 + 6, 8, 20, HI)


def paint_boot(pixels):
    for origin in ((0, 336), (32, 336), (64, 336), (96, 336)):
        plate(pixels, origin[0], origin[1], 32, 40)
        fill(pixels, origin[0], origin[1], 32, 6, HI)
        fill(pixels, origin[0] + 4, origin[1] + 14, 24, 4, DEEP)
        fill(pixels, origin[0], origin[1] + 30, 32, 10, MID)
        fill(pixels, origin[0] + 2, origin[1] + 34, 28, 3, DEEP)
        rivet(pixels, origin[0] + 6, origin[1] + 8)
        rivet(pixels, origin[0] + 22, origin[1] + 8)
    plate(pixels, 128, 336, 32, 32)
    plate(pixels, 160, 336, 32, 32)


def paint_leg(pixels):
    for origin in ((0, 0), (48, 0), (96, 0), (144, 0)):
        plate(pixels, origin[0], origin[1], 48, 96)
        fill(pixels, origin[0], origin[1], 48, 8, HI)
        fill(pixels, origin[0] + 8, origin[1] + 16, 32, 28, (255, 255, 255, 236))
        frame(pixels, origin[0] + 8, origin[1] + 16, 32, 28, HI, 1)
        fill(pixels, origin[0] + 6, origin[1] + 48, 36, 8, DEEP)
        fill(pixels, origin[0] + 20, origin[1] + 56, 8, 28, MID)
        rivet(pixels, origin[0] + 10, origin[1] + 12)
        rivet(pixels, origin[0] + 34, origin[1] + 12)
    plate(pixels, 192, 0, 48, 48)
    plate(pixels, 192, 48, 48, 48)


def icon(draw):
    pixels = blank(32, 32)
    draw(pixels)
    return pixels


def draw_helmet(pixels):
    for y in range(3, 22):
        inset = 0 if y > 7 else max(0, (8 - y) // 2)
        for x in range(6 + inset, 26 - inset):
            pixels[y][x] = HI if x < 12 or y < 7 else PALE if x < 22 else SHADE
    for y in range(11, 18):
        for x in range(10, 22):
            pixels[y][x] = VEIL
    for x in range(10, 22):
        pixels[10][x] = HI
        pixels[18][x] = HI
    for y in range(11, 18):
        pixels[y][10] = HI
        pixels[y][21] = HI
    for y in range(11, 20):
        pixels[y][15] = MID
        pixels[y][16] = GLOW
    for x in range(8, 24):
        pixels[20][x] = HI
        pixels[21][x] = DEEP
    rivet(pixels, 9, 19)
    rivet(pixels, 20, 19)


def draw_chest(pixels):
    for y, (x0, x1) in {
        2: (3, 29), 3: (3, 29), 4: (4, 28), 5: (6, 26),
        6: (7, 25), 7: (7, 25), 8: (7, 25), 9: (7, 25),
        10: (8, 24), 11: (8, 24), 12: (8, 24), 13: (8, 24),
        14: (9, 23), 15: (9, 23), 16: (10, 22), 17: (11, 21),
        18: (12, 20), 19: (13, 19),
    }.items():
        for x in range(x0, x1):
            pixels[y][x] = HI if y < 5 or x < x0 + 3 else PALE if x < 20 else SHADE
    for x in range(7, 25):
        pixels[5][x] = HI
    for y in range(6, 18):
        pixels[y][15] = DEEP
        pixels[y][16] = GLOW
    frame(pixels, 8, 8, 6, 7, HI, 1)
    frame(pixels, 18, 8, 6, 7, HI, 1)
    rivet(pixels, 8, 7)
    rivet(pixels, 20, 7)
    for x in range(10, 22):
        pixels[18][x] = HI


def draw_legs(pixels):
    for y in range(3, 28):
        for x in range(7, 14):
            pixels[y][x] = HI if x < 9 or y < 6 else PALE
        for x in range(18, 25):
            pixels[y][x] = PALE if x < 22 else SHADE
    for x in range(7, 25):
        pixels[3][x] = HI
        pixels[4][x] = HI
        pixels[5][x] = DEEP
    for x in range(8, 13):
        for y in range(8, 15):
            pixels[y][x] = (255, 255, 255, 240)
        pixels[14][x] = DEEP
        pixels[15][x] = DEEP
    for x in range(19, 24):
        for y in range(8, 15):
            pixels[y][x] = (255, 255, 255, 230)
        pixels[14][x] = DEEP
        pixels[15][x] = DEEP
    rivet(pixels, 8, 6)
    rivet(pixels, 20, 6)


def draw_boots(pixels):
    for y in range(10, 27):
        for x in range(4, 14):
            pixels[y][x] = HI if y < 14 or x < 6 else PALE
        for x in range(18, 28):
            pixels[y][x] = PALE if y < 14 or x < 21 else SHADE
    for x in range(4, 14):
        pixels[10][x] = HI
        pixels[16][x] = DEEP
        pixels[24][x] = MID
        pixels[25][x] = DEEP
        pixels[26][x] = DEEP
    for x in range(18, 28):
        pixels[10][x] = HI
        pixels[16][x] = DEEP
        pixels[24][x] = MID
        pixels[25][x] = DEEP
        pixels[26][x] = DEEP
    rivet(pixels, 6, 12)
    rivet(pixels, 20, 12)


def blend(dst, src):
    sr, sg, sb, sa = src
    if sa <= 0:
        return dst
    dr, dg, db, da = dst
    sa_f = sa / 255
    da_f = da / 255
    out_a = sa_f + da_f * (1 - sa_f)
    if out_a <= 0:
        return (0, 0, 0, 0)
    return (
        int((sr * sa_f + dr * da_f * (1 - sa_f)) / out_a),
        int((sg * sa_f + dg * da_f * (1 - sa_f)) / out_a),
        int((sb * sa_f + db * da_f * (1 - sa_f)) / out_a),
        int(out_a * 255),
    )


def over(pixels, x, y, color):
    if not (0 <= x < len(pixels[0]) and 0 <= y < len(pixels)):
        return
    pixels[y][x] = blend(pixels[y][x], color)


def preview():
    pixels = blank(64, 96)
    skin = (214, 164, 120, 255)
    skin_d = (176, 124, 86, 255)
    cloth = (64, 74, 112, 255)
    for y in range(10, 30):
        for x in range(20, 44):
            put(pixels, x, y, skin if x < 38 else skin_d)
    for y in range(16, 26):
        for x in range(26, 38):
            put(pixels, x, y, (186, 132, 96, 255))
    for y in range(32, 58):
        for x in range(20, 44):
            put(pixels, x, y, cloth)
        for x in range(8, 20):
            put(pixels, x, y, skin if y < 50 else cloth)
        for x in range(44, 56):
            put(pixels, x, y, skin_d if y < 50 else cloth)
    for y in range(58, 88):
        for x in range(20, 31):
            put(pixels, x, y, cloth)
        for x in range(33, 44):
            put(pixels, x, y, (48, 56, 90, 255))

    def cover(x0, x1, y0, y1, color):
        for y in range(y0, y1):
            for x in range(x0, x1):
                over(pixels, x, y, color)

    cover(18, 46, 6, 32, PALE)
    for y in range(8, 14):
        inset = 14 - y
        for x in range(18 + inset, 46 - inset):
            over(pixels, x, y, HI)
    for y in range(18, 28):
        for x in range(26, 38):
            over(pixels, x, y, VEIL)
    for x in range(25, 39):
        over(pixels, x, 17, HI)
        over(pixels, x, 28, HI)
    for y in range(18, 30):
        over(pixels, 31, y, MID)
        over(pixels, 32, y, GLOW)
    for x in range(20, 44):
        over(pixels, x, 30, HI)
    cover(18, 46, 32, 60, PALE)
    cover(8, 20, 32, 60, PALE)
    cover(44, 56, 32, 60, SHADE)
    for y in range(34, 56):
        over(pixels, 31, y, DEEP)
        over(pixels, 32, y, GLOW)
    for x in range(22, 30):
        for y in range(38, 48):
            over(pixels, x, y, VEIL)
        over(pixels, x, 38, HI)
        over(pixels, x, 47, HI)
    for x in range(34, 42):
        for y in range(38, 48):
            over(pixels, x, y, VEIL)
        over(pixels, x, 38, HI)
        over(pixels, x, 47, HI)
    for x in range(10, 18):
        over(pixels, x, 32, HI)
        over(pixels, x, 46, DEEP)
    for x in range(46, 54):
        over(pixels, x, 32, HI)
        over(pixels, x, 46, DEEP)
    cover(18, 32, 58, 90, PALE)
    cover(32, 46, 58, 90, SHADE)
    for x in range(18, 46):
        over(pixels, x, 58, HI)
        over(pixels, x, 72, DEEP)
    for y in range(82, 90):
        cover(16, 33, y, y + 1, HI if y < 85 else DEEP)
        cover(31, 48, y, y + 1, MID if y < 85 else DEEP)
    write_png(PREVIEW, pixels)


def main():
    worn_textures()
    write_png(ITEMS / "ghostly_helmet.png", icon(draw_helmet))
    write_png(ITEMS / "ghostly_chestplate.png", icon(draw_chest))
    write_png(ITEMS / "ghostly_leggings.png", icon(draw_legs))
    write_png(ITEMS / "ghostly_boots.png", icon(draw_boots))
    preview()
    print("drew ghostly")


if __name__ == "__main__":
    main()
