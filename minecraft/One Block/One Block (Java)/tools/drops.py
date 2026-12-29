"""Bedrock-style drops for the one block, using Java block ids.

The counts and tool rules follow the Bedrock script. Copper stays 2 to 3.
Ores do not grant experience. Melon and magma use their Java ids.
"""

import random

LEAVES = {
    "minecraft:oak_leaves": {"sapling": "minecraft:oak_sapling", "apple": True, "jungle": False},
    "minecraft:dark_oak_leaves": {"sapling": "minecraft:dark_oak_sapling", "apple": True, "jungle": False},
    "minecraft:jungle_leaves": {"sapling": "minecraft:jungle_sapling", "apple": False, "jungle": True},
    "minecraft:spruce_leaves": {"sapling": "minecraft:spruce_sapling", "apple": False, "jungle": False},
}

SAPLING_CHANCE = (0.05, 0.0625, 0.083333336, 0.1)
JUNGLE_SAPLING_CHANCE = (0.025, 0.03125, 0.041666668, 0.05)
STICK_CHANCE = (0.02, 0.022222223, 0.025, 0.033333335)
APPLE_CHANCE = (0.005, 0.0055555557, 0.00625, 0.008333334)

TIER = {
    "minecraft:obsidian": 4,
    "minecraft:crying_obsidian": 4,
    "minecraft:gold_ore": 3,
    "minecraft:deepslate_gold_ore": 3,
    "minecraft:deepslate_diamond_ore": 3,
    "minecraft:emerald_ore": 3,
    "minecraft:deepslate_emerald_ore": 3,
    "minecraft:deepslate_redstone_ore": 3,
    "minecraft:nether_quartz_ore": 3,
    "minecraft:iron_ore": 2,
    "minecraft:deepslate_iron_ore": 2,
    "minecraft:copper_ore": 2,
    "minecraft:deepslate_lapis_ore": 2,
    "minecraft:coal_ore": 1,
    "minecraft:deepslate_coal_ore": 1,
    "minecraft:stone": 1,
    "minecraft:cobblestone": 1,
    "minecraft:andesite": 1,
    "minecraft:granite": 1,
    "minecraft:diorite": 1,
    "minecraft:deepslate": 1,
    "minecraft:cobbled_deepslate": 1,
    "minecraft:deepslate_tiles": 1,
    "minecraft:deepslate_bricks": 1,
    "minecraft:chiseled_deepslate": 1,
    "minecraft:tuff": 1,
    "minecraft:dripstone_block": 1,
    "minecraft:amethyst_block": 1,
    "minecraft:sandstone": 1,
    "minecraft:cut_sandstone": 1,
    "minecraft:smooth_sandstone": 1,
    "minecraft:chiseled_sandstone": 1,
    "minecraft:prismarine": 1,
    "minecraft:prismarine_bricks": 1,
    "minecraft:tube_coral_block": 1,
    "minecraft:netherrack": 1,
    "minecraft:nether_bricks": 1,
    "minecraft:blackstone": 1,
    "minecraft:magma_block": 1,
    "minecraft:end_stone": 1,
    "minecraft:end_stone_bricks": 1,
    "minecraft:purpur_block": 1,
    "minecraft:purpur_pillar": 1,
    "minecraft:packed_ice": 1,
    "minecraft:blue_ice": 1,
}

ORES = {
    "minecraft:coal_ore": {"item": "minecraft:coal", "min": 1, "max": 1},
    "minecraft:deepslate_coal_ore": {"item": "minecraft:coal", "min": 1, "max": 1},
    "minecraft:iron_ore": {"item": "minecraft:raw_iron", "min": 1, "max": 1},
    "minecraft:deepslate_iron_ore": {"item": "minecraft:raw_iron", "min": 1, "max": 1},
    "minecraft:copper_ore": {"item": "minecraft:raw_copper", "min": 2, "max": 3},
    "minecraft:gold_ore": {"item": "minecraft:raw_gold", "min": 1, "max": 1},
    "minecraft:deepslate_gold_ore": {"item": "minecraft:raw_gold", "min": 1, "max": 1},
    "minecraft:deepslate_diamond_ore": {"item": "minecraft:diamond", "min": 1, "max": 1},
    "minecraft:emerald_ore": {"item": "minecraft:emerald", "min": 1, "max": 1},
    "minecraft:deepslate_redstone_ore": {"item": "minecraft:redstone", "min": 4, "max": 5},
    "minecraft:deepslate_lapis_ore": {"item": "minecraft:lapis_lazuli", "min": 4, "max": 9},
    "minecraft:nether_quartz_ore": {"item": "minecraft:quartz", "min": 1, "max": 1},
}


def _roll(rng, low, high):
    return low + rng.randrange(high - low + 1)


def _chance(table, fortune):
    return table[min(fortune, len(table) - 1)]


def fortune_count(base, fortune, rng):
    if fortune <= 0:
        return base
    bonus = rng.randrange(fortune + 2) - 1
    return base * ((0 if bonus < 0 else bonus) + 1)


def _one(item_id, amount=1):
    return [{"id": item_id, "amount": amount}] if amount > 0 else []


def block_drops(block_id, tool, rng=None):
    rng = rng or random
    if block_id in LEAVES:
        return _leaf_drops(block_id, tool, rng)
    if block_id in ("minecraft:grass_block", "minecraft:podzol"):
        return _one(block_id if tool["silk"] else "minecraft:dirt")
    if block_id == "minecraft:stone":
        if tool["tier"] < 1:
            return []
        return _one(block_id if tool["silk"] else "minecraft:cobblestone")
    if block_id == "minecraft:deepslate":
        if tool["tier"] < 1:
            return []
        return _one(block_id if tool["silk"] else "minecraft:cobbled_deepslate")
    if block_id == "minecraft:clay":
        return _one(block_id) if tool["silk"] else _one("minecraft:clay_ball", 4)
    if block_id == "minecraft:melon":
        if tool["silk"]:
            return _one(block_id)
        return _one("minecraft:melon_slice", min(9, _roll(rng, 3, 7) + tool["fortune"]))
    if block_id == "minecraft:snow_block":
        if not tool["shovel"]:
            return []
        return _one(block_id) if tool["silk"] else _one("minecraft:snowball", 4)
    if block_id in ("minecraft:packed_ice", "minecraft:blue_ice"):
        if not tool["silk"] or tool["tier"] < 1:
            return []
        return _one(block_id)
    if block_id == "minecraft:glowstone":
        if tool["silk"]:
            return _one(block_id)
        amount = min(4, fortune_count(_roll(rng, 2, 4), tool["fortune"], rng))
        return _one("minecraft:glowstone_dust", amount)
    if block_id == "minecraft:sea_lantern":
        if tool["silk"]:
            return _one(block_id)
        amount = min(5, fortune_count(_roll(rng, 2, 3), tool["fortune"], rng))
        return _one("minecraft:prismarine_crystals", amount)
    if block_id == "minecraft:tube_coral_block":
        if tool["tier"] < 1:
            return []
        return _one(block_id if tool["silk"] else "minecraft:dead_tube_coral_block")
    if block_id == "minecraft:sculk":
        return _one(block_id) if tool["silk"] else []

    need = TIER.get(block_id, 0)
    if tool["tier"] < need:
        return []
    ore = ORES.get(block_id)
    if ore:
        if tool["silk"]:
            return _one(block_id)
        amount = fortune_count(_roll(rng, ore["min"], ore["max"]), tool["fortune"], rng)
        return _one(ore["item"], amount)
    return _one(block_id)


def _leaf_drops(block_id, tool, rng):
    if tool["shears"] or tool["silk"]:
        return _one(block_id)
    leaf = LEAVES[block_id]
    drops = []
    table = JUNGLE_SAPLING_CHANCE if leaf["jungle"] else SAPLING_CHANCE
    if rng.random() < _chance(table, tool["fortune"]):
        drops.append({"id": leaf["sapling"], "amount": 1})
    if rng.random() < _chance(STICK_CHANCE, tool["fortune"]):
        drops.append({"id": "minecraft:stick", "amount": 1})
    if leaf["apple"] and rng.random() < _chance(APPLE_CHANCE, tool["fortune"]):
        drops.append({"id": "minecraft:apple", "amount": 1})
    return drops


def drop_function(block_id):
    """Commands that give this block's Bedrock drops to the player in @s."""
    if block_id in LEAVES:
        return _leaf_function(block_id)
    if block_id in ("minecraft:grass_block", "minecraft:podzol"):
        return "\n".join([
            f'execute if score @s ob_silk matches 1.. run scoreboard players set #amt ob 1',
            f'execute if score @s ob_silk matches 1.. run function oneblock:queue {{id:"{block_id}"}}',
            "execute if score @s ob_silk matches 1.. run return 0",
            'scoreboard players set #amt ob 1',
            'function oneblock:queue {id:"minecraft:dirt"}',
        ])
    if block_id == "minecraft:stone":
        return _tier_silk_or(block_id, 1, "minecraft:cobblestone")
    if block_id == "minecraft:deepslate":
        return _tier_silk_or(block_id, 1, "minecraft:cobbled_deepslate")
    if block_id == "minecraft:clay":
        return "\n".join([
            f'execute if score @s ob_silk matches 1.. run scoreboard players set #amt ob 1',
            f'execute if score @s ob_silk matches 1.. run function oneblock:queue {{id:"{block_id}"}}',
            "execute if score @s ob_silk matches 1.. run return 0",
            "scoreboard players set #amt ob 4",
            'function oneblock:queue {id:"minecraft:clay_ball"}',
        ])
    if block_id == "minecraft:melon":
        return "\n".join([
            'execute if score @s ob_silk matches 1.. run scoreboard players set #amt ob 1',
            'execute if score @s ob_silk matches 1.. run function oneblock:queue {id:"minecraft:melon"}',
            "execute if score @s ob_silk matches 1.. run return 0",
            "execute store result score #base ob run random value 3..7",
            "scoreboard players operation #base ob += @s ob_fortune",
            "execute if score #base ob matches 10.. run scoreboard players set #base ob 9",
            "scoreboard players operation #amt ob = #base ob",
            'function oneblock:queue {id:"minecraft:melon_slice"}',
        ])
    if block_id == "minecraft:snow_block":
        return "\n".join([
            "execute if score @s ob_shovel matches ..0 run return 0",
            'execute if score @s ob_silk matches 1.. run scoreboard players set #amt ob 1',
            'execute if score @s ob_silk matches 1.. run function oneblock:queue {id:"minecraft:snow_block"}',
            "execute if score @s ob_silk matches 1.. run return 0",
            "scoreboard players set #amt ob 4",
            'function oneblock:queue {id:"minecraft:snowball"}',
        ])
    if block_id in ("minecraft:packed_ice", "minecraft:blue_ice"):
        return "\n".join([
            "execute if score @s ob_silk matches ..0 run return 0",
            "execute if score @s ob_tier matches ..0 run return 0",
            "scoreboard players set #amt ob 1",
            f'function oneblock:queue {{id:"{block_id}"}}',
        ])
    if block_id == "minecraft:glowstone":
        return _capped_fortune(block_id, "minecraft:glowstone_dust", 2, 4, 4)
    if block_id == "minecraft:sea_lantern":
        return _capped_fortune(block_id, "minecraft:prismarine_crystals", 2, 3, 5)
    if block_id == "minecraft:tube_coral_block":
        return _tier_silk_or(block_id, 1, "minecraft:dead_tube_coral_block")
    if block_id == "minecraft:sculk":
        return "\n".join([
            "execute if score @s ob_silk matches ..0 run return 0",
            "scoreboard players set #amt ob 1",
            'function oneblock:queue {id:"minecraft:sculk"}',
        ])
    need = TIER.get(block_id, 0)
    ore = ORES.get(block_id)
    if ore:
        lines = []
        if need:
            lines.append(f"execute if score @s ob_tier matches ..{need - 1} run return 0")
        lines.extend([
            f'execute if score @s ob_silk matches 1.. run scoreboard players set #amt ob 1',
            f'execute if score @s ob_silk matches 1.. run function oneblock:queue {{id:"{block_id}"}}',
            "execute if score @s ob_silk matches 1.. run return 0",
            f"execute store result score #base ob run random value {ore['min']}..{ore['max']}",
            "function oneblock:fortune_apply",
            f'function oneblock:queue {{id:"{ore["item"]}"}}',
        ])
        return "\n".join(lines)
    lines = []
    if need:
        lines.append(f"execute if score @s ob_tier matches ..{need - 1} run return 0")
    lines.append("scoreboard players set #amt ob 1")
    lines.append(f'function oneblock:queue {{id:"{block_id}"}}')
    return "\n".join(lines)


def _tier_silk_or(block_id, need, other):
    return "\n".join([
        f"execute if score @s ob_tier matches ..{need - 1} run return 0",
        "scoreboard players set #amt ob 1",
        f'execute if score @s ob_silk matches 1.. run function oneblock:queue {{id:"{block_id}"}}',
        "execute if score @s ob_silk matches 1.. run return 0",
        f'function oneblock:queue {{id:"{other}"}}',
    ])


def _capped_fortune(block_id, item_id, low, high, cap):
    return "\n".join([
        f'execute if score @s ob_silk matches 1.. run scoreboard players set #amt ob 1',
        f'execute if score @s ob_silk matches 1.. run function oneblock:queue {{id:"{block_id}"}}',
        "execute if score @s ob_silk matches 1.. run return 0",
        f"execute store result score #base ob run random value {low}..{high}",
        "function oneblock:fortune_apply",
        f"execute if score #amt ob matches {cap + 1}.. run scoreboard players set #amt ob {cap}",
        f'function oneblock:queue {{id:"{item_id}"}}',
    ])


def _leaf_function(block_id):
    leaf = LEAVES[block_id]
    sapling = JUNGLE_SAPLING_CHANCE if leaf["jungle"] else SAPLING_CHANCE
    lines = [
        "execute if score @s ob_shears matches 1.. run scoreboard players set #amt ob 1",
        f'execute if score @s ob_shears matches 1.. run function oneblock:queue {{id:"{block_id}"}}',
        "execute if score @s ob_shears matches 1.. run return 0",
        "execute if score @s ob_silk matches 1.. run scoreboard players set #amt ob 1",
        f'execute if score @s ob_silk matches 1.. run function oneblock:queue {{id:"{block_id}"}}',
        "execute if score @s ob_silk matches 1.. run return 0",
        "scoreboard players set #leaf ob 0",
        "execute if score @s ob_fortune matches 1 run scoreboard players set #leaf ob 1",
        "execute if score @s ob_fortune matches 2 run scoreboard players set #leaf ob 2",
        "execute if score @s ob_fortune matches 3.. run scoreboard players set #leaf ob 3",
    ]
    lines.extend(_leaf_roll("#leaf", sapling, leaf["sapling"]))
    lines.extend(_leaf_roll("#leaf", STICK_CHANCE, "minecraft:stick"))
    if leaf["apple"]:
        lines.extend(_leaf_roll("#leaf", APPLE_CHANCE, "minecraft:apple"))
    return "\n".join(lines)


def _leaf_roll(index_score, table, item_id):
    lines = []
    for index, chance in enumerate(table):
        threshold = int(round(chance * 1_000_000))
        lines.append(f"execute if score {index_score} ob matches {index} store result score #roll ob run random value 1..1000000")
        lines.append(f"execute if score {index_score} ob matches {index} if score #roll ob matches 1..{threshold} run scoreboard players set #amt ob 1")
        lines.append(f'execute if score {index_score} ob matches {index} if score #roll ob matches 1..{threshold} run function oneblock:queue {{id:"{item_id}"}}')
    return lines
