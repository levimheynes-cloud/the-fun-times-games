import { world, system, ItemStack } from "@minecraft/server";

const TOOL = "mosttoolsz:tree_capacitor";
const MAX_LOGS = 384;
const MAX_LEAVES = 1200;
const LEAF_RANGE = 6;
const SAPLING_CHANCE = 0.05;

const LOGS = new Set([
  "minecraft:oak_log",
  "minecraft:spruce_log",
  "minecraft:birch_log",
  "minecraft:jungle_log",
  "minecraft:acacia_log",
  "minecraft:dark_oak_log",
  "minecraft:mangrove_log",
  "minecraft:cherry_log",
  "minecraft:pale_oak_log",
  "minecraft:crimson_stem",
  "minecraft:warped_stem",
  "minecraft:oak_wood",
  "minecraft:spruce_wood",
  "minecraft:birch_wood",
  "minecraft:jungle_wood",
  "minecraft:acacia_wood",
  "minecraft:dark_oak_wood",
  "minecraft:mangrove_wood",
  "minecraft:cherry_wood",
  "minecraft:pale_oak_wood",
  "minecraft:crimson_hyphae",
  "minecraft:warped_hyphae",
  "minecraft:stripped_oak_log",
  "minecraft:stripped_spruce_log",
  "minecraft:stripped_birch_log",
  "minecraft:stripped_jungle_log",
  "minecraft:stripped_acacia_log",
  "minecraft:stripped_dark_oak_log",
  "minecraft:stripped_mangrove_log",
  "minecraft:stripped_cherry_log",
  "minecraft:stripped_pale_oak_log",
  "minecraft:stripped_crimson_stem",
  "minecraft:stripped_warped_stem",
  "minecraft:stripped_oak_wood",
  "minecraft:stripped_spruce_wood",
  "minecraft:stripped_birch_wood",
  "minecraft:stripped_jungle_wood",
  "minecraft:stripped_acacia_wood",
  "minecraft:stripped_dark_oak_wood",
  "minecraft:stripped_mangrove_wood",
  "minecraft:stripped_cherry_wood",
  "minecraft:stripped_pale_oak_wood",
  "minecraft:stripped_crimson_hyphae",
  "minecraft:stripped_warped_hyphae",
]);

const SAPLINGS = {
  "minecraft:oak_leaves": "minecraft:oak_sapling",
  "minecraft:spruce_leaves": "minecraft:spruce_sapling",
  "minecraft:birch_leaves": "minecraft:birch_sapling",
  "minecraft:jungle_leaves": "minecraft:jungle_sapling",
  "minecraft:acacia_leaves": "minecraft:acacia_sapling",
  "minecraft:dark_oak_leaves": "minecraft:dark_oak_sapling",
  "minecraft:mangrove_leaves": "minecraft:mangrove_propagule",
  "minecraft:cherry_leaves": "minecraft:cherry_sapling",
  "minecraft:pale_oak_leaves": "minecraft:pale_oak_sapling",
  "minecraft:azalea_leaves": "minecraft:azalea",
  "minecraft:flowering_azalea_leaves": "minecraft:flowering_azalea",
};

const NEIGHBORS = [];
for (let dx = -1; dx <= 1; dx++) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dz = -1; dz <= 1; dz++) {
      if (dx || dy || dz) NEIGHBORS.push([dx, dy, dz]);
    }
  }
}

function spotKey(x, y, z) {
  return `${x},${y},${z}`;
}

function blockAt(dimension, x, y, z) {
  try {
    return dimension.getBlock({ x, y, z });
  } catch (error) {
    return undefined;
  }
}

function clearBlock(dimension, x, y, z) {
  try {
    blockAt(dimension, x, y, z)?.setType("minecraft:air");
  } catch (error) {
    // A chunk edge can reject the break. The rest of the tree still falls.
  }
}

function dropItem(dimension, x, y, z, typeId) {
  try {
    dimension.spawnItem(new ItemStack(typeId, 1), { x: x + 0.5, y: y + 0.5, z: z + 0.5 });
  } catch (error) {
    // The block is already gone if the drop cannot spawn.
  }
}

function fellTree(dimension, origin) {
  const ox = Math.floor(origin.x);
  const oy = Math.floor(origin.y);
  const oz = Math.floor(origin.z);
  const seen = new Set([spotKey(ox, oy, oz)]);
  const queue = [];
  for (const [dx, dy, dz] of NEIGHBORS) queue.push([ox + dx, oy + dy, oz + dz]);
  const logs = [];
  while (queue.length && logs.length < MAX_LOGS) {
    const [x, y, z] = queue.pop();
    const key = spotKey(x, y, z);
    if (seen.has(key)) continue;
    seen.add(key);
    const typeId = blockAt(dimension, x, y, z)?.typeId;
    if (!LOGS.has(typeId)) continue;
    logs.push([x, y, z, typeId]);
    for (const [dx, dy, dz] of NEIGHBORS) queue.push([x + dx, y + dy, z + dz]);
  }

  const logKeys = new Set(logs.map(([x, y, z]) => spotKey(x, y, z)));
  logKeys.add(spotKey(ox, oy, oz));
  const leafSeen = new Set();
  const leafQueue = [];
  for (const key of logKeys) {
    const [x, y, z] = key.split(",").map(Number);
    for (const [dx, dy, dz] of NEIGHBORS) leafQueue.push([x + dx, y + dy, z + dz, 1]);
  }
  const leaves = [];
  while (leafQueue.length && leaves.length < MAX_LEAVES) {
    const [x, y, z, distance] = leafQueue.pop();
    if (distance > LEAF_RANGE) continue;
    const key = spotKey(x, y, z);
    if (leafSeen.has(key) || logKeys.has(key)) continue;
    leafSeen.add(key);
    const typeId = blockAt(dimension, x, y, z)?.typeId;
    if (!SAPLINGS[typeId]) continue;
    leaves.push([x, y, z, typeId]);
    for (const [dx, dy, dz] of NEIGHBORS) leafQueue.push([x + dx, y + dy, z + dz, distance + 1]);
  }

  for (const [x, y, z, typeId] of logs) {
    clearBlock(dimension, x, y, z);
    dropItem(dimension, x, y, z, typeId);
  }
  for (const [x, y, z, typeId] of leaves) {
    clearBlock(dimension, x, y, z);
    if (Math.random() < SAPLING_CHANCE) dropItem(dimension, x, y, z, SAPLINGS[typeId]);
  }
}

world.afterEvents.playerBreakBlock.subscribe((event) => {
  if (event.itemStackBeforeBreak?.typeId !== TOOL) return;
  const broken = event.brokenBlockPermutation?.type?.id;
  if (!LOGS.has(broken)) return;
  const dimension = event.block.dimension;
  const origin = event.block.location;
  system.run(() => fellTree(dimension, origin));
});
