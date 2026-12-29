import { EnchantmentType } from "@minecraft/server";

export const MAX = {
  sharpness: 5,
  smite: 5,
  bane_of_arthropods: 5,
  knockback: 2,
  fire_aspect: 2,
  looting: 3,
  efficiency: 5,
  silk_touch: 1,
  unbreaking: 3,
  fortune: 3,
  power: 5,
  punch: 2,
  flame: 1,
  infinity: 1,
  luck_of_the_sea: 3,
  lure: 3,
  loyalty: 3,
  impaling: 5,
  riptide: 3,
  channeling: 1,
  multishot: 1,
  quick_charge: 3,
  piercing: 4,
  mending: 1,
  protection: 4,
  fire_protection: 4,
  blast_protection: 4,
  projectile_protection: 4,
  respiration: 3,
  aqua_affinity: 1,
  thorns: 3,
  depth_strider: 3,
  frost_walker: 2,
  soul_speed: 3,
  swift_sneak: 3,
  feather_falling: 4,
  density: 5,
  breach: 4,
  wind_burst: 3,
};

const NAME = {
  sharpness: "Sharpness",
  smite: "Smite",
  bane_of_arthropods: "Bane of Arthropods",
  knockback: "Knockback",
  fire_aspect: "Fire Aspect",
  looting: "Looting",
  efficiency: "Efficiency",
  fortune: "Fortune",
  power: "Power",
  punch: "Punch",
  flame: "Flame",
  impaling: "Impaling",
  protection: "Protection",
  fire_protection: "Fire Protection",
  blast_protection: "Blast Protection",
  projectile_protection: "Projectile Protection",
  respiration: "Respiration",
  thorns: "Thorns",
  depth_strider: "Depth Strider",
  frost_walker: "Frost Walker",
  soul_speed: "Soul Speed",
  swift_sneak: "Swift Sneak",
  feather_falling: "Feather Falling",
  unbreaking: "Unbreaking",
  mending: "Mending",
  aqua_affinity: "Aqua Affinity",
  density: "Density",
  breach: "Breach",
  wind_burst: "Wind Burst",
  riptide: "Riptide",
  loyalty: "Loyalty",
  piercing: "Piercing",
};

const ROMAN = [
  "", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X",
  "XI", "XII", "XIII", "XIV", "XV", "XVI",
];

export const EFFECT_MARK = 4;

const DOUBLED = new Set(Object.keys(NAME));

const GROUPS = [
  ["sharpness", "smite", "bane_of_arthropods", "impaling", "density", "breach"],
  ["protection", "fire_protection", "blast_protection", "projectile_protection"],
  ["fortune", "silk_touch"],
  ["mending", "infinity"],
  ["depth_strider", "frost_walker"],
  ["loyalty", "riptide"],
  ["channeling", "riptide"],
  ["multishot", "piercing"],
];

const SLOT_POOL = {
  Sword: ["sharpness", "knockback", "fire_aspect", "looting", "unbreaking", "mending"],
  Axe: ["sharpness", "efficiency", "fortune", "unbreaking", "mending"],
  Pickaxe: ["efficiency", "fortune", "unbreaking", "mending"],
  Shovel: ["efficiency", "fortune", "unbreaking", "mending"],
  Hoe: ["efficiency", "fortune", "unbreaking", "mending"],
  Bow: ["power", "punch", "flame", "unbreaking", "mending"],
  Crossbow: ["quick_charge", "multishot", "unbreaking", "mending"],
  Trident: ["impaling", "loyalty", "channeling", "unbreaking", "mending"],
  Spear: ["impaling", "loyalty", "unbreaking", "mending"],
  MeleeSpear: ["sharpness", "knockback", "fire_aspect", "looting", "unbreaking", "mending"],
  ArmorHead: ["protection", "respiration", "aqua_affinity", "thorns", "unbreaking", "mending"],
  ArmorTorso: ["protection", "thorns", "unbreaking", "mending"],
  ArmorLegs: ["protection", "thorns", "swift_sneak", "unbreaking", "mending"],
  ArmorFeet: ["protection", "feather_falling", "depth_strider", "soul_speed", "thorns", "unbreaking", "mending"],
  Shears: ["efficiency", "unbreaking", "mending"],
  Shield: ["unbreaking", "mending"],
  Elytra: ["unbreaking", "mending"],
  FishingRod: ["luck_of_the_sea", "lure", "unbreaking", "mending"],
  Flintsteel: ["unbreaking", "mending"],
  CarrotStick: ["unbreaking", "mending"],
  Mace: ["density", "wind_burst", "fire_aspect", "unbreaking", "mending"],
};

const types = new Map();

export function typeOf(id) {
  const key = id.replace("minecraft:", "");
  if (types.has(key)) return types.get(key);
  let type;
  try {
    type = new EnchantmentType(key);
  } catch (error) {
    type = new EnchantmentType(`minecraft:${key}`);
  }
  types.set(key, type);
  return type;
}

export function isNative(item) {
  try {
    return item?.getDynamicProperty("aoe:native") === 1;
  } catch (error) {
    return false;
  }
}

export function readLevels(item) {
  if (!item || isNative(item)) return undefined;
  try {
    const raw = item.getDynamicProperty("aoe:levels");
    if (typeof raw !== "string" || raw.length === 0) return undefined;
    return JSON.parse(raw);
  } catch (error) {
    return undefined;
  }
}

export function actualLevel(item, id) {
  if (!item) return 0;
  try {
    const enchantable = item.getComponent("minecraft:enchantable");
    const type = typeOf(id);
    if (!enchantable?.hasEnchantment(type)) return 0;
    return enchantable.getEnchantment(type)?.level ?? 0;
  } catch (error) {
    return 0;
  }
}

export function toolSpeed(typeId) {
  const id = typeId.replace(/^.*:/, "");
  if (id.startsWith("netherite")) return 9;
  if (id.startsWith("diamond")) return 8;
  if (id.startsWith("iron")) return 6;
  if (id.startsWith("copper")) return 5;
  if (id.startsWith("stone")) return 4;
  if (id.startsWith("golden")) return 12;
  if (id.startsWith("wooden")) return 2;
  if (id === "shears") return 15;
  return 4;
}

function shortId(typeId) {
  return String(typeId || "").replace("minecraft:", "");
}

function existingMap(enchantable) {
  const found = new Map();
  try {
    for (const ench of enchantable.getEnchantments()) {
      found.set(shortId(ench.type.id), ench.level);
    }
  } catch (error) {
    // An item with no enchantments just has an empty set.
  }
  return found;
}

const SLOT_ALIAS = {
  sword: "Sword",
  axe: "Axe",
  pickaxe: "Pickaxe",
  shovel: "Shovel",
  hoe: "Hoe",
  bow: "Bow",
  crossbow: "Crossbow",
  trident: "Trident",
  spear: "Spear",
  meleespear: "MeleeSpear",
  armorhead: "ArmorHead",
  armortorso: "ArmorTorso",
  armorlegs: "ArmorLegs",
  armorfeet: "ArmorFeet",
  shears: "Shears",
  shield: "Shield",
  elytra: "Elytra",
  fishingrod: "FishingRod",
  flintsteel: "Flintsteel",
  carrotstick: "CarrotStick",
  mace: "Mace",
};

function canonicalSlot(slot) {
  const raw = String(slot?.id ?? slot ?? "").split(":").pop().replace(/[_-]/g, "").toLowerCase();
  return SLOT_ALIAS[raw] || "";
}

function slotsForItem(typeId) {
  const id = String(typeId || "").replace(/^.*:/, "");
  if (id.endsWith("_sword")) return ["Sword"];
  if (id.endsWith("_axe")) return ["Axe"];
  if (id.endsWith("_pickaxe")) return ["Pickaxe"];
  if (id.endsWith("_shovel")) return ["Shovel"];
  if (id.endsWith("_hoe")) return ["Hoe"];
  if (id === "bow") return ["Bow"];
  if (id === "crossbow") return ["Crossbow"];
  if (id === "trident") return ["Trident"];
  if (id === "mace") return ["Mace"];
  if (id === "shield") return ["Shield"];
  if (id === "elytra") return ["Elytra"];
  if (id === "shears") return ["Shears"];
  if (id === "fishing_rod") return ["FishingRod"];
  if (id === "flint_and_steel") return ["Flintsteel"];
  if (id === "carrot_on_a_stick" || id === "warped_fungus_on_a_stick") return ["CarrotStick"];
  if (id.endsWith("_helmet") || id === "turtle_helmet") return ["ArmorHead"];
  if (id.endsWith("_chestplate")) return ["ArmorTorso"];
  if (id.endsWith("_leggings")) return ["ArmorLegs"];
  if (id.endsWith("_boots")) return ["ArmorFeet"];
  return [];
}

function addSlot(pool, slot) {
  const list = SLOT_POOL[canonicalSlot(slot)];
  if (!list) return;
  for (const id of list) pool.add(id);
}

function poolFor(item, enchantable) {
  const pool = new Set();
  let slots = [];
  try {
    slots = enchantable?.slots || [];
  } catch (error) {
    slots = [];
  }
  for (const slot of slots) addSlot(pool, slot);
  for (const slot of slotsForItem(item.typeId)) addSlot(pool, slot);
  return pool;
}

function choose(pool, existing) {
  const chosen = new Set(pool);
  for (const group of GROUPS) {
    const present = group.filter((id) => chosen.has(id) || existing.has(id));
    if (present.length === 0) continue;
    const keep = present.find((id) => existing.has(id)) || present.find((id) => chosen.has(id));
    for (const id of group) {
      if (id !== keep) chosen.delete(id);
    }
    if (keep) chosen.add(keep);
  }
  return [...chosen];
}

function ensure(enchantable, id, level) {
  try {
    const type = typeOf(id);
    const have = enchantable.hasEnchantment(type) ? enchantable.getEnchantment(type)?.level ?? 0 : 0;
    if (have === level) return true;
    if (have) enchantable.removeEnchantment(type);
    enchantable.addEnchantment({ type, level });
    return true;
  } catch (error) {
    return false;
  }
}

function roman(level) {
  return ROMAN[level] || String(level);
}

function loreLine(id) {
  return `§7${NAME[id]} ${roman((MAX[id] ?? 1) * 2)}`;
}

function isOverLine(line) {
  for (const name of Object.values(NAME)) {
    if (line.startsWith(`§7${name} `)) return true;
  }
  return false;
}

export function enhanceItem(item) {
  if (!item || item.typeId.includes("book")) return false;
  try {
    if (item.getDynamicProperty("aoe:done") === EFFECT_MARK) return false;
  } catch (error) {
    return false;
  }

  let working = item;
  try {
    if (typeof item.clone === "function") working = item.clone();
  } catch (error) {
    working = item;
  }

  let enchantable;
  try {
    enchantable = working.getComponent("minecraft:enchantable");
  } catch (error) {
    enchantable = undefined;
  }
  if (!enchantable) return false;

  const chosen = choose(poolFor(working, enchantable), existingMap(enchantable));
  if (chosen.length === 0) return false;

  const wanted = {};
  const lore = [];
  let added = 0;
  for (const id of chosen) {
    const cap = MAX[id] ?? 1;
    if (!ensure(enchantable, id, cap)) continue;
    added += 1;
    if (!DOUBLED.has(id)) continue;
    wanted[id] = cap * 2;
    lore.push(loreLine(id));
  }
  if (added === 0) return false;

  let kept = [];
  try {
    kept = (working.getLore() ?? []).filter((line) => !isOverLine(line));
  } catch (error) {
    kept = [];
  }
  try {
    working.setLore([...kept, ...lore]);
  } catch (error) {
    // The enchantment list can still show if the extra lines cannot be written.
  }
  try {
    working.setDynamicProperty("aoe:done", EFFECT_MARK);
    working.setDynamicProperty("aoe:native", 0);
    working.setDynamicProperty("aoe:levels", JSON.stringify(wanted));
  } catch (error) {
    return false;
  }
  return working;
}
