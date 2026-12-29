"""Draw the Devilish Shield texture, inventory icon, and red cross particle."""

import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
W = H = 64


def chunk(tag, data):
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def write_png(path, width, height, rows):
    raw = bytearray()
    for row in rows:
        raw.append(0)
        raw.extend(row)
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png)


def bezier(a, b, c, t):
    u = 1 - t
    return (
        u * u * a[0] + 2 * u * t * b[0] + t * t * c[0],
        u * u * a[1] + 2 * u * t * b[1] + t * t * c[1],
    )


def horn(fx, fy, sign):
    base = (0.5 + sign * 0.18, 0.30)
    tip = (0.5 + sign * 0.34, 0.015)
    ctrl = (0.5 + sign * 0.40, 0.14)
    nearest = None
    for step in range(32):
        t = step / 31
        px, py = bezier(base, ctrl, tip, t)
        radius = 0.105 * (1 - t) + 0.018
        dist = math.hypot(fx - px, fy - py)
        if dist <= radius and (nearest is None or dist / radius < nearest):
            nearest = dist / radius
    return nearest


def body(fx, fy):
    if fy < 0.20 or fy > 0.985:
        return None
    t = (fy - 0.20) / 0.785
    half = 0.43 * (1 - t) ** 0.72
    half += 0.015 * math.sin(t * math.pi)
    dx = abs(fx - 0.5)
    if dx > half:
        return None
    return dx / half


def shade(edge):
    if edge > 0.86:
        return (255, 28, 12, 255)
    if edge > 0.72:
        return (176, 12, 8, 255)
    if edge > 0.45:
        return (92, 6, 6, 255)
    return (36, 0, 2, 255)


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(4))


def paint():
    rows = []
    for y in range(H):
        row = bytearray()
        fy = (y + 0.5) / H
        for x in range(W):
            fx = (x + 0.5) / W
            cover = body(fx, fy)
            horn_edge = None
            for sign in (-1, 1):
                found = horn(fx, fy, sign)
                if found is not None and (horn_edge is None or found < horn_edge):
                    horn_edge = found
            if cover is None and horn_edge is None:
                row.extend((0, 0, 0, 0))
                continue
            edge = cover if cover is not None else horn_edge
            color = shade(edge)
            ridge = abs(fx - 0.5)
            if cover is not None and ridge < 0.028 and 0.22 < fy < 0.94:
                color = (255, 40, 16, 255)
            eye = abs(fx - 0.5)
            if cover is not None and 0.33 < fy < 0.52 and 0.12 < eye < 0.34:
                color = (8, 0, 0, 255)
            if cover is not None and 0.40 < fy < 0.47 and 0.16 < eye < 0.28:
                color = (255, 48, 20, 255)
            if cover is not None and 0.52 < fy < 0.74 and 0.10 < eye < 0.28:
                color = mix(color, (58, 2, 4, 255), 0.7)
            if cover is not None and fy > 0.76 and ridge < 0.045:
                color = (220, 16, 8, 255)
            row.extend(color)
        rows.append(row)
    return rows


def downscale(rows, size):
    step = len(rows) // size
    out = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            r = g = b = a = n = 0
            for yy in range(y * step, (y + 1) * step):
                for xx in range(x * step, (x + 1) * step):
                    pixel = rows[yy][xx * 4 : xx * 4 + 4]
                    r += pixel[0]
                    g += pixel[1]
                    b += pixel[2]
                    a += pixel[3]
                    n += 1
            row.extend((r // n, g // n, b // n, a // n))
        out.append(row)
    return out


def cross():
    size = 16
    rows = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            on = abs(x - 7.5) < 1.6 or abs(y - 7.5) < 1.6
            arm = 2 <= x <= 13 and 2 <= y <= 13
            row.extend((255, 32, 16, 255) if on and arm else (0, 0, 0, 0))
        rows.append(row)
    return rows


def main():
    shield = paint()
    write_png(ROOT / "resource_pack/textures/models/devilish_shield.png", W, H, shield)
    icon = downscale(shield, 16)
    write_png(ROOT / "resource_pack/textures/items/devilish_shield.png", 16, 16, icon)
    write_png(ROOT / "resource_pack/textures/particle/devil_cross.png", 16, 16, cross())


if __name__ == "__main__":
    main()
