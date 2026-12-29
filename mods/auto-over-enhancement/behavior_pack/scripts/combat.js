import { world, system, EquipmentSlot, EntityDamageCause, ItemStack, GameMode } from "@minecraft/server";
import { MAX, actualLevel, isNative, readLevels } from "./enchants.js";
import { fallBlocks, rememberedLevels } from "./gear.js";

const ARMOR = [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet];
const skip = new Set();

const FORTUNE_DROPS = {
  "minecraft:coal_ore": "minecraft:coal",
  "minecraft:deepslate_coal_ore": "minecraft:coal",
  "minecraft:diamond_ore": "minecraft:diamond",
  "minecraft:deepslate_diamond_ore": "minecraft:diamond",
  "minecraft:emerald_ore": "minecraft:emerald",
  "minecraft:deepslate_emerald_ore": "minecraft:emerald",
  "minecraft:iron_ore": "minecraft:raw_iron",
  "minecraft:deepslate_iron_ore": "minecraft:raw_iron",
  "minecraft:gold_ore": "minecraft:raw_gold",
  "minecraft:deepslate_gold_ore": "minecraft:raw_gold",
  "minecraft:copper_ore": "minecraft:raw_copper",
  "minecraft:deepslate_copper_ore": "minecraft:raw_copper",
  "minecraft:nether_gold_ore": "minecraft:gold_nugget",
  "minecraft:quartz_ore": "minecraft:quartz",
  "minecraft:lapis_ore": "minecraft:lapis_lazuli",
  "minecraft:deepslate_lapis_ore": "minecraft:lapis_lazuli",
  "minecraft:redstone_ore": "minecraft:redstone",
  "minecraft:deepslate_redstone_ore": "minecraft:redstone",
  "minecraft:glowstone": "minecraft:glowstone_dust",
  "minecraft:sea_lantern": "minecraft:prismarine_crystals",
  "minecraft:melon_block": "minecraft:melon_slice",
  "minecraft:amethyst_cluster": "minecraft:amethyst_shard",
};

const LOOT = {
  "minecraft:zombie": "minecraft:rotten_flesh",
  "minecraft:husk": "minecraft:rotten_flesh",
  "minecraft:drowned": "minecraft:rotten_flesh",
  "minecraft:zombie_villager": "minecraft:rotten_flesh",
  "minecraft:zombified_piglin": "minecraft:rotten_flesh",
  "minecraft:zoglin": "minecraft:rotten_flesh",
  "minecraft:skeleton": "minecraft:bone",
  "minecraft:stray": "minecraft:bone",
  "minecraft:bogged": "minecraft:bone",
  "minecraft:wither_skeleton": "minecraft:bone",
  "minecraft:creeper": "minecraft:gunpowder",
  "minecraft:spider": "minecraft:string",
  "minecraft:cave_spider": "minecraft:string",
  "minecraft:blaze": "minecraft:blaze_rod",
  "minecraft:ghast": "minecraft:ghast_tear",
  "minecraft:enderman": "minecraft:ender_pearl",
  "minecraft:guardian": "minecraft:prismarine_shard",
  "minecraft:elder_guardian": "minecraft:prismarine_shard",
  "minecraft:phantom": "minecraft:phantom_membrane",
  "minecraft:slime": "minecraft:slime_ball",
  "minecraft:magma_cube": "minecraft:magma_cream",
  "minecraft:pig": "minecraft:porkchop",
  "minecraft:hoglin": "minecraft:porkchop",
  "minecraft:cow": "minecraft:beef",
  "minecraft:mooshroom": "minecraft:beef",
  "minecraft:sheep": "minecraft:mutton",
  "minecraft:chicken": "minecraft:chicken",
  "minecraft:rabbit": "minecraft:rabbit",
  "minecraft:squid": "minecraft:ink_sac",
  "minecraft:glow_squid": "minecraft:glow_ink_sac",
};

function itemIn(player, slot) {
  return player.getComponent("minecraft:equippable")?.getEquipment(slot);
}

function survival(player) {
  try {
    const mode = player.getGameMode();
    return mode === GameMode.survival || mode === GameMode.adventure;
  } catch (error) {
    return true;
  }
}

function family(entity, name) {
  try {
    return entity.matches({ families: [name] });
  } catch (error) {
    return false;
  }
}

function wet(entity) {
  try {
    return entity.isInWater;
  } catch (error) {
    return false;
  }
}

function attackerOf(source) {
  const direct = source?.damagingEntity;
  if (!direct?.isValid) return undefined;
  if (direct.typeId === "minecraft:player") return direct;
  try {
    const owner = direct.getComponent("minecraft:projectile")?.owner;
    if (owner?.isValid && owner.typeId === "minecraft:player") return owner;
  } catch (error) {
    // A direct hit has no projectile owner.
  }
  return undefined;
}

function kind(cause) {
  if (cause === EntityDamageCause.void || cause === EntityDamageCause.suicide) return "ignore";
  if (cause === EntityDamageCause.fall) return "fall";
  if (cause === EntityDamageCause.projectile) return "projectile";
  if (cause === EntityDamageCause.entityExplosion || cause === EntityDamageCause.blockExplosion) return "blast";
  if (
    cause === EntityDamageCause.fire ||
    cause === EntityDamageCause.fireTick ||
    cause === EntityDamageCause.lava ||
    cause === EntityDamageCause.magma
  ) {
    return "fire";
  }
  return "any";
}

function heal(player, amount) {
  if (amount <= 0) return;
  const health = player.getComponent("minecraft:health");
  if (!health) return;
  try {
    health.setCurrentValue(Math.min(health.effectiveMax, health.currentValue + amount));
  } catch (error) {
    // The hit still stands if this player is already gone.
  }
}

function extraHit(target, amount, player) {
  if (amount <= 0 || !target?.isValid) return;
  skip.add(target.id);
  try {
    target.applyDamage(amount, {
      cause: EntityDamageCause.entityAttack,
      damagingEntity: player,
    });
  } catch (error) {
    // The swung hit already landed.
  }
  system.run(() => skip.delete(target.id));
}

function knock(from, target, levels) {
  const dx = target.location.x - from.location.x;
  const dz = target.location.z - from.location.z;
  const mag = Math.hypot(dx, dz) || 1;
  try {
    target.applyKnockback(dx / mag, dz / mag, 0.8 * levels, 0.12);
  } catch (error) {
    // Knockback is skipped if the target cannot be pushed.
  }
}

function doubled(item, id) {
  if (!item) return false;
  return (readLevels(item)?.[id] ?? 0) > actualLevel(item, id);
}

function copyOf(have, per) {
  if (have <= 0) return 0;
  return Math.floor(per * have);
}

function mitigate(player, damage, cause) {
  const hit = kind(cause);
  if (hit === "ignore" || damage <= 0) return;
  let covered = false;
  for (const slot of ARMOR) {
    const piece = itemIn(player, slot);
    if (!piece) continue;
    if (doubled(piece, "protection")) covered = true;
    if (hit === "fire" && doubled(piece, "fire_protection")) covered = true;
    if (hit === "blast" && doubled(piece, "blast_protection")) covered = true;
    if (hit === "projectile" && doubled(piece, "projectile_protection")) covered = true;
    if (hit === "fall" && doubled(piece, "feather_falling")) covered = true;
  }
  if (!covered) return;
  heal(player, damage / 2);
}

function thorns(player, source) {
  const attacker = attackerOf(source);
  if (!attacker || attacker.id === player.id) return;
  let best = 0;
  for (const slot of ARMOR) {
    const piece = itemIn(player, slot);
    const have = actualLevel(piece, "thorns");
    if (!doubled(piece, "thorns") || have <= 0) continue;
    if (Math.random() < Math.min(1, 0.15 * have)) best = Math.max(best, 1 + Math.floor(Math.random() * 5));
  }
  if (best > 0) extraHit(attacker, best, player);
}

function melee(player, target, damage) {
  const weapon = itemIn(player, EquipmentSlot.Mainhand);
  const levels = readLevels(weapon);
  if (!levels || !target?.isValid) return;
  const sharp = doubled(weapon, "sharpness") ? copyOf(actualLevel(weapon, "sharpness"), 1.25) : 0;
  const smite = family(target, "undead") && doubled(weapon, "smite") ? copyOf(actualLevel(weapon, "smite"), 2.5) : 0;
  const bane = family(target, "arthropod") && doubled(weapon, "bane_of_arthropods") ? copyOf(actualLevel(weapon, "bane_of_arthropods"), 2.5) : 0;
  const impale = (family(target, "aquatic") || wet(target)) && doubled(weapon, "impaling") ? copyOf(actualLevel(weapon, "impaling"), 2.5) : 0;
  const fallen = fallBlocks(player);
  const density = doubled(weapon, "density") ? Math.floor(2.5 * fallen) : 0;
  const breach = doubled(weapon, "breach") ? damage * 0.6 : 0;
  extraHit(target, sharp + smite + bane + impale + density, player);
  if (breach > 0) extraHit(target, breach, player);
  const knockLevels = doubled(weapon, "knockback") ? actualLevel(weapon, "knockback") : 0;
  if (knockLevels > 0) knock(player, target, knockLevels);
  if (doubled(weapon, "fire_aspect")) {
    try {
      target.setOnFire(8 * actualLevel(weapon, "fire_aspect"), true);
    } catch (error) {
      // The extra damage still lands if this mob cannot burn.
    }
  }
  if (bane > 0) {
    try {
      const seconds = 2 * (1 + 0.5 * actualLevel(weapon, "bane_of_arthropods"));
      target.addEffect("slowness", Math.floor(20 * seconds), { amplifier: 3, showParticles: false });
    } catch (error) {
      // Slowness is optional on targets that ignore effects.
    }
  }
  if (doubled(weapon, "wind_burst") && fallen >= 1.5) {
    system.run(() => {
      if (!player.isValid) return;
      try {
        const velocity = player.getVelocity();
        player.applyImpulse({ x: 0, y: Math.max(0.6, velocity.y), z: 0 });
      } catch (error) {
        // The smash still lands if the extra launch cannot be applied.
      }
    });
  }
}

function ranged(player, target, damage) {
  const held = itemIn(player, EquipmentSlot.Mainhand);
  if (isNative(held) || !target?.isValid || damage <= 0) return;
  const levels = readLevels(held) ?? rememberedLevels(player);
  const source = readLevels(held) ? held : undefined;
  if (!levels) return;
  const have = (id) => (source ? actualLevel(source, id) : MAX[id] ?? 0);
  const powerHave = have("power");
  if ((levels.power ?? 0) > powerHave && powerHave > 0) {
    const bonus = 0.25 * (powerHave + 1);
    extraHit(target, damage * (bonus / (1 + bonus)), player);
  }
  const punchHave = have("punch");
  if ((levels.punch ?? 0) > punchHave && punchHave > 0) knock(player, target, punchHave);
  const impaleHave = have("impaling");
  if ((family(target, "aquatic") || wet(target)) && (levels.impaling ?? 0) > impaleHave) {
    extraHit(target, copyOf(impaleHave, 2.5), player);
  }
  const flameHave = have("flame");
  if ((levels.flame ?? 0) > flameHave && flameHave > 0) {
    try {
      target.setOnFire(5 * flameHave * 2, true);
    } catch (error) {
      // A flame arrow still deals its hit if the target cannot burn.
    }
  }
  const pierceHave = have("piercing");
  if ((levels.piercing ?? 0) > pierceHave && pierceHave > 0) pierceMore(player, target, damage, pierceHave);
}

function pierceMore(player, target, damage, count) {
  let nearby = [];
  try {
    nearby = target.dimension.getEntities({ location: target.location, maxDistance: 6 });
  } catch (error) {
    return;
  }
  let hit = 0;
  for (const entity of nearby) {
    if (hit >= count || !entity?.isValid) continue;
    if (entity.id === target.id || entity.id === player.id) continue;
    extraHit(entity, damage, player);
    hit += 1;
  }
}

function fortuneBonus(level) {
  let bonus = Math.floor(Math.random() * (level + 2)) - 1;
  if (bonus < 0) bonus = 0;
  return bonus;
}

function listen(name, handler) {
  try {
    world.afterEvents[name]?.subscribe(handler);
  } catch (error) {
    // One missing event should not stop tools from being enchanted.
  }
}

listen("entityHurt", (event) => {
  const hurt = event.hurtEntity;
  if (!hurt?.isValid || skip.has(hurt.id) || event.damage <= 0) return;
  if (event.damageSource?.cause === EntityDamageCause.thorns) return;

  if (hurt.typeId === "minecraft:player") {
    mitigate(hurt, event.damage, event.damageSource?.cause);
    thorns(hurt, event.damageSource);
  }

  const player = attackerOf(event.damageSource);
  if (!player?.isValid || player.id === hurt.id) return;
  if (event.damageSource?.cause === EntityDamageCause.projectile) {
    ranged(player, hurt, event.damage);
    return;
  }
  if (event.damageSource?.cause === EntityDamageCause.entityAttack) melee(player, hurt, event.damage);
});

listen("entityDie", (event) => {
  const player = attackerOf(event.damageSource);
  if (!player?.isValid || !survival(player)) return;
  const weapon = itemIn(player, EquipmentSlot.Mainhand);
  const want = readLevels(weapon)?.looting ?? 0;
  const extra = want - actualLevel(weapon, "looting");
  if (extra <= 0) return;
  const drop = LOOT[event.deadEntity?.typeId];
  const count = Math.floor(Math.random() * (extra + 1));
  if (!drop || count <= 0) return;
  try {
    player.dimension.spawnItem(new ItemStack(drop, count), event.deadEntity.location);
  } catch (error) {
    // The normal loot still drops if the extra items cannot spawn.
  }
});

listen("playerBreakBlock", (event) => {
  const player = event.player;
  if (!player?.isValid || !survival(player)) return;
  const before = event.itemStackBeforeBreak;
  const held = itemIn(player, EquipmentSlot.Mainhand);
  const tool = readLevels(before) ? before : held ?? before;
  const want = readLevels(tool)?.fortune ?? 0;
  const extra = want - actualLevel(tool, "fortune");
  if (extra <= 0) return;
  const blockId = event.brokenBlockPermutation?.type?.id;
  const drop = FORTUNE_DROPS[blockId];
  const count = fortuneBonus(extra);
  if (!drop || count <= 0) return;
  const spot = event.block.location;
  try {
    player.dimension.spawnItem(new ItemStack(drop, count), {
      x: spot.x + 0.5,
      y: spot.y + 0.5,
      z: spot.z + 0.5,
    });
  } catch (error) {
    // The block's own drops still happen if the bonus cannot spawn.
  }
});
