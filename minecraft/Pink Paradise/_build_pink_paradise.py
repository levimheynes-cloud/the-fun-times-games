#!/usr/bin/env python3
"""Build Pink Paradise. Keeps pack UUIDs; adds a script module for spawn and painting."""

import json
import struct
import urllib.request
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BP = ROOT / "PINK PARADISE BP"
RP = ROOT / "PINK PARADISE RP"
RAW = "https://raw.githubusercontent.com/Mojang/bedrock-samples/main/resource_pack/"

PINK = "#FF8FCB"
CHERRY_LEAVES = [
    "textures/blocks/cherry_leaves",
    "textures/blocks/cherry_leaves_opaque",
]

TREE_FEATURES = [
    "oak_tree_feature",
    "fancy_oak_tree_feature",
    "swamp_tree_feature",
    "oak_tree_with_vines_feature",
    "fallen_oak_tree_feature",
    "oak_tree_with_beehive_feature",
    "fancy_oak_tree_with_beehive_feature",
    "birch_tree_feature",
    "super_birch_tree_feature",
    "fallen_birch_tree_feature",
    "fallen_super_birch_tree_feature",
    "birch_tree_with_beehive_feature",
    "super_birch_tree_with_beehive_feature",
    "spruce_tree_feature",
    "pine_tree_feature",
    "mega_spruce_tree_feature",
    "mega_pine_tree_feature",
    "mountain_pine_tree_feature",
    "mountain_spruce_tree_feature",
    "spruce_tree_with_vines_feature",
    "fallen_spruce_tree_feature",
    "jungle_tree_feature",
    "mega_jungle_tree_feature",
    "jungle_bush_feature",
    "undecorated_jungle_tree_feature",
    "undecorated_jungle_tree_with_vines_feature",
    "fallen_jungle_tree_feature",
    "jungle_tree_with_cocoa_feature",
    "savanna_tree_feature",
    "roofed_tree_feature",
    "roofed_tree_with_vines_feature",
    "mangrove_tree_feature",
    "tall_mangrove_tree_feature",
    "mangrove_tree_with_beenest_feature",
    "tall_mangrove_tree_with_beenest_feature",
]


def dump(path: Path, obj) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, indent=2) + "\n")


def write_png(path: Path, width: int, height: int, pixels: bytes, color_type: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    raw = b"".join(
        b"\x00" + pixels[y * width * (4 if color_type == 6 else 3) : (y + 1) * width * (4 if color_type == 6 else 3)]
        for y in range(height)
    )

    def chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack(">IIBBBBB", width, height, 8, color_type, 0, 0, 0)
    path.write_bytes(
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


def solid_png(path: Path, rgb, size: int) -> None:
    write_png(path, size, size, bytes(rgb) * (size * size), 2)


def grass_top_png(path: Path) -> None:
    size = 16
    pixels = bytearray()
    for y in range(size):
        for x in range(size):
            n = (x * 3 + y * 5 + (x * y) % 7) % 5
            pixels.extend((255, 150 + n * 8, 196 + n * 6))
    write_png(path, size, size, bytes(pixels), 2)


def grass_side_png(path: Path) -> None:
    """Dirt base with an alpha fringe so overlay_color tints only the grass edge."""
    size = 16
    pixels = bytearray()
    for y in range(size):
        for x in range(size):
            fringe = 3 + ((x * 2 + y) % 3)
            if y < fringe:
                # Opaque fringe: RGB is multiplied by overlay_color.
                pixels.extend((255, 255, 255, 255))
            else:
                # Transparent overlay mask keeps the dirt color underneath.
                shade = 118 + ((x + y * 3) % 5) * 6
                pixels.extend((shade + 40, shade - 10, shade - 28, 0))
    write_png(path, size, size, bytes(pixels), 6)


def fetch(rel: str) -> bytes:
    with urllib.request.urlopen(RAW + rel, timeout=30) as response:
        return response.read()


def write_grass() -> None:
    blocks = RP / "textures" / "blocks"
    grass_top_png(blocks / "pink_grass_top.png")
    grass_top_png(blocks / "pink_grass_carried.png")
    grass_side_png(blocks / "pink_grass_side.png")
    grass_side_png(blocks / "pink_grass_side_carried.png")
    for name in (
        "grass",
        "swamp_grass",
        "foliage",
        "swamp_foliage",
        "mangrove_swamp_foliage",
        "birch",
        "evergreen",
    ):
        solid_png(RP / "textures" / "colormap" / f"{name}.png", (255, 255, 255), 256)


def side_overlay(path: str) -> dict:
    return {"path": path, "overlay_color": PINK}


def cherry_terrain() -> dict:
    cherry_side = "textures/blocks/cherry_log_side"
    cherry_top = "textures/blocks/cherry_log_top"
    stripped_side = "textures/blocks/stripped_cherry_log_side"
    stripped_top = "textures/blocks/stripped_cherry_log_top"
    planks = "textures/blocks/cherry_planks"
    data = {
        "grass_top": {"textures": "textures/blocks/pink_grass_top"},
        "grass_carried_top": {"textures": "textures/blocks/pink_grass_carried"},
        "grass_side": {"textures": [side_overlay("textures/blocks/pink_grass_side")]},
        "grass_carried": {"textures": side_overlay("textures/blocks/pink_grass_side_carried")},
        "planks": {"textures": [planks] * 6},
        "oak_planks": {"textures": planks},
        "spruce_planks": {"textures": planks},
        "birch_planks": {"textures": planks},
        "jungle_planks": {"textures": planks},
        "acacia_planks": {"textures": planks},
        "dark_oak_planks": {"textures": planks},
        "mangrove_planks": {"textures": planks},
        "wood_oak": {"textures": planks},
        "wood_spruce": {"textures": planks},
        "wood_birch": {"textures": planks},
        "wood_jungle": {"textures": planks},
        "wood_acacia": {"textures": planks},
        "wood_big_oak": {"textures": planks},
        "sign": {"textures": planks},
        "spruce_sign": {"textures": planks},
        "birch_sign": {"textures": planks},
        "jungle_sign": {"textures": planks},
        "acacia_sign": {"textures": planks},
        "darkoak_sign": {"textures": planks},
        "mangrove_sign": {"textures": planks},
        "oak_log_side": {"textures": cherry_side},
        "oak_log_top": {"textures": cherry_top},
        "spruce_log_side": {"textures": cherry_side},
        "spruce_log_top": {"textures": cherry_top},
        "birch_log_side": {"textures": cherry_side},
        "birch_log_top": {"textures": cherry_top},
        "jungle_log_side": {"textures": cherry_side},
        "jungle_log_top": {"textures": cherry_top},
        "acacia_log_side": {"textures": cherry_side},
        "acacia_log_top": {"textures": cherry_top},
        "dark_oak_log_side": {"textures": cherry_side},
        "dark_oak_log_top": {"textures": cherry_top},
        "mangrove_log_side": {"textures": cherry_side},
        "mangrove_log_top": {"textures": cherry_top},
        "oak_wood": {"textures": cherry_side},
        "spruce_wood": {"textures": cherry_side},
        "birch_wood": {"textures": cherry_side},
        "jungle_wood": {"textures": cherry_side},
        "acacia_wood": {"textures": cherry_side},
        "dark_oak_wood": {"textures": cherry_side},
        "mangrove_wood": {"textures": cherry_side},
        "stripped_oak_log_side": {"textures": stripped_side},
        "stripped_oak_log_top": {"textures": stripped_top},
        "stripped_spruce_log_side": {"textures": stripped_side},
        "stripped_spruce_log_top": {"textures": stripped_top},
        "stripped_birch_log_side": {"textures": stripped_side},
        "stripped_birch_log_top": {"textures": stripped_top},
        "stripped_jungle_log_side": {"textures": stripped_side},
        "stripped_jungle_log_top": {"textures": stripped_top},
        "stripped_acacia_log_side": {"textures": stripped_side},
        "stripped_acacia_log_top": {"textures": stripped_top},
        "stripped_dark_oak_log_side": {"textures": stripped_side},
        "stripped_dark_oak_log_top": {"textures": stripped_top},
        "stripped_mangrove_log_side": {"textures": stripped_side},
        "stripped_mangrove_log_top": {"textures": stripped_top},
        "stripped_oak_wood": {"textures": stripped_side},
        "stripped_spruce_wood": {"textures": stripped_side},
        "stripped_birch_wood": {"textures": stripped_side},
        "stripped_jungle_wood": {"textures": stripped_side},
        "stripped_acacia_wood": {"textures": stripped_side},
        "stripped_dark_oak_wood": {"textures": stripped_side},
        "stripped_mangrove_wood": {"textures": stripped_side},
        "oak_leaves": {"textures": CHERRY_LEAVES},
        "oak_leaves_carried": {"textures": CHERRY_LEAVES},
        "spruce_leaves": {"textures": CHERRY_LEAVES},
        "spruce_leaves_carried": {"textures": CHERRY_LEAVES},
        "birch_leaves": {"textures": CHERRY_LEAVES},
        "birch_leaves_carried": {"textures": CHERRY_LEAVES},
        "jungle_leaves": {"textures": CHERRY_LEAVES},
        "jungle_leaves_carried": {"textures": CHERRY_LEAVES},
        "acacia_leaves": {"textures": CHERRY_LEAVES},
        "acacia_leaves_carried": {"textures": CHERRY_LEAVES},
        "big_oak_leaves": {"textures": CHERRY_LEAVES},
        "big_oak_leaves_carried": {"textures": CHERRY_LEAVES},
        "mangrove_leaves": {"textures": CHERRY_LEAVES},
        "mangrove_leaves_carried": {"textures": CHERRY_LEAVES},
        "oak_sapling": {"textures": "textures/blocks/cherry_sapling"},
        "spruce_sapling": {"textures": "textures/blocks/cherry_sapling"},
        "birch_sapling": {"textures": "textures/blocks/cherry_sapling"},
        "jungle_sapling": {"textures": "textures/blocks/cherry_sapling"},
        "acacia_sapling": {"textures": "textures/blocks/cherry_sapling"},
        "dark_oak_sapling": {"textures": "textures/blocks/cherry_sapling"},
        "mangrove_propagule": {
            "textures": [
                "textures/blocks/cherry_sapling",
                "textures/blocks/cherry_sapling",
            ]
        },
        "mangrove_propagule_item": {"textures": "textures/blocks/cherry_sapling"},
        "trapdoor": {"textures": "textures/blocks/cherry_trapdoor"},
        "spruce_trapdoor": {"textures": "textures/blocks/cherry_trapdoor"},
        "birch_trapdoor": {"textures": "textures/blocks/cherry_trapdoor"},
        "jungle_trapdoor": {"textures": "textures/blocks/cherry_trapdoor"},
        "acacia_trapdoor": {"textures": "textures/blocks/cherry_trapdoor"},
        "dark_oak_trapdoor": {"textures": "textures/blocks/cherry_trapdoor"},
        "mangrove_trapdoor": {"textures": "textures/blocks/cherry_trapdoor"},
        "mangrove_door_top": {"textures": "textures/blocks/cherry_door_top"},
        "mangrove_door_bottom": {"textures": "textures/blocks/cherry_door_bottom"},
        "door_lower": {
            "textures": ["textures/blocks/cherry_door_bottom"] * 6
            + ["textures/blocks/door_iron_lower"]
        },
        "door_upper": {
            "textures": ["textures/blocks/cherry_door_top"] * 6
            + ["textures/blocks/door_iron_upper"]
        },
        "stone_slab_top": {
            "textures": [
                "textures/blocks/stone_slab_top",
                "textures/blocks/sandstone_top",
                planks,
                "textures/blocks/cobblestone",
                "textures/blocks/brick",
                "textures/blocks/stonebrick",
                "textures/blocks/quartz_block_top",
                "textures/blocks/nether_brick",
            ]
        },
        "stone_slab_bottom": {
            "textures": [
                "textures/blocks/stone_slab_top",
                "textures/blocks/sandstone_bottom",
                planks,
                "textures/blocks/cobblestone",
                "textures/blocks/brick",
                "textures/blocks/stonebrick",
                "textures/blocks/quartz_block_top",
                "textures/blocks/nether_brick",
            ]
        },
        "stone_slab_side": {
            "textures": [
                "textures/blocks/stone_slab_side",
                "textures/blocks/sandstone_normal",
                planks,
                "textures/blocks/cobblestone",
                "textures/blocks/brick",
                "textures/blocks/stonebrick",
                "textures/blocks/quartz_block_side",
                "textures/blocks/nether_brick",
            ]
        },
    }
    return {
        "resource_pack_name": "pink_paradise",
        "texture_name": "atlas.terrain",
        "padding": 8,
        "num_mip_levels": 4,
        "texture_data": data,
    }


def cherry_items() -> dict:
    boat = ["textures/items/cherry_boat"] * 7 + [
        "textures/items/bamboo_raft",
        "textures/items/cherry_boat",
        "textures/items/pale_oak_boat",
        "textures/items/poplar_boat",
    ]
    chest = ["textures/items/cherry_chest_boat"] * 7 + [
        "textures/items/bamboo_chest_raft",
        "textures/items/cherry_chest_boat",
        "textures/items/pale_oak_chest_boat",
        "textures/items/poplar_chest_boat",
    ]
    data = {
        "boat": {"textures": boat},
        "chest_boat": {"textures": chest},
        "wooden_door": {"textures": "textures/items/cherry_door"},
        "spruce_door": {"textures": "textures/items/cherry_door"},
        "birch_door": {"textures": "textures/items/cherry_door"},
        "jungle_door": {"textures": "textures/items/cherry_door"},
        "acacia_door": {"textures": "textures/items/cherry_door"},
        "dark_oak_door": {"textures": "textures/items/cherry_door"},
        "mangrove_door": {"textures": "textures/items/cherry_door"},
        "pink_bone": {"textures": "textures/items/pink_bone"},
        "canvas": {"textures": "textures/items/canvas"},
        "paintbrush": {"textures": "textures/items/paintbrush"},
        "sign": {"textures": "textures/items/cherry_sign"},
        "sign_spruce": {"textures": "textures/items/cherry_sign"},
        "sign_birch": {"textures": "textures/items/cherry_sign"},
        "sign_jungle": {"textures": "textures/items/cherry_sign"},
        "sign_acacia": {"textures": "textures/items/cherry_sign"},
        "sign_darkoak": {"textures": "textures/items/cherry_sign"},
        "mangrove_sign": {"textures": "textures/items/cherry_sign"},
        "sign_oak_hanging": {"textures": "textures/items/cherry_hanging_sign"},
        "sign_spruce_hanging": {"textures": "textures/items/cherry_hanging_sign"},
        "sign_birch_hanging": {"textures": "textures/items/cherry_hanging_sign"},
        "sign_jungle_hanging": {"textures": "textures/items/cherry_hanging_sign"},
        "sign_acacia_hanging": {"textures": "textures/items/cherry_hanging_sign"},
        "sign_darkoak_hanging": {"textures": "textures/items/cherry_hanging_sign"},
        "sign_mangrove_hanging": {"textures": "textures/items/cherry_hanging_sign"},
    }
    return {
        "resource_pack_name": "pink_paradise",
        "texture_name": "atlas.items",
        "texture_data": data,
    }


def write_boats() -> None:
    cherry = "textures/entity/boat/cherry_boat"
    dump(
        RP / "entity" / "boat.entity.json",
        {
            "format_version": "1.8.0",
            "minecraft:client_entity": {
                "description": {
                    "identifier": "minecraft:boat",
                    "textures": {
                        "default": cherry,
                        "acacia": cherry,
                        "birch": cherry,
                        "darkoak": cherry,
                        "jungle": cherry,
                        "oak": cherry,
                        "spruce": cherry,
                        "mangrove": cherry,
                        "bamboo": "textures/entity/boat/bamboo_raft",
                        "cherry": cherry,
                        "paleoak": "textures/entity/boat/pale_oak_boat",
                        "poplar": "textures/entity/boat/poplar_boat",
                    },
                    "geometry": {"default": "geometry.boat"},
                }
            },
        },
    )
    cherry_chest = "textures/entity/boat/chest_boat_cherry"
    dump(
        RP / "entity" / "chest_boat.entity.json",
        {
            "format_version": "1.8.0",
            "minecraft:client_entity": {
                "description": {
                    "identifier": "minecraft:chest_boat",
                    "textures": {
                        "default": cherry_chest,
                        "oak": cherry_chest,
                        "spruce": cherry_chest,
                        "birch": cherry_chest,
                        "jungle": cherry_chest,
                        "acacia": cherry_chest,
                        "darkoak": cherry_chest,
                        "mangrove": cherry_chest,
                        "bamboo": "textures/entity/boat/chest_boat_bamboo",
                        "cherry": cherry_chest,
                        "paleoak": "textures/entity/boat/chest_boat_pale_oak",
                        "poplar": "textures/entity/boat/chest_boat_poplar",
                    },
                    "geometry": {"default": "geometry.chest_boat"},
                }
            },
        },
    )


def write_sign_textures() -> None:
    entity = RP / "textures" / "entity"
    entity.mkdir(parents=True, exist_ok=True)
    sign = fetch("textures/entity/cherry_sign.png")
    hanging = fetch("textures/entity/cherry_hanging_sign.png")
    for name in (
        "sign.png",
        "sign_spruce.png",
        "sign_birch.png",
        "sign_jungle.png",
        "sign_acacia.png",
        "sign_darkoak.png",
        "mangrove_sign.png",
    ):
        (entity / name).write_bytes(sign)
    for name in (
        "oak_hanging_sign.png",
        "spruce_hanging_sign.png",
        "birch_hanging_sign.png",
        "jungle_hanging_sign.png",
        "acacia_hanging_sign.png",
        "dark_oak_hanging_sign.png",
        "mangrove_hanging_sign.png",
    ):
        (entity / name).write_bytes(hanging)


def cherry_tree(identifier: str) -> dict:
    return {
        "format_version": "1.20.30",
        "minecraft:tree_feature": {
            "description": {"identifier": identifier},
            "base_block": ["minecraft:dirt", "minecraft:grass_block", "minecraft:mud"],
            "may_grow_on": [
                "minecraft:dirt",
                "minecraft:grass_block",
                "minecraft:podzol",
                "minecraft:farmland",
                "minecraft:dirt_with_roots",
                "minecraft:moss_block",
                "minecraft:mycelium",
                "minecraft:mud",
                "minecraft:muddy_mangrove_roots",
            ],
            "may_replace": [
                "minecraft:air",
                "minecraft:cherry_leaves",
                "minecraft:oak_leaves",
                "minecraft:spruce_leaves",
                "minecraft:birch_leaves",
                "minecraft:jungle_leaves",
                "minecraft:acacia_leaves",
                "minecraft:dark_oak_leaves",
                "minecraft:mangrove_leaves",
                "minecraft:water",
                "minecraft:flowing_water",
                "minecraft:short_grass",
                "minecraft:tall_grass",
                "minecraft:fern",
            ],
            "may_grow_through": [
                "minecraft:air",
                "minecraft:cherry_leaves",
                "minecraft:short_grass",
                "minecraft:tall_grass",
            ],
            "cherry_trunk": {
                "trunk_block": "minecraft:cherry_log",
                "trunk_height": {"base": 5, "intervals": [2, 1]},
                "branches": {
                    "tree_type_weights": {
                        "one_branch": 1,
                        "two_branches": 1,
                        "two_branches_and_trunk": 1,
                    },
                    "branch_horizontal_length": {"range_min": 2, "range_max": 4},
                    "branch_start_offset_from_top": {"range_min": -4, "range_max": -3},
                    "branch_end_offset_from_top": {"range_min": -1, "range_max": 0},
                    "branch_canopy": {
                        "cherry_canopy": {
                            "leaf_block": "minecraft:cherry_leaves",
                            "height": 4,
                            "radius": 4,
                            "wide_bottom_layer_hole_chance": 30,
                            "corner_hole_chance": 25,
                            "hanging_leaves_chance": 60,
                            "hanging_leaves_extension_chance": 40,
                        }
                    },
                },
            },
        },
    }


def write_features() -> None:
    folder = BP / "features"
    folder.mkdir(parents=True, exist_ok=True)
    for name in TREE_FEATURES:
        dump(folder / f"{name}.json", cherry_tree(f"minecraft:{name}"))


def cube(origin, size, uv):
    return {"origin": origin, "size": size, "uv": uv}


def flower_dog_texture(path: Path, puppy_eyes: bool = False) -> None:
    size = 64
    pixels = bytearray()
    for y in range(size):
        for x in range(size):
            if x < 16 and y < 16:
                # Flower patch: yellow center, pink petals, clear corners.
                dx, dy = x - 7.5, y - 7.5
                dist = (dx * dx + dy * dy) ** 0.5
                if dist < 2.4:
                    pixels.extend((255, 214, 64, 255))
                elif dist < 6.4 and (abs(dx) < 2.2 or abs(dy) < 2.2 or abs(abs(dx) - abs(dy)) < 1.6):
                    pixels.extend((255, 92, 168, 255))
                else:
                    pixels.extend((0, 0, 0, 0))
            else:
                # Pink fur: rose base with lighter and darker strands.
                strand = (x * 3 + y * 5) % 7
                pixels.extend((255, 118 + strand * 8, 168 + strand * 6, 255))
    # Head front face: UV [16, 36], size [5, 5, 4] -> front starts at (20, 40).
    def put(px, py, rgba):
        i = (py * size + px) * 4
        pixels[i : i + 4] = bytes(rgba)

    if puppy_eyes:
        for px, py in (
            (20, 41), (21, 41), (23, 41), (24, 41),
            (20, 42), (21, 42), (23, 42), (24, 42),
            (21, 43), (23, 43),
        ):
            put(px, py, (48, 24, 40, 255))
        put(21, 41, (255, 255, 255, 255))
        put(24, 41, (255, 255, 255, 255))
        put(20, 40, (120, 48, 78, 255))
        put(24, 40, (120, 48, 78, 255))
    else:
        put(21, 42, (48, 24, 40, 255))
        put(23, 42, (48, 24, 40, 255))
    write_png(path, size, size, bytes(pixels), 6)


def pink_bone_texture(path: Path) -> None:
    size = 16
    pixels = bytearray([0, 0, 0, 0] * (size * size))

    def put(px, py, rgba):
        i = (py * size + px) * 4
        pixels[i : i + 4] = bytes(rgba)

    bone = (255, 120, 176, 255)
    shine = (255, 196, 220, 255)
    for x, y in (
        (3, 3), (4, 3), (3, 4), (4, 4),
        (11, 3), (12, 3), (11, 4), (12, 4),
        (5, 5), (6, 6), (7, 7), (8, 8), (9, 9), (10, 10),
        (3, 11), (4, 11), (3, 12), (4, 12),
        (11, 11), (12, 11), (11, 12), (12, 12),
    ):
        put(x, y, bone)
    put(4, 3, shine)
    put(6, 6, shine)
    write_png(path, size, size, bytes(pixels), 6)


def write_flower_dog() -> None:
    dump(
        BP / "entities" / "flower_dog.json",
        {
            "format_version": "1.21.0",
            "minecraft:entity": {
                "description": {
                    "identifier": "pink_paradise:flower_dog",
                    "is_spawnable": True,
                    "is_summonable": True,
                    "is_experimental": False,
                },
                "component_groups": {
                    "pink_paradise:wild": {
                        "minecraft:tameable": {
                            "probability": 1.0,
                            "tame_items": ["pink_paradise:pink_bone"],
                            "tame_event": {
                                "event": "minecraft:on_tame",
                                "target": "self",
                            },
                        }
                    },
                    "pink_paradise:tamed": {
                        "minecraft:is_tamed": {},
                        "minecraft:persistent": {},
                        "minecraft:sittable": {
                            "sit_event": {
                                "event": "pink_paradise:chat_sit",
                                "target": "self",
                            },
                            "stand_event": {
                                "event": "pink_paradise:chat_stand",
                                "target": "self",
                            },
                        },
                        "minecraft:behavior.stay_while_sitting": {"priority": 2},
                        "minecraft:behavior.sit": {"priority": 3},
                        "minecraft:behavior.follow_owner": {
                            "priority": 4,
                            "speed_multiplier": 1.0,
                            "start_distance": 10,
                            "stop_distance": 2,
                            "post_teleport_distance": -1,
                        },
                        "minecraft:behavior.owner_hurt_by_target": {"priority": 1},
                        "minecraft:behavior.owner_hurt_target": {"priority": 2},
                    },
                    "pink_paradise:following": {
                        "minecraft:behavior.follow_owner": {
                            "priority": 4,
                            "speed_multiplier": 1.0,
                            "start_distance": 10,
                            "stop_distance": 2,
                            "post_teleport_distance": -1,
                        },
                    },
                    "pink_paradise:staying": {
                        "minecraft:movement": {"value": 0.0},
                    },
                    "pink_paradise:puppy_eyes": {
                        "minecraft:mark_variant": {"value": 1}
                    },
                },
                "components": {
                    "minecraft:type_family": {"family": ["flower_dog", "wolf", "mob"]},
                    "minecraft:collision_box": {"width": 0.6, "height": 0.85},
                    "minecraft:health": {"value": 10, "max": 10},
                    "minecraft:movement": {"value": 0.3},
                    "minecraft:navigation.walk": {
                        "can_path_over_water": True,
                        "avoid_damage_blocks": True,
                    },
                    "minecraft:movement.basic": {},
                    "minecraft:jump.static": {},
                    "minecraft:can_climb": {},
                    "minecraft:nameable": {},
                    "minecraft:pushable": {
                        "is_pushable": True,
                        "is_pushable_by_piston": True,
                    },
                    "minecraft:loot": {"table": "loot_tables/entities/flower_dog.json"},
                    "minecraft:behavior.float": {"priority": 0},
                    "minecraft:behavior.panic": {
                        "priority": 1,
                        "speed_multiplier": 1.4,
                    },
                    "minecraft:behavior.tempt": {
                        "priority": 3,
                        "speed_multiplier": 1.1,
                        "items": ["pink_paradise:pink_bone"],
                    },
                    "minecraft:behavior.random_stroll": {
                        "priority": 5,
                        "speed_multiplier": 0.8,
                    },
                    "minecraft:behavior.look_at_player": {
                        "priority": 6,
                        "look_distance": 8.0,
                    },
                    "minecraft:behavior.random_look_around": {"priority": 7},
                },
                "events": {
                    "minecraft:entity_spawned": {
                        "add": {"component_groups": ["pink_paradise:wild"]}
                    },
                    "minecraft:on_tame": {
                        "remove": {"component_groups": ["pink_paradise:wild"]},
                        "add": {
                            "component_groups": [
                                "pink_paradise:tamed",
                                "pink_paradise:following",
                            ]
                        },
                    },
                    "pink_paradise:puppy_eyes": {
                        "add": {"component_groups": ["pink_paradise:puppy_eyes"]}
                    },
                    "pink_paradise:stand_up": {
                        "remove": {"component_groups": ["pink_paradise:puppy_eyes"]}
                    },
                    "pink_paradise:chat_sit": {
                        "remove": {"component_groups": ["pink_paradise:following"]},
                        "add": {
                            "component_groups": [
                                "pink_paradise:staying",
                                "pink_paradise:puppy_eyes",
                            ]
                        },
                    },
                    "pink_paradise:chat_stand": {
                        "remove": {
                            "component_groups": [
                                "pink_paradise:staying",
                                "pink_paradise:puppy_eyes",
                            ]
                        },
                        "add": {"component_groups": ["pink_paradise:following"]},
                    },
                },
            },
        },
    )
    dump(
        BP / "spawn_rules" / "flower_dog.json",
        {
            "format_version": "1.8.0",
            "minecraft:spawn_rules": {
                "description": {
                    "identifier": "pink_paradise:flower_dog",
                    "population_control": "animal",
                },
                "conditions": [
                    {
                        "minecraft:spawns_on_surface": {},
                        "minecraft:spawns_on_block_filter": [
                            "minecraft:grass_block",
                            "minecraft:podzol",
                            "minecraft:dirt",
                        ],
                        "minecraft:brightness_filter": {
                            "min": 0,
                            "max": 15,
                            "adjust_for_weather": False,
                        },
                        "minecraft:weight": {"default": 24},
                        "minecraft:density_limit": {"surface": 12},
                        "minecraft:herd": {"min_size": 2, "max_size": 5},
                        "minecraft:biome_filter": {
                            "any_of": [
                                {"test": "has_biome_tag", "value": "plains"},
                                {"test": "has_biome_tag", "value": "forest"},
                            ]
                        },
                    }
                ],
            },
        },
    )
    dump(
        BP / "loot_tables" / "entities" / "flower_dog.json",
        {
            "pools": [
                {
                    "rolls": 1,
                    "entries": [
                        {
                            "type": "item",
                            "name": "pink_paradise:pink_bone",
                            "weight": 1,
                            "functions": [
                                {
                                    "function": "set_count",
                                    "count": 1,
                                }
                            ],
                        }
                    ],
                },
                {
                    "rolls": 1,
                    "entries": [
                        {
                            "type": "item",
                            "name": "minecraft:pink_petals",
                            "weight": 1,
                            "functions": [
                                {
                                    "function": "set_count",
                                    "count": {"min": 0, "max": 1},
                                }
                            ],
                        }
                    ],
                },
            ]
        },
    )

    flower_dog_texture(RP / "textures" / "entity" / "flower_dog" / "flower_dog.png")
    flower_dog_texture(
        RP / "textures" / "entity" / "flower_dog" / "flower_dog_puppy.png",
        puppy_eyes=True,
    )
    pink_bone_texture(RP / "textures" / "items" / "pink_bone.png")
    dump(
        BP / "items" / "pink_bone.json",
        {
            "format_version": "1.21.30",
            "minecraft:item": {
                "description": {
                    "identifier": "pink_paradise:pink_bone",
                    "menu_category": {"category": "items"},
                },
                "components": {
                    "minecraft:icon": {"textures": {"default": "pink_bone"}},
                    "minecraft:max_stack_size": 64,
                    "minecraft:display_name": {"value": "Pink Bone"},
                },
            },
        },
    )
    dump(
        RP / "models" / "entity" / "flower_dog.geo.json",
        {
            "format_version": "1.12.0",
            "minecraft:geometry": [
                {
                    "description": {
                        "identifier": "geometry.pink_paradise.flower_dog",
                        "texture_width": 64,
                        "texture_height": 64,
                        "visible_bounds_width": 2,
                        "visible_bounds_height": 2,
                        "visible_bounds_offset": [0, 0.8, 0],
                    },
                    "bones": [
                        {
                            "name": "body",
                            "pivot": [0, 7, 0],
                            "cubes": [cube([-3, 5, -5], [6, 5, 10], [16, 20])],
                        },
                        {
                            "name": "head",
                            "parent": "body",
                            "pivot": [0, 10, -5],
                            "cubes": [cube([-2.5, 8, -9], [5, 5, 4], [16, 36])],
                        },
                        {
                            "name": "snout",
                            "parent": "head",
                            "pivot": [0, 9.5, -9],
                            "cubes": [cube([-1.5, 8.4, -11.2], [3, 2, 2.4], [36, 36])],
                        },
                        {
                            "name": "ear_left",
                            "parent": "head",
                            "pivot": [1.6, 13, -7],
                            "cubes": [cube([0.8, 12.6, -8], [1.6, 2.2, 1], [48, 36])],
                        },
                        {
                            "name": "ear_right",
                            "parent": "head",
                            "pivot": [-1.6, 13, -7],
                            "cubes": [cube([-2.4, 12.6, -8], [1.6, 2.2, 1], [48, 36])],
                        },
                        {
                            "name": "flower",
                            "parent": "head",
                            "pivot": [0, 13, -7],
                            "cubes": [
                                cube([-1, 12.8, -8.2], [2, 1.2, 2], [4, 4]),
                                cube([-2.4, 13.1, -7.6], [1.4, 0.6, 1.4], [0, 0]),
                                cube([1.0, 13.1, -7.6], [1.4, 0.6, 1.4], [0, 0]),
                                cube([-0.7, 13.1, -9.2], [1.4, 0.6, 1.4], [0, 0]),
                                cube([-0.7, 13.1, -6.2], [1.4, 0.6, 1.4], [0, 0]),
                            ],
                        },
                        {
                            "name": "leg_front_left",
                            "parent": "body",
                            "pivot": [1.8, 5, -3.2],
                            "cubes": [cube([0.8, 0, -4.2], [2, 5, 2], [16, 48])],
                        },
                        {
                            "name": "leg_front_right",
                            "parent": "body",
                            "pivot": [-1.8, 5, -3.2],
                            "cubes": [cube([-2.8, 0, -4.2], [2, 5, 2], [16, 48])],
                        },
                        {
                            "name": "leg_back_left",
                            "parent": "body",
                            "pivot": [1.8, 5, 3.4],
                            "cubes": [cube([0.8, 0, 2.4], [2, 5, 2], [24, 48])],
                        },
                        {
                            "name": "leg_back_right",
                            "parent": "body",
                            "pivot": [-1.8, 5, 3.4],
                            "cubes": [cube([-2.8, 0, 2.4], [2, 5, 2], [24, 48])],
                        },
                        {
                            "name": "tail",
                            "parent": "body",
                            "pivot": [0, 9, 5],
                            "cubes": [cube([-1, 8.2, 4.6], [2, 2, 4], [36, 48])],
                        },
                        {
                            "name": "fur_back",
                            "parent": "body",
                            "pivot": [0, 10, 1],
                            "cubes": [
                                cube([-2.2, 9.6, -1.5], [1.2, 1.4, 1.2], [20, 22]),
                                cube([1.0, 9.6, 0.4], [1.2, 1.4, 1.2], [20, 22]),
                                cube([-0.6, 9.8, 2.2], [1.2, 1.6, 1.2], [20, 22]),
                            ],
                        },
                        {
                            "name": "fur_chest",
                            "parent": "body",
                            "pivot": [0, 8, -4],
                            "cubes": [cube([-1.6, 5.2, -5.6], [3.2, 2.2, 1.0], [24, 28])],
                        },
                    ],
                }
            ],
        },
    )
    dump(
        RP / "animations" / "flower_dog.animation.json",
        {
            "format_version": "1.8.0",
            "animations": {
                "animation.pink_paradise.flower_dog.look": {
                    "loop": True,
                    "bones": {
                        "head": {
                            "rotation": [
                                "query.target_x_rotation",
                                "query.target_y_rotation",
                                0,
                            ]
                        }
                    },
                },
                "animation.pink_paradise.flower_dog.walk": {
                    "loop": True,
                    "bones": {
                        "leg_front_left": {
                            "rotation": ["math.sin(query.anim_time * 360) * 32", 0, 0]
                        },
                        "leg_back_right": {
                            "rotation": ["math.sin(query.anim_time * 360) * 32", 0, 0]
                        },
                        "leg_front_right": {
                            "rotation": [
                                "math.sin(query.anim_time * 360 + 180) * 32",
                                0,
                                0,
                            ]
                        },
                        "leg_back_left": {
                            "rotation": [
                                "math.sin(query.anim_time * 360 + 180) * 32",
                                0,
                                0,
                            ]
                        },
                    },
                },
                "animation.pink_paradise.flower_dog.tail": {
                    "loop": True,
                    "bones": {
                        "tail": {
                            "rotation": [
                                -18,
                                "math.sin(query.anim_time * 420) * 18",
                                0,
                            ]
                        }
                    },
                },
                "animation.pink_paradise.flower_dog.sit": {
                    "loop": True,
                    "bones": {
                        "body": {
                            "rotation": [-28, 0, 0],
                            "position": [0, -2.2, 1.2],
                        },
                        "leg_front_left": {"rotation": [18, 0, 0]},
                        "leg_front_right": {"rotation": [18, 0, 0]},
                        "leg_back_left": {"rotation": [-72, 0, 0]},
                        "leg_back_right": {"rotation": [-72, 0, 0]},
                    },
                },
                "animation.pink_paradise.flower_dog.puppy_eyes": {
                    "loop": True,
                    "animation_length": 1.2,
                    "bones": {
                        "head": {
                            "rotation": {
                                "0.0": [-6, 0, 8],
                                "0.6": [-10, 0, -8],
                                "1.2": [-6, 0, 8],
                            }
                        },
                        "ear_left": {"rotation": [28, 0, -18]},
                        "ear_right": {"rotation": [28, 0, 18]},
                    },
                },
            },
        },
    )
    dump(
        RP / "render_controllers" / "flower_dog.render_controllers.json",
        {
            "format_version": "1.10.0",
            "render_controllers": {
                "controller.render.pink_paradise.flower_dog": {
                    "geometry": "Geometry.default",
                    "materials": [{"*": "Material.default"}],
                    "textures": [
                        "query.is_sitting || query.mark_variant == 1 ? Texture.puppy : Texture.default"
                    ],
                }
            },
        },
    )
    dump(
        RP / "entity" / "flower_dog.entity.json",
        {
            "format_version": "1.10.0",
            "minecraft:client_entity": {
                "description": {
                    "identifier": "pink_paradise:flower_dog",
                    "materials": {"default": "entity_alphatest"},
                    "textures": {
                        "default": "textures/entity/flower_dog/flower_dog",
                        "puppy": "textures/entity/flower_dog/flower_dog_puppy",
                    },
                    "geometry": {"default": "geometry.pink_paradise.flower_dog"},
                    "animations": {
                        "look": "animation.pink_paradise.flower_dog.look",
                        "walk": "animation.pink_paradise.flower_dog.walk",
                        "tail": "animation.pink_paradise.flower_dog.tail",
                        "sit": "animation.pink_paradise.flower_dog.sit",
                        "puppy_eyes": "animation.pink_paradise.flower_dog.puppy_eyes",
                    },
                    "scripts": {
                        "animate": [
                            {
                                "look": "!query.is_sitting && query.mark_variant != 1"
                            },
                            "tail",
                            {
                                "walk": "query.modified_move_speed * (!query.is_sitting && query.mark_variant != 1)"
                            },
                            {
                                "sit": "query.is_sitting || query.mark_variant == 1"
                            },
                            {
                                "puppy_eyes": "query.is_sitting || query.mark_variant == 1"
                            },
                        ]
                    },
                    "render_controllers": [
                        "controller.render.pink_paradise.flower_dog"
                    ],
                    "spawn_egg": {
                        "base_color": "#FF6EB4",
                        "overlay_color": "#FFE14A",
                    },
                }
            },
        },
    )
    (RP / "texts").mkdir(parents=True, exist_ok=True)
    (RP / "texts" / "languages.json").write_text('["en_US"]\n')
    (RP / "texts" / "en_US.lang").write_text(
        "entity.pink_paradise:flower_dog.name=Pink Flower Dog\n"
        "item.spawn_egg.entity.pink_paradise:flower_dog.name=Pink Flower Dog Spawn Egg\n"
        "item.pink_paradise:pink_bone.name=Pink Bone\n"
        "item.pink_paradise:pink_bone=Pink Bone\n"
        "item.pink_paradise:canvas.name=Canvas\n"
        "item.pink_paradise:canvas=Canvas\n"
        "item.pink_paradise:paintbrush.name=Paintbrush\n"
        "item.pink_paradise:paintbrush=Paintbrush\n"
        "tile.pink_paradise:pixel.name=Canvas Pixel\n"
    )


PAINT_COLORS = [
    ("white", (245, 245, 245)),
    ("pink", (255, 120, 180)),
    ("red", (214, 48, 72)),
    ("orange", (240, 140, 48)),
    ("yellow", (244, 212, 64)),
    ("green", (72, 168, 88)),
    ("blue", (64, 112, 214)),
    ("purple", (148, 84, 196)),
    ("brown", (132, 84, 52)),
    ("black", (32, 28, 36)),
]


def solid_rgba_png(path: Path, rgb, size: int = 16) -> None:
    write_png(path, size, size, bytes((*rgb, 255)) * (size * size), 6)


def canvas_item_texture(path: Path) -> None:
    size = 16
    pixels = bytearray()
    for y in range(size):
        for x in range(size):
            if x in (1, 14) or y in (1, 14):
                pixels.extend((168, 112, 72, 255))
            elif 2 <= x <= 13 and 2 <= y <= 13:
                pixels.extend((255, 236, 244, 255))
            else:
                pixels.extend((0, 0, 0, 0))
    write_png(path, size, size, bytes(pixels), 6)


def paintbrush_texture(path: Path) -> None:
    size = 16
    pixels = bytearray([0, 0, 0, 0] * (size * size))

    def put(px, py, rgba):
        i = (py * size + px) * 4
        pixels[i : i + 4] = bytes(rgba)

    for i in range(10):
        put(3 + i, 12 - i, (196, 148, 84, 255))
        put(4 + i, 12 - i, (168, 112, 64, 255))
    for x, y in ((12, 2), (13, 2), (12, 3), (13, 3), (11, 3), (14, 3), (12, 4), (13, 4)):
        put(x, y, (255, 105, 180, 255))
    write_png(path, size, size, bytes(pixels), 6)


def write_painting() -> None:
    terrain = cherry_terrain()
    for index, (name, rgb) in enumerate(PAINT_COLORS):
        solid_rgba_png(RP / "textures" / "blocks" / f"pixel_{name}.png", rgb)
        terrain["texture_data"][f"pink_paradise:pixel_{index}"] = {
            "textures": f"textures/blocks/pixel_{name}"
        }
    dump(RP / "textures" / "terrain_texture.json", terrain)
    canvas_item_texture(RP / "textures" / "items" / "canvas.png")
    paintbrush_texture(RP / "textures" / "items" / "paintbrush.png")

    for identifier, icon in (
        ("pink_paradise:canvas", "canvas"),
        ("pink_paradise:paintbrush", "paintbrush"),
    ):
        dump(
            BP / "items" / f"{icon}.json",
            {
                "format_version": "1.21.30",
                "minecraft:item": {
                    "description": {
                        "identifier": identifier,
                        "menu_category": {"category": "items"},
                    },
                    "components": {
                        "minecraft:icon": {"textures": {"default": icon}},
                        "minecraft:max_stack_size": 64 if icon == "canvas" else 1,
                    },
                },
            },
        )

    permutations = []
    for index in range(1, len(PAINT_COLORS)):
        permutations.append(
            {
                "condition": f"q.block_state('pink_paradise:color') == {index}",
                "components": {
                    "minecraft:material_instances": {
                        "*": {
                            "texture": f"pink_paradise:pixel_{index}",
                            "render_method": "opaque",
                        }
                    }
                },
            }
        )
    dump(
        BP / "blocks" / "pixel.json",
        {
            "format_version": "1.21.0",
            "minecraft:block": {
                "description": {
                    "identifier": "pink_paradise:pixel",
                    "menu_category": {"category": "construction"},
                    "states": {
                        "pink_paradise:color": list(range(len(PAINT_COLORS)))
                    },
                },
                "components": {
                    "minecraft:geometry": "minecraft:geometry.full_block",
                    "minecraft:material_instances": {
                        "*": {
                            "texture": "pink_paradise:pixel_0",
                            "render_method": "opaque",
                        }
                    },
                    "minecraft:destructible_by_mining": {"seconds_to_destroy": 0.3},
                    "minecraft:light_dampening": 15,
                    "minecraft:loot": "loot_tables/blocks/pixel.json",
                },
                "permutations": permutations,
            },
        },
    )

    script = r'''import { world, system, BlockPermutation } from "@minecraft/server";

const COLORS = ["white", "pink", "red", "orange", "yellow", "green", "blue", "purple", "brown", "black"];
const CHERRY = "minecraft:cherry_grove";
const moving = new Set();

function currentColor(player) {
  const value = player.getDynamicProperty("pink_paradise:paint");
  return typeof value === "number" ? value : 1;
}

function isOverworld(dimension) {
  return dimension.id === "minecraft:overworld" || dimension.id === "overworld";
}

function biomeId(dimension, location) {
  try {
    if (!dimension.isChunkLoaded(location)) return "";
    return dimension.getBiome(location).id;
  } catch (e) {
    return "";
  }
}

function areaId(player) {
  return "pp_" + String(player.id).replace(/[^a-zA-Z0-9]/g, "").slice(-16);
}

async function sendToCherryGrove(player) {
  if (!player || !player.isValid || !isOverworld(player.dimension)) return;
  if (moving.has(player.id)) return;
  const here = {
    x: Math.floor(player.location.x),
    y: Math.floor(player.location.y),
    z: Math.floor(player.location.z),
  };
  if (biomeId(player.dimension, here) === CHERRY) return;

  moving.add(player.id);
  const ticket = areaId(player);
  try {
    let found;
    try {
      found = player.dimension.calculateClosestBiomeFromSeed(player.location, CHERRY);
    } catch (e) {
      found = undefined;
    }
    if (!found) {
      player.sendMessage("No cherry grove was found in this world, so spawn stayed where it was.");
      return;
    }
    const originX = Math.floor(found.x);
    const originZ = Math.floor(found.z);
    if (world.tickingAreaManager.hasTickingArea(ticket)) {
      world.tickingAreaManager.removeTickingArea(ticket);
    }
    await world.tickingAreaManager.createTickingArea(ticket, {
      dimension: player.dimension,
      from: { x: originX - 16, y: -64, z: originZ - 16 },
      to: { x: originX + 16, y: 319, z: originZ + 16 },
    });
    if (!player.isValid) return;
    let landing;
    for (let radius = 0; radius <= 16 && !landing; radius += 4) {
      for (let dx = -radius; dx <= radius && !landing; dx += 4) {
        for (let dz = -radius; dz <= radius && !landing; dz += 4) {
          if (radius > 0 && Math.abs(dx) !== radius && Math.abs(dz) !== radius) continue;
          const x = originX + dx;
          const z = originZ + dz;
          const top = player.dimension.getTopmostBlock({ x, z });
          if (!top || top.isLiquid) continue;
          const y = top.location.y + 1;
          if (biomeId(player.dimension, { x, y, z }) === CHERRY) {
            landing = { x: x + 0.5, y, z: z + 0.5 };
          }
        }
      }
    }
    if (!landing) {
      player.sendMessage("The closest cherry grove could not be confirmed after loading, so spawn stayed where it was.");
      return;
    }
    player.teleport(landing, { dimension: player.dimension });
    player.sendMessage("You arrived in a cherry grove.");
  } catch (e) {
    if (player.isValid) player.sendMessage("Cherry grove spawn could not finish, so you stayed where you were.");
  } finally {
    moving.delete(player.id);
    try {
      if (world.tickingAreaManager.hasTickingArea(ticket)) {
        world.tickingAreaManager.removeTickingArea(ticket);
      }
    } catch (e) {}
  }
}

world.afterEvents.playerSpawn.subscribe((event) => {
  const player = event.player;
  system.runTimeout(() => {
    void sendToCherryGrove(player);
  }, 20);
});

function placeCanvas(player, block) {
  const origin = block.location;
  const facing = player.getViewDirection();
  const alongX = Math.abs(facing.x) < Math.abs(facing.z);
  let placed = 0;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const x = alongX ? origin.x + col - 3 : origin.x;
      const z = alongX ? origin.z : origin.z + col - 3;
      const y = origin.y + 1 + row;
      try {
        const target = player.dimension.getBlock({ x, y, z });
        if (target && (target.isAir || target.typeId === "pink_paradise:pixel")) {
          target.setPermutation(BlockPermutation.resolve("pink_paradise:pixel", { "pink_paradise:color": 0 }));
          placed++;
        }
      } catch (e) {}
    }
  }
  if (placed === 0) {
    player.sendMessage("The canvas needs an open 8 by 8 space above that block.");
    return;
  }
  player.sendMessage("Canvas placed. Paint pixels with the brush. Sneak and use the brush on a block to change color.");
}

function cycleColor(player) {
  const next = (currentColor(player) + 1) % COLORS.length;
  player.setDynamicProperty("pink_paradise:paint", next);
  player.sendMessage("Paintbrush color: " + COLORS[next]);
}

world.afterEvents.playerInteractWithBlock.subscribe((event) => {
  const player = event.player;
  const item = event.itemStack;
  if (!player || !item || !event.isFirstEvent) return;
  if (item.typeId === "pink_paradise:canvas") {
    placeCanvas(player, event.block);
    return;
  }
  if (item.typeId !== "pink_paradise:paintbrush") return;
  if (player.isSneaking) {
    cycleColor(player);
    return;
  }
  if (event.block.typeId !== "pink_paradise:pixel") return;
  const color = currentColor(player);
  event.block.setPermutation(BlockPermutation.resolve("pink_paradise:pixel", { "pink_paradise:color": color }));
});

const DOG = "pink_paradise:flower_dog";
const DOG_HELP = "Pink Flower Dog tricks: sit, stay, stand, follow, come, jump, spin, bark, look, dance, go north, go south, go east, go west. Say anything else and it will try.";

function ownedDogs(player) {
  const dogs = [];
  for (const dimensionId of ["overworld", "nether", "the_end"]) {
    let dimension;
    try {
      dimension = world.getDimension(dimensionId);
    } catch (e) {
      continue;
    }
    for (const dog of dimension.getEntities({ type: DOG })) {
      if (!dog.isValid) continue;
      const tamed = dog.getComponent("minecraft:is_tamed");
      if (tamed && tamed.tamedToPlayerId === player.id) dogs.push(dog);
    }
  }
  return dogs;
}

function dogName(dog) {
  return dog.nameTag && dog.nameTag.length > 0 ? dog.nameTag : "Pink Flower Dog";
}

function distanceTo(dog, player) {
  const dx = dog.location.x - player.location.x;
  const dy = dog.location.y - player.location.y;
  const dz = dog.location.z - player.location.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function standDog(dog) {
  dog.triggerEvent("pink_paradise:chat_stand");
  dog.isSneaking = false;
}

function sitDog(dog) {
  dog.triggerEvent("pink_paradise:chat_sit");
  dog.isSneaking = true;
}

function comeDog(dog, player) {
  standDog(dog);
  if (dog.dimension.id !== player.dimension.id || distanceTo(dog, player) > 12) {
    dog.teleport(
      { x: player.location.x + 1, y: player.location.y, z: player.location.z },
      { dimension: player.dimension }
    );
  }
}

function stepDog(dog, dx, dz) {
  standDog(dog);
  const target = {
    x: dog.location.x + dx,
    y: dog.location.y,
    z: dog.location.z + dz,
  };
  if (!dog.tryTeleport(target)) {
    dog.applyImpulse({ x: dx * 0.2, y: 0, z: dz * 0.2 });
  }
}

function hasWord(text, words) {
  return words.some((word) => text === word || text.includes(" " + word) || text.startsWith(word + " ") || text.endsWith(" " + word) || text.includes(" " + word + " "));
}

function runDogCommand(player, dog, raw) {
  const text = raw.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  const name = dogName(dog);
  if (!text || text === "help" || text === "tricks") {
    player.sendMessage(DOG_HELP);
    return;
  }
  if (hasWord(text, ["sit", "stay", "down"])) {
    sitDog(dog);
    player.sendMessage(name + " sits and stays.");
    return;
  }
  if (hasWord(text, ["come", "here"])) {
    comeDog(dog, player);
    player.sendMessage(name + " comes to you.");
    return;
  }
  if (hasWord(text, ["follow", "heel"])) {
    standDog(dog);
    player.sendMessage(name + " follows you.");
    return;
  }
  if (hasWord(text, ["stand", "up"])) {
    standDog(dog);
    player.sendMessage(name + " stands up.");
    return;
  }
  if (hasWord(text, ["jump", "hop"])) {
    standDog(dog);
    dog.applyImpulse({ x: 0, y: 0.45, z: 0 });
    player.sendMessage(name + " jumps.");
    return;
  }
  if (hasWord(text, ["spin", "turn"])) {
    const rotation = dog.getRotation();
    dog.setRotation({ x: rotation.x, y: rotation.y + 180 });
    player.sendMessage(name + " spins.");
    return;
  }
  if (hasWord(text, ["bark", "speak", "woof"])) {
    dog.dimension.playSound("mob.wolf.bark", dog.location);
    player.sendMessage(name + " barks.");
    return;
  }
  if (hasWord(text, ["look", "watch"])) {
    dog.lookAt(player.getHeadLocation());
    player.sendMessage(name + " looks at you.");
    return;
  }
  if (hasWord(text, ["dance"])) {
    standDog(dog);
    dog.applyImpulse({ x: 0, y: 0.35, z: 0 });
    const rotation = dog.getRotation();
    dog.setRotation({ x: rotation.x, y: rotation.y + 90 });
    player.sendMessage(name + " dances.");
    return;
  }
  if (text.includes("go north") || text === "north") {
    stepDog(dog, 0, -3);
    player.sendMessage(name + " goes north.");
    return;
  }
  if (text.includes("go south") || text === "south") {
    stepDog(dog, 0, 3);
    player.sendMessage(name + " goes south.");
    return;
  }
  if (text.includes("go east") || text === "east") {
    stepDog(dog, 3, 0);
    player.sendMessage(name + " goes east.");
    return;
  }
  if (text.includes("go west") || text === "west") {
    stepDog(dog, -3, 0);
    player.sendMessage(name + " goes west.");
    return;
  }
  if (text.startsWith("say ")) {
    dog.dimension.playSound("mob.wolf.bark", dog.location);
    player.sendMessage(name + ": " + raw.trim().slice(4));
    return;
  }
  dog.lookAt(player.getHeadLocation());
  dog.applyImpulse({ x: 0, y: 0.25, z: 0 });
  player.sendMessage(name + " tries '" + raw.trim() + "', then looks back at you.");
}

function handleDogChat(player, message) {
  if (!player || !player.isValid) return;
  const dogs = ownedDogs(player);
  if (dogs.length === 0) return;
  for (const dog of dogs) {
    try {
      runDogCommand(player, dog, message);
    } catch (e) {
      player.sendMessage(dogName(dog) + " could not do that.");
    }
  }
}

if (world.afterEvents.chatSend) {
  world.afterEvents.chatSend.subscribe((event) => {
    handleDogChat(event.sender, event.message);
  });
} else if (world.beforeEvents.chatSend) {
  world.beforeEvents.chatSend.subscribe((event) => {
    const player = event.sender;
    const message = event.message;
    system.run(() => handleDogChat(player, message));
  });
}
'''
    script_path = BP / "scripts" / "main.js"
    script_path.parent.mkdir(parents=True, exist_ok=True)
    script_path.write_text(script)
    dump(
        BP / "loot_tables" / "blocks" / "pixel.json",
        {"pools": []},
    )
    dump(
        BP / "recipes" / "canvas.json",
        {
            "format_version": "1.20.10",
            "minecraft:recipe_shaped": {
                "description": {"identifier": "pink_paradise:canvas"},
                "tags": ["crafting_table"],
                "pattern": ["ppp", "p p", "ppp"],
                "key": {"p": {"item": "minecraft:paper"}},
                "unlock": [{"item": "minecraft:paper"}],
                "result": {"item": "pink_paradise:canvas"},
            },
        },
    )
    dump(
        BP / "recipes" / "paintbrush.json",
        {
            "format_version": "1.20.10",
            "minecraft:recipe_shaped": {
                "description": {"identifier": "pink_paradise:paintbrush"},
                "tags": ["crafting_table"],
                "pattern": ["  d", " s ", "s  "],
                "key": {
                    "d": {"item": "minecraft:pink_dye"},
                    "s": {"item": "minecraft:stick"},
                },
                "unlock": [{"item": "minecraft:pink_dye"}],
                "result": {"item": "pink_paradise:paintbrush"},
            },
        },
    )

    manifest_path = BP / "manifest.json"
    manifest = json.loads(manifest_path.read_text())
    manifest["header"]["min_engine_version"] = [1, 26, 70]
    modules = [m for m in manifest["modules"] if m.get("type") != "script"]
    modules.append(
        {
            "type": "script",
            "language": "javascript",
            "uuid": "1e541158-00b0-4358-aa69-26ba782bf6a7",
            "entry": "scripts/main.js",
            "version": [1, 0, 0],
        }
    )
    manifest["modules"] = modules
    deps = [
        d
        for d in manifest.get("dependencies", [])
        if d.get("module_name") != "@minecraft/server"
    ]
    deps.append({"module_name": "@minecraft/server", "version": "beta"})
    manifest["dependencies"] = deps
    dump(manifest_path, manifest)


def read_png_rgba(data: bytes) -> tuple[int, int, bytes]:
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("not a png")
    pos = 8
    width = height = None
    color_type = None
    raw = b""
    while pos < len(data):
        length = struct.unpack(">I", data[pos : pos + 4])[0]
        tag = data[pos + 4 : pos + 8]
        chunk = data[pos + 8 : pos + 8 + length]
        pos += 12 + length
        if tag == b"IHDR":
            width, height, bit_depth, color_type, _, _, interlace = struct.unpack(
                ">IIBBBBB", chunk
            )
            if bit_depth != 8 or interlace != 0 or color_type not in (2, 6):
                raise ValueError("unsupported png")
        elif tag == b"IDAT":
            raw += chunk
        elif tag == b"IEND":
            break
    if width is None or height is None or color_type is None:
        raise ValueError("png missing header")
    channels = 4 if color_type == 6 else 3
    stride = width * channels
    decoded = zlib.decompress(raw)
    rows = []
    prev = bytearray(stride)
    offset = 0
    for _ in range(height):
        filter_type = decoded[offset]
        scan = bytearray(decoded[offset + 1 : offset + 1 + stride])
        offset += 1 + stride
        for i in range(stride):
            left = scan[i - channels] if i >= channels else 0
            up = prev[i]
            up_left = prev[i - channels] if i >= channels else 0
            if filter_type == 1:
                scan[i] = (scan[i] + left) & 255
            elif filter_type == 2:
                scan[i] = (scan[i] + up) & 255
            elif filter_type == 3:
                scan[i] = (scan[i] + ((left + up) // 2)) & 255
            elif filter_type == 4:
                estimate = left + up - up_left
                pa, pb, pc = abs(estimate - left), abs(estimate - up), abs(estimate - up_left)
                nearest = left if pa <= pb and pa <= pc else (up if pb <= pc else up_left)
                scan[i] = (scan[i] + nearest) & 255
            elif filter_type != 0:
                raise ValueError("bad png filter")
        rows.append(bytes(scan))
        prev = scan
    pixels = bytearray()
    for row in rows:
        if channels == 4:
            pixels.extend(row)
        else:
            for i in range(0, len(row), 3):
                pixels.extend((row[i], row[i + 1], row[i + 2], 255))
    return width, height, bytes(pixels)


def pink_creeper_pixels(width: int, height: int, pixels: bytes) -> bytes:
    out = bytearray()
    for y in range(height):
        for x in range(width):
            i = (y * width + x) * 4
            r, g, b, a = pixels[i : i + 4]
            if a == 0:
                out.extend((0, 0, 0, 0))
                continue
            # Keep the original shading, then shift it onto a hot pink palette.
            luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
            strand = ((x * 3 + y * 5) % 7) / 6
            tone = min(1.0, max(0.0, luma * 0.82 + strand * 0.18))
            pink_r = int(132 + tone * 123)
            pink_g = int(18 + tone * 132)
            pink_b = int(78 + tone * 132)
            out.extend((pink_r, pink_g, pink_b, a))
    return bytes(out)


def write_pink_creeper() -> None:
    targets = (
        ("textures/entity/creeper/creeper.png", RP / "textures" / "entity" / "creeper" / "creeper.png"),
        (
            "textures/entity/creeper/creeper_armor.png",
            RP / "textures" / "entity" / "creeper" / "creeper_armor.png",
        ),
        ("textures/items/egg_creeper.png", RP / "textures" / "items" / "egg_creeper.png"),
    )
    for source, dest in targets:
        width, height, pixels = read_png_rgba(fetch(source))
        write_png(dest, width, height, pink_creeper_pixels(width, height, pixels), 6)
    creeper_dir = RP / "textures" / "entity" / "creeper"
    (creeper_dir / "creeper.texture_set.json").write_bytes(
        fetch("textures/entity/creeper/creeper.texture_set.json")
    )
    (creeper_dir / "creeper_armor.texture_set.json").write_bytes(
        fetch("textures/entity/creeper/creeper_armor.texture_set.json")
    )


def main() -> None:
    write_grass()
    dump(RP / "textures" / "item_texture.json", cherry_items())
    write_boats()
    write_sign_textures()
    write_features()
    write_flower_dog()
    write_painting()
    write_pink_creeper()
    print(f"tree features: {len(TREE_FEATURES)}")
    print("flower dog: pink_paradise:flower_dog")
    print("painting: canvas and paintbrush")
    print("dog chat: owned pink flower dogs")
    print("creeper: hot pink")


if __name__ == "__main__":
    main()
