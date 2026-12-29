import random
import unittest

import logic
import phases


class PhaseTableTests(unittest.TestCase):
    def test_fifteen_phases_and_shared_length(self):
        self.assertEqual(len(phases.PHASES), 15)
        self.assertEqual(phases.PHASE_LENGTH, 300)
        self.assertEqual(logic.breaks_until_end_city(), 4200)
        self.assertTrue(phases.PHASES[-1].get("endless"))
        self.assertTrue(all(not phase.get("endless") for phase in phases.PHASES[:-1]))

    def test_each_phase_has_blocks_and_both_mob_lists(self):
        for phase in phases.PHASES:
            self.assertGreaterEqual(len(phase["blocks"]), 6, phase["name"])
            self.assertGreaterEqual(len(phase["hostile"]), 2, phase["name"])
            self.assertGreaterEqual(len(phase["passive"]), 2, phase["name"])
            ordinary = [entry for entry in phase["chest"] if not entry["rare"]]
            self.assertGreaterEqual(len(ordinary), 7, phase["name"])

    def test_villagers_stop_after_lush_cave(self):
        for phase in phases.PHASES[:10]:
            self.assertTrue(phase["villager"], phase["name"])
        for phase in phases.PHASES[10:]:
            self.assertFalse(phase["villager"], phase["name"])

    def test_java_ids_differ_from_bedrock_where_required(self):
        blocks = {block for phase in phases.PHASES for block in phase["blocks"]}
        mobs = {mob for phase in phases.PHASES for mob in phase["hostile"] + phase["passive"]}
        self.assertIn("minecraft:melon", blocks)
        self.assertNotIn("minecraft:melon_block", blocks)
        self.assertIn("minecraft:magma_block", blocks)
        self.assertIn("minecraft:zombified_piglin", mobs)
        self.assertIn("minecraft:tropical_fish", mobs)
        self.assertIn("minecraft:happy_ghast", mobs)
        self.assertNotIn("minecraft:warden", mobs)

    def test_early_phases_are_the_quiet_mob_phases(self):
        for phase in phases.PHASES[:3]:
            self.assertFalse(phase["hostile_common"], phase["name"])
        for phase in phases.PHASES[3:]:
            self.assertTrue(phase["hostile_common"], phase["name"])

    def test_weight_ranges_cover_every_number_once(self):
        for phase in phases.PHASES:
            ranges, total = phases.weight_ranges(phase["blocks"])
            covered = []
            for _, start, end, weight in ranges:
                self.assertEqual(end - start + 1, weight)
                covered.extend(range(start, end + 1))
            self.assertEqual(covered, list(range(1, total + 1)))
        meadow, _total = phases.weight_ranges(phases.PHASES[0]["blocks"])
        self.assertGreater(meadow[0][3], meadow[-1][3])
        cavern, _total = phases.weight_ranges(phases.PHASES[3]["blocks"])
        weights = {block_id: weight for block_id, _start, _end, weight in cavern}
        self.assertEqual(weights["minecraft:deepslate_diamond_ore"], 1)
        self.assertGreater(weights["minecraft:deepslate"], weights["minecraft:deepslate_diamond_ore"])

    def test_objective_names_fit_scoreboards(self):
        for index, _block in enumerate(phases.tracked_blocks()):
            name = phases.objective_for(index)
            self.assertLessEqual(len(name), 16)


class RuleTests(unittest.TestCase):
    def test_stack_count_matches_the_weight_table(self):
        self.assertEqual(sum(phases.COUNT_WEIGHTS), 80)
        seen = {logic.roll_count(random.Random(index)) for index in range(200)}
        self.assertIn(1, seen)
        self.assertIn(10, seen)
        self.assertTrue(seen <= set(range(1, 11)))

    def test_tool_beats_food_and_food_skips_the_chest_gap(self):
        phase = phases.PHASES[0]

        class Boom:
            def random(self):
                raise AssertionError("tool should not roll")

        self.assertEqual(logic.roll_kind(phase, 49, 149, Boom()), "tool")
        self.assertEqual(logic.next_counters("tool", 49, 149), (49, 0))
        self.assertEqual(logic.next_counters("food", 10, 3), (10, 4))
        self.assertEqual(logic.next_counters("chest", 49, 3), (0, 4))
        self.assertEqual(logic.next_counters("block", 10, 3), (11, 4))

    def test_kind_order_is_food_then_chest_then_villager_then_trader_then_mob(self):
        meadow = phases.PHASES[0]
        city = phases.PHASES[10]

        class Sequence:
            def __init__(self, values):
                self.values = iter(values)

            def random(self):
                return next(self.values)

        self.assertEqual(logic.roll_kind(meadow, 0, 0, Sequence([0.001])), "food")
        self.assertEqual(logic.roll_kind(meadow, 49, 0, Sequence([0.5])), "chest")
        self.assertEqual(logic.roll_kind(meadow, 0, 0, Sequence([0.5, 0.005])), "villager")
        self.assertEqual(logic.roll_kind(city, 0, 0, Sequence([0.5, 0.001])), "trader")
        self.assertEqual(logic.roll_kind(meadow, 0, 0, Sequence([0.5, 0.5, 0.5, 0.01])), "mob")
        self.assertEqual(logic.roll_kind(meadow, 0, 0, Sequence([0.5, 0.5, 0.5, 0.5])), "block")
        self.assertEqual(logic.roll_kind(phases.PHASES[3], 0, 0, Sequence([0.5, 0.5, 0.5, 0.1])), "mob")

    def test_phase_chest_keeps_at_least_seven_and_rares_are_extra(self):
        for phase in phases.PHASES:
            for seed in range(30):
                items = logic.phase_chest_items(phase, random.Random(seed))
                rare_ids = {entry["id"] for entry in phase["chest"] if entry["rare"]}
                kept_ids = []
                for item in items:
                    if item.get("leather"):
                        kept_ids.append("leather")
                    else:
                        kept_ids.append(item["id"])
                non_rare = [item_id for item_id in kept_ids if item_id not in rare_ids]
                self.assertGreaterEqual(len(non_rare), 7, phase["name"])
                self.assertLessEqual(len(kept_ids), len(phase["chest"]))

    def test_tool_and_food_chests(self):
        rng = random.Random(1)
        tools = logic.tool_chest_items(rng)
        self.assertEqual(len(tools), 7)
        self.assertTrue(tools[0].endswith("_helmet"))
        self.assertTrue(tools[3].endswith("_boots"))
        self.assertTrue(tools[4].endswith("_sword"))
        self.assertTrue(tools[6].endswith("_pickaxe"))
        foods = [logic.food_chest_items(random.Random(seed)) for seed in range(40)]
        self.assertTrue(all(4 <= len(food) <= 5 for food in foods))
        self.assertTrue(any(len(food) == 5 for food in foods))
        self.assertTrue(any(food[1] == ("minecraft:cake", 1) for food in foods))


class DropTests(unittest.TestCase):
    def tool(self, **extra):
        base = {"tier": 0, "silk": False, "fortune": 0, "shears": False, "shovel": False}
        base.update(extra)
        return base

    def test_drops_follow_the_bedrock_tool_rules(self):
        import drops

        hand = self.tool()
        wood = self.tool(tier=1)
        silk = self.tool(tier=1, silk=True)
        self.assertEqual(drops.block_drops("minecraft:stone", hand, random.Random(0)), [])
        self.assertEqual(drops.block_drops("minecraft:stone", wood, random.Random(0))[0]["id"], "minecraft:cobblestone")
        self.assertEqual(drops.block_drops("minecraft:stone", silk, random.Random(0))[0]["id"], "minecraft:stone")
        self.assertEqual(drops.block_drops("minecraft:grass_block", hand, random.Random(0))[0]["id"], "minecraft:dirt")
        self.assertEqual(drops.block_drops("minecraft:grass_block", self.tool(silk=True), random.Random(0))[0]["id"], "minecraft:grass_block")
        amounts = {
            drops.block_drops("minecraft:copper_ore", self.tool(tier=2), random.Random(seed))[0]["amount"]
            for seed in range(40)
        }
        self.assertTrue(amounts <= {2, 3})
        self.assertTrue(amounts)
        self.assertEqual(drops.block_drops("minecraft:sculk", hand, random.Random(0)), [])
        self.assertEqual(drops.block_drops("minecraft:sculk", silk, random.Random(0))[0]["id"], "minecraft:sculk")
        self.assertEqual(drops.block_drops("minecraft:snow_block", hand, random.Random(0)), [])
        self.assertEqual(drops.block_drops("minecraft:snow_block", self.tool(shovel=True), random.Random(0))[0]["amount"], 4)
        self.assertEqual(drops.block_drops("minecraft:packed_ice", self.tool(silk=True), random.Random(0)), [])
        self.assertEqual(drops.block_drops("minecraft:packed_ice", silk, random.Random(0))[0]["id"], "minecraft:packed_ice")
        self.assertEqual(drops.block_drops("minecraft:melon", silk, random.Random(0))[0]["id"], "minecraft:melon")
        self.assertEqual(drops.block_drops("minecraft:obsidian", wood, random.Random(0)), [])
        self.assertEqual(drops.block_drops("minecraft:obsidian", self.tool(tier=4), random.Random(0))[0]["id"], "minecraft:obsidian")
        self.assertEqual(drops.fortune_count(2, 0, random.Random(0)), 2)
        leaves = drops.block_drops("minecraft:oak_leaves", self.tool(shears=True), random.Random(0))
        self.assertEqual(leaves, [{"id": "minecraft:oak_leaves", "amount": 1}])


class DatapackTests(unittest.TestCase):
    def test_builder_writes_the_pack(self):
        import build_datapack

        build_datapack.main()
        pack = build_datapack.PACK
        self.assertTrue((pack / "pack.mcmeta").exists())
        self.assertTrue((pack / "data/minecraft/tags/function/tick.json").exists())
        roll = (pack / "data/oneblock/function/roll.mcfunction").read_text()
        self.assertIn("matches 150..", roll)
        self.assertIn("matches 50..", roll)
        self.assertIn("matches 1..5", roll)
        self.assertIn("matches 1..10", roll)
        self.assertIn("matches 1..80", roll)
        self.assertIn("matches 1..150", roll)
        ocean = (pack / "data/oneblock/function/blocks/4.mcfunction").read_text()
        self.assertIn("minecraft:sand", ocean)
        self.assertIn("minecraft:sea_lantern", ocean)
        jungle = (pack / "data/oneblock/function/blocks/6.mcfunction").read_text()
        self.assertNotIn("minecraft:melon_block", jungle)
        self.assertIn("minecraft:melon", jungle)
        self.assertNotIn("persistent=true", (pack / "data/oneblock/function/blocks/0.mcfunction").read_text())
        air = (pack / "data/oneblock/function/became_air.mcfunction").read_text()
        self.assertIn("ob_aim=1", air)
        self.assertNotIn("tag @p[distance=..6]", air)
        copper = (pack / "data/oneblock/function/drops/block/copper_ore.mcfunction").read_text()
        self.assertIn("minecraft:raw_copper", copper)
        self.assertIn("random value 2..3", copper)
        timer = (pack / "data/oneblock/function/timer_show.mcfunction").read_text()
        self.assertIn("armor_stand", timer)
        transition = (pack / "data/oneblock/function/transition.mcfunction").read_text()
        self.assertIn("matches ..1 run function oneblock:finish_transition", transition)
        nether = (pack / "data/oneblock/function/mobs/11_hostile.mcfunction").read_text()
        self.assertIn("minecraft:zombified_piglin", nether)
        self.assertIn("minecraft:happy_ghast", (pack / "data/oneblock/function/mobs/11_passive.mcfunction").read_text())
        self.assertNotIn("warden", nether)


if __name__ == "__main__":
    unittest.main()
