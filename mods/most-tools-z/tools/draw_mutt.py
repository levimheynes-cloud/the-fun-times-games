"""Half-and-half Minecraft wolf: grey fur on the right, magma on the left."""

import json
import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ENTITY = ROOT / "resource_pack" / "textures" / "entity"
ITEMS = ROOT / "resource_pack" / "textures" / "items"
MODEL = ROOT / "resource_pack" / "models" / "entity"
TOOLS = ROOT / "tools"

FUR = (206, 206, 206, 255)
FUR_L = (236, 236, 236, 255)
FUR_D = (150, 150, 150, 255)
FUR_S = (118, 118, 118, 255)
COLLAR = (176, 36, 32, 255)
COLLAR_D = (102, 18, 16, 255)
ROCK = (16, 7, 7, 255)
MAROON = (64, 14, 12, 255)
CRIMSON = (122, 22, 16, 255)
RED = (186, 28, 14, 255)
ORANGE = (255, 102, 18, 255)
HOT = (255, 168, 32, 255)
YELLOW = (255, 220, 72, 255)
BLACK = (12, 12, 12, 255)

TEX = 512
SCALE = 8
TAIL_PIVOT = (0, 12, 6)
TAIL_PITCH = -42
HOT_COLORS = {RED, ORANGE, HOT, YELLOW}

VEINS = [
    [(0.04, 0.22), (0.28, 0.34), (0.52, 0.2), (0.78, 0.38), (0.96, 0.26)],
    [(0.08, 0.72), (0.36, 0.56), (0.62, 0.74), (0.9, 0.58)],
    [(0.18, 0.08), (0.22, 0.4), (0.46, 0.48), (0.42, 0.92)],
    [(0.58, 0.12), (0.74, 0.42), (0.66, 0.78), (0.88, 0.88)],
    [(0.4, 0.3), (0.55, 0.46), (0.5, 0.7)],
]

_cursor = [0, 0, 0]
PARTS = []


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


def put(pixels, x, y, color):
    if 0 <= int(x) < len(pixels[0]) and 0 <= int(y) < len(pixels):
        pixels[int(y)][int(x)] = color


def fill(pixels, x, y, width, height, color):
    for yy in range(y, y + height):
        for xx in range(x, x + width):
            put(pixels, xx, yy, color)


def hsh(a, b, c=0):
    n = (int(a) * 374761393 + int(b) * 668265263 + int(c) * 1440670081) & 0xFFFFFFFF
    n = (n ^ (n >> 13)) * 1274126177 & 0xFFFFFFFF
    return n


def alloc(width, height):
    width = max(4, int(width))
    height = max(4, int(height))
    x, y, row_h = _cursor
    if x + width > TEX:
        x = 0
        y += row_h + 1
        row_h = 0
    if y + height > TEX:
        raise RuntimeError(f"texture full at {x},{y} for {width}x{height}")
    _cursor[0] = x + width + 1
    _cursor[1] = y
    _cursor[2] = max(row_h, height)
    return x, y, width, height


def add(bone, origin, size, kind, rotation=None, pivot=None, collar=False, eye=False, nose=False, paw=False):
    width, height, depth = [max(1, value) for value in size]
    spans = {
        "north": (width, height),
        "south": (width, height),
        "west": (depth, height),
        "east": (depth, height),
        "up": (width, depth),
        "down": (width, depth),
    }
    faces = {}
    for name, (face_w, face_h) in spans.items():
        faces[name] = (*alloc(face_w * SCALE, face_h * SCALE), kind, name)
    PARTS.append({
        "bone": bone,
        "origin": [round(value, 3) for value in origin],
        "size": [round(value, 3) for value in size],
        "faces": faces,
        "rotation": rotation,
        "pivot": pivot,
        "kind": kind,
        "collar": collar,
        "eye": eye,
        "nose": nose,
        "paw": paw,
    })


def paint_fur(pixels, x, y, w, h, seed, collar, eye, nose, face):
    for yy in range(h):
        for xx in range(w):
            if yy < max(1, h // 8):
                color = FUR_L
            elif yy > h - max(2, h // 6):
                color = FUR_D
            elif hsh(xx // 2, yy // 2, seed) % 9 == 0:
                color = FUR_S
            else:
                color = FUR
            put(pixels, x + xx, y + yy, color)
    if collar and face in ("north", "south", "east", "west"):
        top = int(h * 0.42)
        bot = int(h * 0.62)
        fill(pixels, x, y + top, w, max(2, bot - top), COLLAR)
        fill(pixels, x, y + top, w, 1, (220, 80, 70, 255))
    if eye and face in ("west", "east", "north"):
        ex = x + w // 5
        ey = y + h // 4
        fill(pixels, ex, ey, max(3, w // 3), max(3, h // 3), BLACK)
    if nose and face == "north":
        fill(pixels, x + w // 2, y + h // 3, w - w // 2, h - h // 3, BLACK)


def stroke(pixels, x, y, w, h, x0, y0, x1, y1, color, radius):
    steps = max(abs(x1 - x0), abs(y1 - y0), 1)
    for step in range(steps + 1):
        px = x0 + (x1 - x0) * step / steps
        py = y0 + (y1 - y0) * step / steps
        for oy in range(-radius, radius + 1):
            for ox in range(-radius, radius + 1):
                if max(abs(ox), abs(oy)) > radius:
                    continue
                put(pixels, x + px + ox, y + py + oy, color)


def paint_magma(pixels, x, y, w, h, seed, collar, eye, paw, face):
    for yy in range(h):
        for xx in range(w):
            cell = hsh(xx // 2, yy // 2, seed) % 6
            color = ROCK if cell < 4 else MAROON if cell < 5 else CRIMSON
            put(pixels, x + xx, y + yy, color)
    for index, path in enumerate(VEINS):
        if hsh(seed, index, 3) % 4 == 0:
            continue
        shift = (hsh(seed, index, 1) % 7) / 30
        flip = hsh(seed, index, 2) % 2 == 0
        points = []
        for u, v in path:
            uu = 1 - u if flip else u
            points.append((int((uu + shift) % 1 * (w - 1)), int(((v + shift * 0.4) % 1) * (h - 1))))
        wide = hsh(seed, index, 8) % 3 == 0
        for start, end in zip(points, points[1:]):
            stroke(pixels, x, y, w, h, *start, *end, RED, 1 if wide else 0)
            stroke(pixels, x, y, w, h, *start, *end, ORANGE, 0)
        for px, py in points[::2]:
            put(pixels, x + px, y + py, YELLOW)
            put(pixels, x + px + 1, y + py, HOT)
    if paw and face != "up":
        for yy in range(int(h * 0.72), h):
            for xx in range(w):
                if pixels[y + yy][x + xx] in (ROCK, MAROON):
                    put(pixels, x + xx, y + yy, ORANGE if (xx + yy) % 3 else HOT)
    if collar and face in ("north", "south", "east", "west"):
        top = int(h * 0.42)
        bot = int(h * 0.62)
        fill(pixels, x, y + top, w, max(2, bot - top), COLLAR_D)
        for xx in range(0, w, 4):
            put(pixels, x + xx, y + top + 1, ORANGE)
            put(pixels, x + xx + 1, y + top + 1, HOT)
    if eye and face in ("east", "north"):
        ex = x + w // 2
        ey = y + h // 4
        ew = max(3, w // 3)
        eh = max(3, h // 3)
        fill(pixels, ex, ey, ew, eh, BLACK)
        put(pixels, ex - 2, ey, ORANGE)
        put(pixels, ex - 1, ey + 1, HOT)
        put(pixels, ex + ew + 1, ey + eh, ORANGE)
        put(pixels, ex + 1, ey - 2, YELLOW)


def paint_drip(pixels, x, y, w, h):
    for yy in range(h):
        mix = yy / max(1, h - 1)
        color = YELLOW if mix > 0.72 else HOT if mix > 0.4 else ORANGE
        for xx in range(w):
            put(pixels, x + xx, y + yy, CRIMSON if xx in (0, w - 1) else color)


def paint_texture():
    pixels = blank(TEX, TEX)
    for part in PARTS:
        for name, spec in part["faces"].items():
            u, v, w, h, kind, _face = spec
            if kind == "fur":
                paint_fur(pixels, u, v, w, h, u + v, part["collar"], part["eye"], part["nose"], name)
            elif kind == "magma":
                paint_magma(pixels, u, v, w, h, u // 3 + v, part["collar"], part["eye"], part["paw"], name)
            else:
                paint_drip(pixels, u, v, w, h)
    return pixels


def emissive_mask(pixels):
    mask = blank(TEX, TEX, (0, 0, 255, 255))
    for y, row in enumerate(pixels):
        for x, pixel in enumerate(row):
            if pixel in HOT_COLORS or (pixel[0] > 200 and pixel[1] > 70 and pixel[0] > pixel[2] + 30):
                mask[y][x] = (0, 255, 255, 255)
    return mask


def layout():
    PARTS.clear()
    _cursor[:] = [0, 0, 0]
    # Right side (-X) stays a grey wolf. Left side (+X) is magma.
    # The dog faces -Z, the same way a vanilla wolf does.
    add("head", [-3, 12, -13], [3, 6, 4], "fur", eye=True)
    add("headHot", [0, 12, -13], [3, 6, 4], "magma", eye=True)
    add("head", [-1.5, 12, -17], [1.5, 3, 4], "fur", nose=True)
    add("headHot", [0, 12, -17], [1.5, 3, 4], "magma", nose=True)
    add("head", [-3, 18, -12], [2, 3, 1], "fur")
    add("earHot", [1, 18, -12], [2, 3, 1], "magma")
    add("headHot", [-1, 15, -12.4], [1, 2, 1], "magma")
    add("body", [-3.5, 8, -9], [3.5, 6, 4], "fur", collar=True)
    add("bodyHot", [0, 8, -9], [3.5, 6, 4], "magma", collar=True)
    add("body", [-3, 7, -5], [3, 6, 11], "fur")
    add("bodyHot", [0, 7, -5], [3, 6, 11], "magma")
    add("bodyHot", [-1, 12, 2], [1, 1, 3], "magma")
    add("body", [0, 11, -3], [1, 2, 2], "fur")
    add("legFrontRight", [-3, 0, -7], [2, 8, 2], "fur")
    add("legFrontLeft", [1, 0, -7], [2, 8, 2], "magma", paw=True)
    add("legBackRight", [-3, 0, 5], [2, 8, 2], "fur")
    add("legBackLeft", [1, 0, 5], [2, 8, 2], "magma", paw=True)
    add("tail", [-1, 11, 6], [2, 2, 6], "magma")
    add("tail", [-1, 12.2, 11.2], [2, 2, 3], "magma", rotation=[-22, 0, 0], pivot=[0, 13, 11.2])
    drips = [
        ("bodyHot", [2.2, 4, -2], [1, 3, 1]),
        ("bodyHot", [1.6, 5, 1], [1, 2, 1]),
        ("bodyHot", [2.4, 3, 4], [1, 4, 1]),
        ("legFrontLeft", [2.1, 1, -6.4], [1, 2, 1]),
        ("legBackLeft", [2.2, 0, 5.4], [1, 3, 1]),
        ("legBackLeft", [1.2, 2, 6.2], [1, 2, 1]),
        ("tail", [0.4, 9.2, 8], [1, 2, 1]),
        ("tail", [-0.3, 10, 12.4], [1, 2, 1]),
    ]
    for bone, origin, size in drips:
        add(bone, origin, size, "drip")


def geometry():
    bones = {}
    order = []

    def bone(name, parent, pivot, rotation=None):
        if name not in bones:
            item = {"name": name, "pivot": pivot, "cubes": []}
            if parent:
                item["parent"] = parent
            if rotation:
                item["rotation"] = rotation
            bones[name] = item
            order.append(name)
        return bones[name]

    bone("root", None, [0, 0, 0])
    bone("body", "root", [0, 10, 0])
    bone("bodyHot", "body", [1.5, 10, 0])
    bone("head", "body", [0, 14, -11])
    bone("headHot", "head", [1.5, 15, -12])
    bone("earHot", "head", [2, 18, -12])
    bone("tail", "body", list(TAIL_PIVOT), [TAIL_PITCH, 0, 0])
    bone("legFrontLeft", "root", [2, 8, -6])
    bone("legFrontRight", "root", [-2, 8, -6])
    bone("legBackLeft", "root", [2, 8, 6])
    bone("legBackRight", "root", [-2, 8, 6])
    for part in PARTS:
        cube = {
            "origin": part["origin"],
            "size": part["size"],
            "uv": {
                key: {"uv": [spec[0], spec[1]], "uv_size": [spec[2], spec[3]]}
                for key, spec in part["faces"].items()
            },
        }
        if part["pivot"]:
            cube["pivot"] = part["pivot"]
        if part["rotation"]:
            cube["rotation"] = part["rotation"]
        bones[part["bone"]]["cubes"].append(cube)
    return {
        "format_version": "1.16.0",
        "minecraft:geometry": [
            {
                "description": {
                    "identifier": "geometry.mosttoolsz.mutated_mutt",
                    "texture_width": TEX,
                    "texture_height": TEX,
                    "visible_bounds_width": 3,
                    "visible_bounds_height": 3,
                    "visible_bounds_offset": [0, 0.8, 0],
                },
                "bones": [bones[name] for name in order],
            }
        ],
    }


def rot_x(point, pivot, degrees):
    x, y, z = point
    px, py, pz = pivot
    radians = math.radians(degrees)
    cos = math.cos(radians)
    sin = math.sin(radians)
    dy = y - py
    dz = z - pz
    return (x, py + dy * cos - dz * sin, pz + dy * sin + dz * cos)


def render_view(texture, yaw, pitch, width, height):
    sky = (12, 18, 28, 255)
    grass = (58, 112, 42, 255)
    dirt = (86, 58, 34, 255)
    pixels = blank(width, height)
    depth = [[-999] * width for _ in range(height)]
    for y in range(height):
        color = sky if y < int(height * 0.62) else grass if y < int(height * 0.78) else dirt
        for x in range(width):
            pixels[y][x] = color
    quads = []
    shades = {"up": 1.12, "north": 0.86, "south": 0.72, "east": 0.96, "west": 0.64, "down": 0.5}
    for part in PARTS:
        x0, y0, z0 = part["origin"]
        w, h, d = part["size"]
        corners = {
            "north": [(x0, y0, z0), (x0 + w, y0, z0), (x0 + w, y0 + h, z0), (x0, y0 + h, z0)],
            "south": [(x0 + w, y0, z0 + d), (x0, y0, z0 + d), (x0, y0 + h, z0 + d), (x0 + w, y0 + h, z0 + d)],
            "west": [(x0, y0, z0 + d), (x0, y0, z0), (x0, y0 + h, z0), (x0, y0 + h, z0 + d)],
            "east": [(x0 + w, y0, z0), (x0 + w, y0, z0 + d), (x0 + w, y0 + h, z0 + d), (x0 + w, y0 + h, z0)],
            "up": [(x0, y0 + h, z0), (x0 + w, y0 + h, z0), (x0 + w, y0 + h, z0 + d), (x0, y0 + h, z0 + d)],
            "down": [(x0, y0, z0 + d), (x0 + w, y0, z0 + d), (x0 + w, y0, z0), (x0, y0, z0)],
        }
        for name, quad in corners.items():
            u, v, uw, uh, _kind, _face = part["faces"][name]
            uv_corners = [(u, v + uh), (u + uw, v + uh), (u + uw, v), (u, v)]
            if part["rotation"]:
                pivot = part["pivot"] or (x0 + w / 2, y0 + h / 2, z0 + d / 2)
                quad = [rot_x(point, pivot, part["rotation"][0]) for point in quad]
            if part["bone"] in ("tail",):
                quad = [rot_x(point, TAIL_PIVOT, TAIL_PITCH) for point in quad]
            quads.append((quad, uv_corners, shades[name]))

    def orient(point):
        x, y, z = point
        y -= 8
        cos = math.cos(yaw)
        sin = math.sin(yaw)
        x, z = x * cos - z * sin, x * sin + z * cos
        cos = math.cos(pitch)
        sin = math.sin(pitch)
        y, z = y * cos - z * sin, y * sin + z * cos
        return x, y, z

    oriented = [([orient(point) for point in quad], uvs, shade) for quad, uvs, shade in quads]
    xs = [point[0] for quad, _uvs, _shade in oriented for point in quad]
    ys = [point[1] for quad, _uvs, _shade in oriented for point in quad]
    span_x = max(xs) - min(xs) or 1
    span_y = max(ys) - min(ys) or 1
    scale = min(width * 0.84 / span_x, height * 0.84 / span_y)
    center_x = (min(xs) + max(xs)) / 2
    center_y = (min(ys) + max(ys)) / 2

    def project(point):
        x, y, z = point
        return (width * 0.5 + (x - center_x) * scale, height * 0.52 - (y - center_y) * scale, z)

    def sample(u, v, shade):
        px = min(TEX - 1, max(0, int(u)))
        py = min(TEX - 1, max(0, int(v)))
        pixel = texture[py][px]
        if pixel[3] == 0:
            return None
        return tuple(min(255, int(pixel[channel] * shade)) for channel in range(3)) + (255,)

    def bary(point, a, b, c):
        den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-6:
            return None
        wa = ((b[1] - c[1]) * (point[0] - c[0]) + (c[0] - b[0]) * (point[1] - c[1])) / den
        wb = ((c[1] - a[1]) * (point[0] - c[0]) + (a[0] - c[0]) * (point[1] - c[1])) / den
        wc = 1 - wa - wb
        if wa < -0.02 or wb < -0.02 or wc < -0.02:
            return None
        return wa, wb, wc

    for quad, uvs, shade in oriented:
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
                weights = bary(point, flat[0], flat[1], flat[2])
                tri = (0, 1, 2)
                if weights is None:
                    weights = bary(point, flat[0], flat[2], flat[3])
                    tri = (0, 2, 3)
                if weights is None:
                    continue
                uu = sum(weights[i] * uvs[tri[i]][0] for i in range(3))
                vv = sum(weights[i] * uvs[tri[i]][1] for i in range(3))
                color = sample(uu, vv, shade)
                if color is None:
                    continue
                depth[py][px] = order
                pixels[py][px] = color
    return pixels


def egg():
    pixels = blank(16, 16)
    for y in range(2, 14):
        inset = 2 if y in (2, 13) else 1 if y in (3, 12) else 0
        for x in range(3 + inset, 13 - inset):
            if x < 8:
                pixels[y][x] = FUR_L if y < 6 else FUR
            else:
                pixels[y][x] = YELLOW if (x + y) % 5 == 0 else ORANGE if (x + y) % 2 == 0 else ROCK
    pixels[6][5] = BLACK
    pixels[6][10] = BLACK
    return pixels


def main():
    layout()
    texture = paint_texture()
    write_png(ENTITY / "mutated_mutt.png", texture)
    write_png(ENTITY / "mutated_mutt_mer.png", emissive_mask(texture))
    write_png(ITEMS / "mutated_mutt_spawn_egg.png", egg())
    views = {
        "front": (math.pi, 0.15),
        "back": (0.0, 0.2),
        "left": (-math.pi / 2, 0.15),
        "right": (math.pi / 2, 0.15),
        "above": (-0.6, 1.15),
        "hero": (-2.2, 0.35),
    }
    for name, (yaw, pitch) in views.items():
        size = (1400, 900) if name == "hero" else (900, 640)
        write_png(TOOLS / f"mutated_mutt_{name}.png", render_view(texture, yaw, pitch, *size))
    MODEL.joinpath("mutated_mutt.geo.json").write_text(json.dumps(geometry(), indent=2) + "\n")
    print("drew mutated mutt", len(PARTS), "parts")


if __name__ == "__main__":
    main()
