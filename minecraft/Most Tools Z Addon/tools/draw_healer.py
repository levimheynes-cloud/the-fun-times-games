"""Paint white Healer armour with a green cross on the chest."""

from draw_armor_sets import (
    blank,
    fill,
    icon_boots,
    icon_chest,
    icon_helmet,
    icon_legs,
    paint_layer,
    paint_legs,
    plate,
    preview,
    write_png,
    ARMOR,
    ITEMS,
    TOOLS,
)

PARTICLE = ITEMS.parent / "particle" / "healer_cross.png"

HEALER = {
    "hi": (255, 255, 255, 255),
    "mid": (244, 248, 244, 255),
    "shade": (224, 232, 224, 255),
    "deep": (192, 204, 194, 255),
    "mark": (32, 156, 64, 255),
    "core": (230, 246, 232, 255),
    "visor": (26, 40, 30, 255),
}
GREEN = (28, 148, 56, 255)
LIGHT = (214, 244, 216, 255)


def cross(pixels, x, y, width, height, thick):
    thick = max(2, min(thick, width - 2, height - 2))
    cx = x + width // 2
    cy = y + height // 2
    vertical = height - 2
    horizontal = width - 2
    fill(pixels, cx - thick // 2, cy - vertical // 2, thick, vertical, GREEN)
    fill(pixels, cx - horizontal // 2, cy - thick // 2, horizontal, thick, GREEN)
    if thick >= 4:
        fill(pixels, cx - thick // 2 + 1, cy - vertical // 2 + 2, 1, vertical - 4, LIGHT)
        fill(pixels, cx - horizontal // 2 + 2, cy - thick // 2 + 1, horizontal - 4, 1, LIGHT)


def particle():
    pixels = blank(16, 16)
    cross(pixels, 2, 2, 12, 12, 4)
    return pixels


def wash_green(pixels, fallback):
    for y, row in enumerate(pixels):
        for x, pixel in enumerate(row):
            if pixel[3] and pixel[1] > pixel[0] + 20 and pixel[1] > 80:
                pixels[y][x] = fallback


def clean_face(pixels, x, y, width, height):
    plate(pixels, x, y, width, height, HEALER)
    fill(pixels, x, y, width, 6, HEALER["hi"])
    fill(pixels, x, y + height - 6, width, 6, HEALER["shade"])


def main():
    layer = paint_layer(HEALER, "plain")
    clean_face(layer, 0, 112, 64, 96)
    clean_face(layer, 64, 112, 64, 96)
    cross(layer, 14, 130, 36, 58, 10)
    cross(layer, 78, 138, 36, 44, 8)

    chest = icon_chest(HEALER, "plain")
    wash_green(chest, HEALER["mid"])
    cross(chest, 9, 6, 14, 12, 4)

    worn = preview(HEALER, "plain")
    wash_green(worn, HEALER["mid"])
    cross(worn, 23, 36, 18, 20, 4)

    write_png(ARMOR / "healer_1.png", layer)
    write_png(ARMOR / "healer_2.png", paint_legs(HEALER, "plain"))
    write_png(ITEMS / "healer_helmet.png", icon_helmet(HEALER, "plain"))
    write_png(ITEMS / "healer_chestplate.png", chest)
    write_png(ITEMS / "healer_leggings.png", icon_legs(HEALER, "plain"))
    write_png(ITEMS / "healer_boots.png", icon_boots(HEALER, "plain"))
    write_png(TOOLS / "healer_preview.png", worn)
    write_png(PARTICLE, particle())
    print("drew healer armour")

if __name__ == "__main__":
    main()
