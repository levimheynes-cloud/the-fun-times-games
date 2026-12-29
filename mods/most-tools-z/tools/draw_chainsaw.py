"""Build a 3D Tree Capacitor that matches the chainsaw picture."""

import json
import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ITEMS = ROOT / "resource_pack" / "textures" / "items"
MODELS = ROOT / "resource_pack" / "textures" / "models"
GEO = ROOT / "resource_pack" / "models" / "entity"
TOOLS = ROOT / "tools"

ORANGE = (242, 102, 18, 255)
ORANGE_L = (255, 154, 52, 255)
ORANGE_D = (188, 64, 10, 255)
BLACK = (32, 32, 34, 255)
BLACK_D = (16, 16, 18, 255)
GRAY = (176, 176, 178, 255)
GRAY_L = (214, 214, 216, 255)
GRAY_D = (118, 118, 122, 255)
TOOTH = (68, 68, 72, 255)

SWATCH = {
    "orange": (0, 0),
    "orange_l": (1, 0),
    "orange_d": (2, 0),
    "black": (3, 0),
    "black_d": (4, 0),
    "gray": (5, 0),
    "gray_l": (6, 0),
    "gray_d": (7, 0),
    "tooth": (8, 0),
}
COLORS = {
    "orange": ORANGE,
    "orange_l": ORANGE_L,
    "orange_d": ORANGE_D,
    "black": BLACK,
    "black_d": BLACK_D,
    "gray": GRAY,
    "gray_l": GRAY_L,
    "gray_d": GRAY_D,
    "tooth": TOOTH,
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


def blank(width, height, color=(0, 0, 0, 0)):
    return [[color for _ in range(width)] for _ in range(height)]


def swatch_uv(name):
    u, v = SWATCH[name]
    return {"uv": [u, v], "uv_size": [1, 1]}


def cube(origin, size, color):
    uv = {face: swatch_uv(color) for face in ("north", "south", "east", "west", "up", "down")}
    uv["up"] = swatch_uv("orange_l" if color == "orange" else "gray_l" if color == "gray" else color)
    uv["down"] = swatch_uv("orange_d" if color == "orange" else "gray_d" if color == "gray" else "black_d" if color == "black" else color)
    return {"origin": origin, "size": size, "uv": uv, "color": color}


def parts():
    boxes = []
    # Rear handle loop.
    boxes.append(cube([-2, 1, -1], [2, 8, 2], "black"))
    boxes.append(cube([0, 7, -1], [4, 2, 2], "black"))
    boxes.append(cube([0, 1, -1], [4, 2, 2], "black"))
    # Orange engine.
    boxes.append(cube([3, 2, -2.6], [12, 8, 5.2], "orange"))
    boxes.append(cube([5, 9.6, -1.6], [6, 1.2, 3.2], "black"))
    # Side vents and pull start, on the face the picture shows.
    for step in range(3):
        boxes.append(cube([5.2, 3.5 + step * 1.8, 2.5], [4.4, 0.8, 0.5], "black"))
    boxes.append(cube([10.4, 4.0, 2.55], [3.2, 3.2, 0.7], "black"))
    boxes.append(cube([11.1, 4.7, 2.9], [1.8, 1.8, 0.5], "orange_d"))
    # Top handle.
    boxes.append(cube([4.2, 9, -1], [1.6, 6, 2], "black"))
    boxes.append(cube([11.2, 9, -1], [1.6, 6, 2], "black"))
    boxes.append(cube([4.2, 14.2, -1], [8.6, 1.6, 2], "black"))
    # Front housing.
    boxes.append(cube([14.4, 2.2, -2.3], [3.6, 7.6, 4.6], "black"))
    # Guide bar and teeth.
    boxes.append(cube([17.6, 3.6, -0.7], [16, 4.4, 1.4], "gray"))
    for index in range(10):
        x = 18.2 + index * 1.5
        boxes.append(cube([x, 7.6, -0.9], [0.8, 1.3, 1.8], "tooth"))
        boxes.append(cube([x, 2.6, -0.9], [0.8, 1.3, 1.8], "tooth"))
    boxes.append(cube([33.2, 3.8, -0.9], [1.4, 4, 1.8], "tooth"))
    return boxes


def palette():
    pixels = blank(16, 16)
    for name, (u, v) in SWATCH.items():
        pixels[v][u] = COLORS[name]
    return pixels


def geometry(boxes):
    # Fit the saw in one block so the inventory camera can see all of it.
    scale = 0.42
    pivot = (2, 4, 0)
    cubes = []
    for box in boxes:
        origin = [round(pivot[i] + (box["origin"][i] - pivot[i]) * scale, 3) for i in range(3)]
        size = [round(value * scale, 3) for value in box["size"]]
        cubes.append({
            "origin": origin,
            "size": size,
            "uv": box["uv"],
        })
    return {
        "format_version": "1.16.0",
        "minecraft:geometry": [
            {
                "description": {
                    "identifier": "geometry.mosttoolsz.tree_capacitor",
                    "texture_width": 16,
                    "texture_height": 16,
                    "visible_bounds_width": 3,
                    "visible_bounds_height": 2,
                    "visible_bounds_offset": [0.5, 0.37, 0],
                },
                "bones": [
                    {
                        "name": "chainsaw",
                        "pivot": [2, 4, 0],
                        "cubes": cubes,
                    }
                ],
            }
        ],
    }


def render(boxes, width, height, background):
    pixels = blank(width, height, background)
    depth = [[-999] * width for _ in range(height)]
    yaw = 0.42
    pitch = 0.2
    shades = {"up": 1.12, "north": 0.78, "south": 0.66, "east": 0.95, "west": 0.58, "down": 0.48}

    def orient(point):
        x, y, z = point
        x -= 16
        y -= 6
        cos = math.cos(yaw)
        sin = math.sin(yaw)
        x, z = x * cos - z * sin, x * sin + z * cos
        cos = math.cos(pitch)
        sin = math.sin(pitch)
        y, z = y * cos - z * sin, y * sin + z * cos
        return x, y, z

    quads = []
    for box in boxes:
        x0, y0, z0 = box["origin"]
        w, h, d = box["size"]
        color = COLORS[box["color"]]
        corners = {
            "north": [(x0, y0, z0), (x0 + w, y0, z0), (x0 + w, y0 + h, z0), (x0, y0 + h, z0)],
            "south": [(x0 + w, y0, z0 + d), (x0, y0, z0 + d), (x0, y0 + h, z0 + d), (x0 + w, y0 + h, z0 + d)],
            "west": [(x0, y0, z0 + d), (x0, y0, z0), (x0, y0 + h, z0), (x0, y0 + h, z0 + d)],
            "east": [(x0 + w, y0, z0), (x0 + w, y0, z0 + d), (x0 + w, y0 + h, z0 + d), (x0 + w, y0 + h, z0)],
            "up": [(x0, y0 + h, z0), (x0 + w, y0 + h, z0), (x0 + w, y0 + h, z0 + d), (x0, y0 + h, z0 + d)],
            "down": [(x0, y0, z0 + d), (x0 + w, y0, z0 + d), (x0 + w, y0, z0), (x0, y0, z0)],
        }
        for name, quad in corners.items():
            shade = shades[name]
            shaded = tuple(min(255, int(color[channel] * shade)) for channel in range(3)) + (255,)
            quads.append(([orient(point) for point in quad], shaded))

    xs = [point[0] for quad, _color in quads for point in quad]
    ys = [point[1] for quad, _color in quads for point in quad]
    span_x = max(xs) - min(xs) or 1
    span_y = max(ys) - min(ys) or 1
    scale = min(width * 0.86 / span_x, height * 0.72 / span_y)
    center_x = (min(xs) + max(xs)) / 2
    center_y = (min(ys) + max(ys)) / 2

    def project(point):
        x, y, z = point
        return (width * 0.5 + (x - center_x) * scale, height * 0.56 - (y - center_y) * scale, z)

    def bary(point, a, b, c):
        den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-6:
            return None
        wa = ((b[1] - c[1]) * (point[0] - c[0]) + (c[0] - b[0]) * (point[1] - c[1])) / den
        wb = ((c[1] - a[1]) * (point[0] - c[0]) + (a[0] - c[0]) * (point[1] - c[1])) / den
        wc = 1 - wa - wb
        if wa < -0.01 or wb < -0.01 or wc < -0.01:
            return None
        return True

    for quad, color in quads:
        projected = [project(point) for point in quad]
        order = sum(point[2] for point in projected) / 4
        flat = [(point[0], point[1]) for point in projected]
        min_x = max(0, int(math.floor(min(point[0] for point in flat))))
        max_x = min(width - 1, int(math.ceil(max(point[0] for point in flat))))
        min_y = max(0, int(math.floor(min(point[1] for point in flat))))
        max_y = min(height - 1, int(math.ceil(max(point[1] for point in flat))))
        for py in range(min_y, max_y + 1):
            for px in range(min_x, max_x + 1):
                if depth[py][px] >= order:
                    continue
                point = (px + 0.5, py + 0.5)
                if bary(point, flat[0], flat[1], flat[2]) or bary(point, flat[0], flat[2], flat[3]):
                    depth[py][px] = order
                    pixels[py][px] = color
    return pixels


def icon():
    orange = (242, 102, 18, 255)
    orange_d = (176, 58, 8, 255)
    black = (22, 22, 26, 255)
    gray = (186, 186, 190, 255)
    gray_d = (120, 120, 124, 255)
    tooth = (64, 64, 68, 255)
    pixels = blank(32, 32)
    for y in range(11, 22):
        for x in range(6, 16):
            pixels[y][x] = orange if y < 20 else orange_d
    for y in range(13, 24):
        pixels[y][2] = black
        pixels[y][3] = black
    for x in range(2, 8):
        pixels[13][x] = black
        pixels[14][x] = black
        pixels[22][x] = black
        pixels[23][x] = black
    for y in range(5, 13):
        pixels[y][7] = black
        pixels[y][8] = black
        pixels[y][13] = black
        pixels[y][14] = black
    for x in range(7, 15):
        pixels[5][x] = black
        pixels[6][x] = black
    for y in (13, 16, 19):
        for x in range(8, 12):
            pixels[y][x] = black
    for y in range(14, 19):
        for x in range(12, 15):
            pixels[y][x] = black
    pixels[16][13] = orange_d
    for y in range(14, 19):
        for x in range(16, 30):
            pixels[y][x] = gray if y < 17 else gray_d
    for x in range(17, 29, 2):
        pixels[13][x] = tooth
        pixels[19][x] = tooth
    for y in range(14, 19):
        pixels[y][29] = black
    return pixels


def main():
    boxes = parts()
    write_png(MODELS / "tree_capacitor.png", palette())
    picture = render(boxes, 480, 280, (255, 255, 255, 255))
    write_png(ITEMS / "tree_capacitor.png", icon())
    write_png(TOOLS / "tree_capacitor_preview.png", picture)
    GEO.joinpath("tree_capacitor.geo.json").write_text(json.dumps(geometry(boxes), indent=2) + "\n")
    print("drew 3d chainsaw")


if __name__ == "__main__":
    main()
