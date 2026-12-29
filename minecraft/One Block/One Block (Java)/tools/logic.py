"""Pure copies of the One Block roll rules, used to test the datapack spec."""

import random

from phases import CHEST_EVERY, COUNT_WEIGHTS, PHASE_LENGTH, SINGLE, TOOL_EVERY


def roll_count(rng=random):
    total = sum(COUNT_WEIGHTS)
    roll = rng.randrange(total)
    for count, weight in enumerate(COUNT_WEIGHTS, start=1):
        roll -= weight
        if roll < 0:
            return count
    return 1


def next_counters(kind, chest, tool):
    """Return chest and tool gaps after a roll. Food does not advance the chest gap."""
    if kind == "food":
        return chest, tool + 1
    if kind == "tool":
        advanced = chest + 1
        return (CHEST_EVERY - 1 if advanced >= CHEST_EVERY else advanced), 0
    if kind == "chest":
        return 0, tool + 1
    return chest + 1, tool + 1


def roll_kind(phase, chest, tool, rng=random):
    """Pick the result. Tool, food, and the phase chest win before mobs and blocks."""
    if tool + 1 >= TOOL_EVERY:
        return "tool"
    if rng.random() < 0.005:
        return "food"
    if chest + 1 >= CHEST_EVERY:
        return "chest"
    if phase.get("villager") and rng.random() < 0.01:
        return "villager"
    if rng.random() < 0.005:
        return "trader"
    mob_chance = 0.15 if phase.get("hostile_common") else 0.08
    if rng.random() < mob_chance:
        return "mob"
    return "block"


def _chest_entry(entry, rng):
    item_id = entry["id"]
    if item_id == "leather":
        return {"leather": True, "single": True}
    if item_id == "potion":
        return {"id": "potion", "single": True}
    single = item_id in SINGLE
    return {"id": item_id, "single": single, "amount": 1 if single else roll_count(rng)}


def phase_chest_items(phase, rng=random):
    ordinary = [entry for entry in phase["chest"] if not entry["rare"]]
    order = ordinary[:]
    rng.shuffle(order)
    kept = []
    skipped = []
    for entry in order:
        if rng.random() > 0.6:
            skipped.append(entry)
        else:
            kept.append(_chest_entry(entry, rng))
    while len(kept) < 7 and skipped:
        kept.append(_chest_entry(skipped.pop(rng.randrange(len(skipped))), rng))
    for entry in phase["chest"]:
        if entry["rare"] and rng.random() <= 0.12:
            kept.append(_chest_entry(entry, rng))
    return kept


def tool_materials(rng=random):
    roll = rng.randrange(100)
    cuts = (25, 25, 20, 20, 7, 3)
    for index, weight in enumerate(cuts):
        roll -= weight
        if roll < 0:
            return index
    return 0


ARMOR = ("leather", "chainmail", "golden", "iron", "diamond", "netherite")
TOOLS = ("wooden", "stone", "golden", "iron", "diamond", "netherite")
ARMOR_PIECES = ("helmet", "chestplate", "leggings", "boots")
TOOL_PIECES = ("sword", "axe", "pickaxe")


def tool_chest_items(rng=random):
    items = [f"minecraft:{ARMOR[tool_materials(rng)]}_{piece}" for piece in ARMOR_PIECES]
    items.extend(f"minecraft:{TOOLS[tool_materials(rng)]}_{piece}" for piece in TOOL_PIECES)
    return items


def food_chest_items(rng=random):
    items = [
        ("minecraft:bread", roll_count(rng)),
        ("minecraft:cake", 1),
        ("minecraft:potato", roll_count(rng)),
        ("minecraft:carrot", roll_count(rng)),
    ]
    if rng.random() < 0.5:
        items.append(("minecraft:golden_apple", 1))
    return items


def breaks_until_end_city():
    return PHASE_LENGTH * 14
