import { world, system, EquipmentSlot, EntityDamageCause, ItemStack, GameMode } from "@minecraft/server";

const WRATH = "mosttoolsz:wooden_wrath";
const COOLDOWN = "mosttoolsz_wooden_wrath";
const COOLDOWN_TICKS = 200;
const LOOTING = 6;
const UNBREAKING = 6;
const MENDING_PER_XP = 4;
const FIRE_SECONDS = 16;
const SLOWNESS_TICKS = 120;
const KNOCKBACK_FORCE = 2.2;
const KNOCKBACK_LIFT = 0.28;

const LORE = [
  "\u00a79Sharpness X",
  "\u00a79Smite X",
  "\u00a79Bane of Arthropods X",
  "\u00a79Knockback IV",
  "\u00a79Fire Aspect IV",
  "\u00a79Looting VI",
  "\u00a79Unbreaking VI",
  "\u00a79Mending II",
];

const busy = new Set();
const marked = new Map();
const xpSeen = new Map();

function held(player) {
  return player.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Mainhand);
}

function isWrath(item) {
  return item?.typeId === WRATH;
}

function cooling(player) {
  try {
    return player.getItemCooldown(COOLDOWN) > 0;
  } catch (error) {
    return false;
  }
}

function family(entity, name) {
  try {
    return entity.matches({ families: [name] });
  } catch (error) {
    return false;
  }
}

function heal(entity, amount) {
  const health = entity.getComponent("minecraft:health");
  if (!health) return;
  try {
    health.setCurrentValue(Math.min(health.effectiveMax, health.currentValue + amount));
  } catch (error) {
    // The hit already finished if this mob is gone.
  }
}

function bonusDamage(target) {
  let amount = 1.25 * 10;
  if (family(target, "undead")) amount += 2.5 * 10;
  if (family(target, "arthropod")) amount += 2.5 * 10;
  return Math.floor(amount);
}

function shove(player, target) {
  let dx = target.location.x - player.location.x;
  let dz = target.location.z - player.location.z;
  if (Math.hypot(dx, dz) < 0.2) {
    const view = player.getViewDirection();
    dx = view.x;
    dz = view.z;
  }
  const scale = Math.hypot(dx, dz) || 1;
  const hx = (dx / scale) * KNOCKBACK_FORCE;
  const hz = (dz / scale) * KNOCKBACK_FORCE;
  try {
    target.applyKnockback({ x: hx, z: hz }, KNOCKBACK_LIFT);
  } catch (error) {
    try {
      target.applyKnockback(dx / scale, dz / scale, KNOCKBACK_FORCE, KNOCKBACK_LIFT);
    } catch (fallback) {
      // The hit still deals its damage if this build cannot launch them.
    }
  }
}

function tellRest(player) {
  let ticks = COOLDOWN_TICKS;
  try {
    ticks = player.getItemCooldown(COOLDOWN);
  } catch (error) {
    ticks = COOLDOWN_TICKS;
  }
  const seconds = Math.max(1, Math.ceil(ticks / 20));
  try {
    player.onScreenDisplay.setActionBar(`Wooden Wrath rests: ${seconds}s`);
  } catch (error) {
    // The swing still fails to land if the bar cannot be set.
  }
}

function survival(player) {
  try {
    const mode = player.getGameMode();
    return mode !== GameMode.creative && mode !== GameMode.spectator;
  } catch (error) {
    return true;
  }
}

function undoWear(player, force) {
  if (!survival(player)) return;
  const equip = player.getComponent("minecraft:equippable");
  const seen = equip?.getEquipment(EquipmentSlot.Mainhand)?.getComponent("minecraft:durability")?.damage;
  if (seen == null) return;
  const ignore = force || Math.random() < UNBREAKING / (UNBREAKING + 1);
  if (!ignore) return;
  system.run(() => {
    if (!player.isValid) return;
    const eq = player.getComponent("minecraft:equippable");
    const item = eq?.getEquipment(EquipmentSlot.Mainhand);
    if (!isWrath(item)) return;
    const durability = item.getComponent("minecraft:durability");
    if (!durability) return;
    const now = durability.damage;
    const next = now > seen ? now - 1 : seen - 1;
    if (next < 0 || next === now) return;
    durability.damage = next;
    try {
      eq.setEquipment(EquipmentSlot.Mainhand, item);
    } catch (error) {
      // The sword can break on the same tick the roll tries to save it.
    }
  });
}

function writeLore(item) {
  try {
    if (item.getLore().length > 0) return false;
    item.setLore(LORE);
    return true;
  } catch (error) {
    return false;
  }
}

function stamp(player) {
  const equip = player.getComponent("minecraft:equippable");
  if (equip) {
    for (const slot of [EquipmentSlot.Mainhand, EquipmentSlot.Offhand]) {
      const item = equip.getEquipment(slot);
      if (!isWrath(item) || !writeLore(item)) continue;
      try {
        equip.setEquipment(slot, item);
      } catch (error) {
        // The list appears the next time this sword is stamped.
      }
    }
  }
  const inventory = player.getComponent("minecraft:inventory")?.container;
  if (!inventory) return;
  for (let slot = 0; slot < inventory.size; slot++) {
    const item = inventory.getItem(slot);
    if (!isWrath(item) || !writeLore(item)) continue;
    try {
      inventory.setItem(slot, item);
    } catch (error) {
      // Skip a slot that cannot be written this tick.
    }
  }
}

function mend(player) {
  let total = 0;
  try {
    total = player.getTotalXp();
  } catch (error) {
    return;
  }
  const prev = xpSeen.get(player.id);
  xpSeen.set(player.id, total);
  if (prev == null || total <= prev) return;
  const equip = player.getComponent("minecraft:equippable");
  const item = equip?.getEquipment(EquipmentSlot.Mainhand);
  if (!isWrath(item)) return;
  const durability = item.getComponent("minecraft:durability");
  if (!durability || durability.damage <= 0) return;
  const gained = total - prev;
  const repair = Math.min(durability.damage, gained * MENDING_PER_XP);
  const spent = Math.ceil(repair / MENDING_PER_XP);
  durability.damage -= repair;
  try {
    equip.setEquipment(EquipmentSlot.Mainhand, item);
    player.addExperience(-spent);
    xpSeen.set(player.id, player.getTotalXp());
  } catch (error) {
    // Leave the experience with the player if the sword cannot be repaired.
  }
}

function movingDrop(entity) {
  try {
    const velocity = entity.getVelocity();
    return Math.hypot(velocity.x, velocity.y, velocity.z) >= 0.08;
  } catch (error) {
    return false;
  }
}

function extraDrops(dimension, place) {
  let found = [];
  try {
    found = dimension.getEntities({ type: "minecraft:item", location: place, maxDistance: 1.5 });
  } catch (error) {
    return;
  }
  for (const entity of found) {
    if (!entity?.isValid || !movingDrop(entity)) continue;
    const stack = entity.getComponent("minecraft:item")?.itemStack;
    if (!stack || stack.maxAmount <= 1) continue;
    const extra = Math.floor(Math.random() * (LOOTING + 1));
    if (extra <= 0) continue;
    try {
      dimension.spawnItem(new ItemStack(stack.typeId, extra), place);
    } catch (error) {
      // The original drop still lands if the extra one cannot spawn.
    }
  }
}

function wrathPlayer(event) {
  const dead = event.deadEntity;
  const killer = event.damageSource?.damagingEntity;
  if (killer?.typeId === "minecraft:player" && isWrath(held(killer))) return killer;
  const mark = dead ? marked.get(dead.id) : null;
  if (!mark || system.currentTick > mark.until) return null;
  const player = world.getEntity(mark.playerId);
  if (player?.typeId === "minecraft:player" && isWrath(held(player))) return player;
  return null;
}

world.afterEvents.entityHurt.subscribe((event) => {
  const target = event.hurtEntity;
  const player = event.damageSource?.damagingEntity;
  if (!target?.isValid || player?.typeId !== "minecraft:player") return;
  if (event.damageSource.cause !== EntityDamageCause.entityAttack) return;
  if (busy.has(target.id)) return;
  if (!isWrath(held(player))) return;

  if (cooling(player)) {
    heal(target, event.damage);
    tellRest(player);
    undoWear(player, true);
    return;
  }

  try {
    player.startItemCooldown(COOLDOWN, COOLDOWN_TICKS);
  } catch (error) {
    // The timer still blocks the next hit if the icon sweep cannot start.
  }
  marked.set(target.id, { playerId: player.id, until: system.currentTick + FIRE_SECONDS * 20 });
  if (family(target, "arthropod")) {
    try {
      target.addEffect("slowness", SLOWNESS_TICKS, { amplifier: 3, showParticles: true });
    } catch (error) {
      // The extra damage still lands if slowness is missing.
    }
  }
  try {
    target.setOnFire(FIRE_SECONDS, true);
  } catch (error) {
    // Some targets cannot burn.
  }
  shove(player, target);
  const extra = bonusDamage(target);
  if (extra > 0) {
    busy.add(target.id);
    try {
      target.applyDamage(extra, {
        cause: EntityDamageCause.entityAttack,
        damagingEntity: player,
      });
    } catch (error) {
      // The wooden sword hit already landed.
    }
    system.runTimeout(() => busy.delete(target.id), 5);
  }
  undoWear(player, false);
});

world.afterEvents.entityDie.subscribe((event) => {
  const dead = event.deadEntity;
  const player = wrathPlayer(event);
  if (dead) marked.delete(dead.id);
  if (!player || !dead) return;
  const place = { x: dead.location.x, y: dead.location.y, z: dead.location.z };
  const dimension = dead.dimension;
  system.run(() => extraDrops(dimension, place));
});

world.afterEvents.playerLeave.subscribe((event) => {
  xpSeen.delete(event.playerId);
});

system.runInterval(() => {
  for (const player of world.getPlayers()) {
    if (!player.isValid) continue;
    stamp(player);
    mend(player);
  }
}, 10);
