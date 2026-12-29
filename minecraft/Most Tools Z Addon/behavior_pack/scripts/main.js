import { world, system, EquipmentSlot, EntityDamageCause } from "@minecraft/server";
import "./wooden_wrath.js";
import "./tree_capacitor.js";
import "./thunder_dasher.js";
import "./devilish_shield.js";

const BOOTS = "mosttoolsz:speedster_boots";
const CHEST = "mosttoolsz:speedster_chestplate";
const BLAZE_CHEST = "mosttoolsz:blaze_chestplate";
const SWORD = "mosttoolsz:lightning_sword";
const DAGGER = "mosttoolsz:lifeleech_dagger";
const HOMING_BOW = "mosttoolsz:homing_bow";
const WHISTLE = "mosttoolsz:companion_whistle";
const FRIEND_AXE = "mosttoolsz:friend_axe";
const ENERGY_GUN = "mosttoolsz:energy_gun";
const GHOST_LEGS = "mosttoolsz:ghostly_leggings";
const BOXER_HELMET = "mosttoolsz:boxer_helmet";
const EMERALD_SWORD = "mosttoolsz:emerald_sword";
const RUBBER_FISTS = "mosttoolsz:rubber_fists";
const MINI_BOOTS = "mosttoolsz:mini_boots";
const HEALER_CHEST = "mosttoolsz:healer_chestplate";
const MUTT = "mosttoolsz:mutated_mutt";

const SPEED_TICKS = 60;
const SPEED_AMPLIFIER = 2;

const boosts = new Map();
const healerBank = new Map();
const HEALER_HUNGER_FLOOR = 14;
const VANILLA_HUNGER_FLOOR = 18;
const VANILLA_HEAL_TICKS = 80;
const boltExtra = new Map();
const whistleUsed = new Set();
const whistlePacks = new Map();
const friends = new Map();
const friendBite = new Map();
let friendTargetId = null;
const ghosting = new Set();
const boxerPunch = new Set();
const emeraldReady = new Map();
const frozen = new Map();
const FREEZE_TICKS = 60;
const EMERALD_COOLDOWN = 140;

const extraCauses = new Set([
  EntityDamageCause.lightning,
  EntityDamageCause.fire,
  EntityDamageCause.fireTick,
]);

function equipment(player, slot) {
  return player.getComponent("minecraft:equippable")?.getEquipment(slot);
}

function wearing(player, slot, typeId) {
  return equipment(player, slot)?.typeId === typeId;
}

function isLivingMob(entity) {
  return (
    entity?.isValid &&
    entity.typeId !== "minecraft:player" &&
    entity.getComponent("minecraft:health")
  );
}

function tinyThreat(entity) {
  if (!entity?.isValid || entity.typeId === "minecraft:player") return false;
  if (entity.typeId === "minecraft:silverfish") return true;
  try {
    if (entity.matches({ families: ["baby"] })) return true;
  } catch (error) {
    // Family checks can fail for entities that are already unloading.
  }
  try {
    return Boolean(entity.getComponent("minecraft:is_baby"));
  } catch (error) {
    return false;
  }
}

function squashTiny(attacker, player) {
  if (!tinyThreat(attacker) || !wearing(player, EquipmentSlot.Feet, MINI_BOOTS)) return;
  try {
    attacker.kill();
  } catch (error) {
    // The hit still lands if this mob cannot be removed.
  }
}

world.afterEvents.entityHitEntity.subscribe((event) => {
  const attacker = event.damagingEntity;
  const target = event.hitEntity;
  if (target?.typeId === "minecraft:player") {
    squashTiny(attacker, target);
    onArmorHit(target, attacker);
  }
  if (attacker?.typeId !== "minecraft:player" || !isLivingMob(target)) return;

  const item = equipment(attacker, EquipmentSlot.Mainhand);
  if (item?.typeId === SWORD) strike(attacker, target);
  else if (item?.typeId === DAGGER) leech(attacker, target);
  else if (item?.typeId === WHISTLE) callWolves(attacker, target);
  else if (item?.typeId === FRIEND_AXE) befriend(target);
  else sendFriends(target);
});

function strike(player, target) {
  boltExtra.set(target.id, { skip: 1, until: system.currentTick + 15 });
  try {
    target.applyDamage(15, {
      cause: EntityDamageCause.lightning,
      damagingEntity: player,
    });
  } catch (error) {
    // A dead or unloaded mob rejects the damage. The bolt still marks the hit.
  }
  try {
    target.dimension.spawnEntity("minecraft:lightning_bolt", target.location);
  } catch (error) {
    // The 15 damage already landed when lightning cannot spawn here.
  }
  for (const delay of [1, 5, 10]) {
    system.runTimeout(() => {
      if (!target.isValid) return;
      try {
        target.extinguishFire();
      } catch (error) {
        // Keep the strike at 15 even if this build has no extinguish call.
      }
    }, delay);
  }
}

world.afterEvents.entityHurt.subscribe((event) => {
  calmBolt(event);
  boxerFist(event);
  emeraldFreeze(event);
  rubberLaunch(event);
  muttBurn(event);
  const entity = event.hurtEntity;
  if (entity?.typeId === "minecraft:player") onPlayerHurt(entity, event);
});

function muttBurn(event) {
  const victim = event.hurtEntity;
  const attacker = event.damageSource?.damagingEntity;
  if (!victim?.isValid || attacker?.typeId !== MUTT) return;
  if (event.damageSource.cause !== EntityDamageCause.entityAttack) return;
  try {
    victim.setOnFire(3, true);
  } catch (error) {
    // The bite still lands if this mob cannot be set on fire.
  }
}

function emeraldFreeze(event) {
  const victim = event.hurtEntity;
  const attacker = event.damageSource?.damagingEntity;
  if (!victim?.isValid || attacker?.typeId !== "minecraft:player" || victim.id === attacker.id) return;
  if (event.damageSource.cause !== EntityDamageCause.entityAttack) return;
  if (equipment(attacker, EquipmentSlot.Mainhand)?.typeId !== EMERALD_SWORD) return;
  if (system.currentTick < (emeraldReady.get(attacker.id) ?? 0)) return;
  emeraldReady.set(attacker.id, system.currentTick + EMERALD_COOLDOWN);
  const place = victim.location;
  frozen.set(victim.id, {
    entity: victim,
    x: place.x,
    y: place.y,
    z: place.z,
    until: system.currentTick + FREEZE_TICKS,
  });
  chill(victim);
}

function rubberLaunch(event) {
  const victim = event.hurtEntity;
  const attacker = event.damageSource?.damagingEntity;
  if (!victim?.isValid || attacker?.typeId !== "minecraft:player" || victim.id === attacker.id) return;
  if (event.damageSource.cause !== EntityDamageCause.entityAttack) return;
  if (equipment(attacker, EquipmentSlot.Mainhand)?.typeId !== RUBBER_FISTS) return;
  let dx = victim.location.x - attacker.location.x;
  let dz = victim.location.z - attacker.location.z;
  if (Math.hypot(dx, dz) < 0.2) {
    const view = attacker.getViewDirection();
    dx = view.x;
    dz = view.z;
  }
  const scale = Math.hypot(dx, dz) || 1;
  const force = 1.15;
  const hx = (dx / scale) * force;
  const hz = (dz / scale) * force;
  try {
    victim.applyKnockback({ x: hx, z: hz }, 0.38);
  } catch (error) {
    try {
      victim.applyKnockback(dx / scale, dz / scale, force, 0.38);
    } catch (fallback) {
      // The hit still deals its damage if this build cannot launch them.
    }
  }
}

function chill(entity) {
  try {
    entity.addEffect("slowness", 40, { amplifier: 10, showParticles: false });
  } catch (error) {
    // The position lock still holds them if this effect is missing.
  }
  try {
    entity.dimension.spawnParticle("minecraft:snowflake_particle", {
      x: entity.location.x,
      y: entity.location.y + 1,
      z: entity.location.z,
    });
  } catch (error) {
    // The freeze still holds without the snow.
  }
}

function holdFrozen() {
  for (const [id, lock] of frozen) {
    const entity = lock.entity;
    if (!entity?.isValid || system.currentTick >= lock.until) {
      try {
        entity?.removeEffect("slowness");
      } catch (error) {
        // The effect ends on its own.
      }
      frozen.delete(id);
      continue;
    }
    try {
      entity.clearVelocity();
    } catch (error) {
      // Teleporting back still stops the step.
    }
    const here = entity.location;
    const moved = Math.abs(here.x - lock.x) + Math.abs(here.y - lock.y) + Math.abs(here.z - lock.z);
    if (moved > 0.08) {
      try {
        entity.teleport({ x: lock.x, y: lock.y, z: lock.z });
      } catch (error) {
        // Slowness still keeps them slow.
      }
    }
    if (system.currentTick % 10 === 0) chill(entity);
  }
}

function boxerFist(event) {
  const victim = event.hurtEntity;
  const attacker = event.damageSource?.damagingEntity;
  if (!victim?.isValid || attacker?.typeId !== "minecraft:player") return;
  if (event.damageSource.cause !== EntityDamageCause.entityAttack) return;
  if (boxerPunch.has(victim.id)) return;
  if (!wearing(attacker, EquipmentSlot.Head, BOXER_HELMET)) return;
  if (equipment(attacker, EquipmentSlot.Mainhand)) return;
  const extra = 6 - event.damage;
  if (extra <= 0) return;
  boxerPunch.add(victim.id);
  try {
    victim.applyDamage(extra, {
      cause: EntityDamageCause.entityAttack,
      damagingEntity: attacker,
    });
  } catch (error) {
    // The punch already landed. The extra points are skipped if the target is gone.
  }
  system.run(() => boxerPunch.delete(victim.id));
}

function calmBolt(event) {
  const entity = event.hurtEntity;
  if (!entity?.isValid) return;
  const extra = boltExtra.get(entity.id);
  if (!extra || system.currentTick > extra.until) {
    if (extra) boltExtra.delete(entity.id);
    return;
  }
  const cause = event.damageSource.cause;
  if (cause === EntityDamageCause.lightning && extra.skip > 0) {
    extra.skip -= 1;
    return;
  }
  if (!extraCauses.has(cause)) return;
  const health = entity.getComponent("minecraft:health");
  if (!health) return;
  try {
    health.setCurrentValue(Math.min(health.effectiveMax, health.currentValue + event.damage));
  } catch (error) {
    // The mob can already be dead from the 15-damage strike.
  }
}

function friendlyHit(attacker) {
  return Boolean(attacker && (friends.has(attacker.id) || isWhistleWolf(attacker.id)));
}

function onArmorHit(player, attacker) {
  if (!player?.isValid || friendlyHit(attacker)) return;
  igniteAttacker(player, attacker);
  startSpeed(player);
}

function onPlayerHurt(player, event) {
  if (event.damage <= 0 || !player.isValid) return;
  const attacker = event.damageSource?.damagingEntity;
  if (friendlyHit(attacker)) {
    heal(player, event.damage);
    return;
  }
  igniteAttacker(player, attacker);
  startSpeed(player);
}

function startSpeed(player) {
  if (!wearing(player, EquipmentSlot.Feet, BOOTS)) return;
  try {
    player.addEffect("speed", SPEED_TICKS, { amplifier: SPEED_AMPLIFIER, showParticles: false });
  } catch (error) {
    return;
  }
  const token = {};
  boosts.set(player.id, token);
  system.runTimeout(() => endBoost(player, token), SPEED_TICKS);
}

function endBoost(player, token) {
  if (boosts.get(player.id) !== token) return;
  boosts.delete(player.id);
  if (!player.isValid) return;
  try {
    player.removeEffect("speed");
  } catch (error) {
    // The player can leave before the 3 seconds finish.
  }
}

system.runInterval(() => {
  for (const player of world.getPlayers()) {
    if (boosts.has(player.id) && !wearing(player, EquipmentSlot.Feet, BOOTS)) {
      endBoost(player, boosts.get(player.id));
    }
    if (wearing(player, EquipmentSlot.Chest, CHEST)) sparkChest(player);
    if (wearing(player, EquipmentSlot.Chest, BLAZE_CHEST)) blazeChest(player);
    if (wearing(player, EquipmentSlot.Chest, HEALER_CHEST)) healerChest(player);
    dripMutts(player);
    if (equipment(player, EquipmentSlot.Mainhand)?.typeId === FRIEND_AXE) axeHearts(player);
  }
}, 5);

system.runInterval(() => {
  steerWhistleWolves();
  orderFriends();
  hideGhosts();
  showAimMarks();
  holdFrozen();
  healWearers();
}, 1);

function chestSpot(player) {
  const view = player.getViewDirection();
  const origin = player.location;
  return {
    x: origin.x + view.x * 0.3 + (Math.random() - 0.5) * 0.25,
    y: origin.y + 1.25 + (Math.random() - 0.5) * 0.2,
    z: origin.z + view.z * 0.3 + (Math.random() - 0.5) * 0.25,
  };
}

function sparkChest(player) {
  try {
    player.dimension.spawnParticle("mosttoolsz:chest_spark", chestSpot(player));
  } catch (error) {
    // The spark only exists while the resource pack is active.
  }
}

function blazeChest(player) {
  try {
    player.dimension.spawnParticle("mosttoolsz:blaze_flame", chestSpot(player));
  } catch (error) {
    // The flame only exists while the resource pack is active.
  }
}

function dripMutts(player) {
  let mutts = [];
  try {
    mutts = player.dimension.getEntities({
      type: MUTT,
      location: player.location,
      maxDistance: 32,
    });
  } catch (error) {
    mutts = [];
  }
  for (const mutt of mutts) {
    if (!mutt?.isValid) continue;
    try {
      mutt.dimension.spawnParticle("minecraft:basic_flame_particle", {
        x: mutt.location.x + (Math.random() - 0.5) * 0.4,
        y: mutt.location.y + 0.35,
        z: mutt.location.z + (Math.random() - 0.5) * 0.4,
      });
    } catch (error) {
      // The dog still burns its target if the drip cannot spawn.
    }
  }
}

function healerChest(player) {
  try {
    player.dimension.spawnParticle("mosttoolsz:healer_cross", chestSpot(player));
  } catch (error) {
    // The crosses only exist while the resource pack is active.
  }
}

function naturalRegenOn() {
  try {
    return world.gameRules.naturalRegeneration !== false;
  } catch (error) {
    return true;
  }
}

function healerGain(food, naturalOn) {
  if (food < HEALER_HUNGER_FLOOR) return 0;
  const faster = 1.5 / VANILLA_HEAL_TICKS;
  if (naturalOn && food >= VANILLA_HUNGER_FLOOR) return faster / 3;
  return faster;
}

function hungerOf(player) {
  try {
    return player.getComponent("minecraft:hunger")?.currentValue;
  } catch (error) {
    return undefined;
  }
}

function healWearers() {
  const naturalOn = naturalRegenOn();
  for (const player of world.getPlayers()) {
    if (!player.isValid || !wearing(player, EquipmentSlot.Chest, HEALER_CHEST)) {
      healerBank.delete(player.id);
      continue;
    }
    const health = player.getComponent("minecraft:health");
    if (!health || health.currentValue >= health.effectiveMax - 0.01) {
      healerBank.set(player.id, 0);
      continue;
    }
    const food = hungerOf(player);
    if (food == null) continue;
    const gain = healerGain(food, naturalOn);
    if (gain <= 0) continue;
    const bank = (healerBank.get(player.id) ?? 0) + gain;
    if (bank < 1) {
      healerBank.set(player.id, bank);
      continue;
    }
    const whole = Math.floor(bank);
    heal(player, whole);
    healerBank.set(player.id, bank - whole);
  }
}

function igniteAttacker(player, attacker) {
  if (!wearing(player, EquipmentSlot.Chest, BLAZE_CHEST)) return;
  if (!attacker?.isValid || attacker.id === player.id) return;
  if (!attacker.getComponent("minecraft:health")) return;
  try {
    attacker.setOnFire(4, true);
  } catch (error) {
    // Some damage sources cannot be set on fire.
  }
}

function leech(player, target) {
  const health = player.getComponent("minecraft:health");
  if (health && health.currentValue < health.effectiveMax - 0.01) {
    try {
      health.setCurrentValue(Math.min(health.effectiveMax, health.currentValue + 2));
    } catch (error) {
      // Full health, or a player who just died, skips the heart.
    }
  }
  const from = target.location;
  flyHeart(target.dimension, { x: from.x, y: from.y, z: from.z }, player);
}

function flyHeart(dimension, from, player) {
  const steps = 7;
  for (let step = 0; step <= steps; step++) {
    system.runTimeout(() => {
      if (!player.isValid) return;
      const dest = player.location;
      const t = step / steps;
      const arc = Math.sin(Math.PI * t) * 0.55;
      try {
        dimension.spawnParticle("mosttoolsz:life_heart", {
          x: from.x + (dest.x - from.x) * t,
          y: from.y + 1 + (dest.y + 1.2 - from.y - 1) * t + arc,
          z: from.z + (dest.z - from.z) * t,
        });
      } catch (error) {
        // Stop this heart if the dimension rejects the particle.
      }
    }, step * 2);
  }
}

world.afterEvents.playerLeave.subscribe((event) => {
  boosts.delete(event.playerId);
  ghosting.delete(event.playerId);
  aiming.delete(event.playerId);
  healerBank.delete(event.playerId);
});

function wearingGhost(player) {
  return wearing(player, EquipmentSlot.Legs, GHOST_LEGS);
}

function hideGhosts() {
  const active = new Set();
  const hidden = [];
  for (const player of world.getPlayers()) {
    if (!player.isValid || !player.isSneaking || !wearingGhost(player)) continue;
    active.add(player.id);
    hidden.push(player);
    try {
      player.addEffect("invisibility", 40, { amplifier: 0, showParticles: false });
    } catch (error) {
      // Target clearing still runs if this effect is missing.
    }
    sweepGhost(player);
  }
  if (hidden.length) {
    system.run(() => {
      for (const player of hidden) {
        if (!player.isValid || !player.isSneaking || !wearingGhost(player)) continue;
        sweepGhost(player);
      }
    });
  }
  for (const player of world.getPlayers()) {
    if (!ghosting.has(player.id) || active.has(player.id)) continue;
    try {
      player.removeEffect("invisibility");
    } catch (error) {
      // The player can already be gone.
    }
  }
  ghosting.clear();
  for (const id of active) ghosting.add(id);
}

function sweepGhost(player) {
  const seen = new Map();
  const place = player.location;
  let monsters = [];
  let close = [];
  try {
    monsters = player.dimension.getEntities({
      location: place,
      maxDistance: 48,
      families: ["monster"],
    });
  } catch (error) {
    monsters = [];
  }
  try {
    close = player.dimension.getEntities({
      location: place,
      maxDistance: 24,
      excludeTypes: ["minecraft:player", "minecraft:item", "minecraft:xp_orb"],
    });
  } catch (error) {
    close = [];
  }
  for (const mob of monsters) {
    if (mob?.isValid) seen.set(mob.id, mob);
  }
  for (const mob of close) {
    if (!mob?.isValid || mob.id === player.id) continue;
    let chasing = false;
    try {
      chasing = mob.target?.id === player.id;
    } catch (error) {
      chasing = false;
    }
    if (chasing || seen.has(mob.id)) seen.set(mob.id, mob);
  }
  for (const mob of seen.values()) releaseMob(mob, player);
}

function releaseMob(mob, player) {
  if (!mob?.isValid || !player?.isValid) return;
  if (friends.has(mob.id) || isWhistleWolf(mob.id)) return;
  const from = player.location;
  const at = mob.location;
  const dx = at.x - from.x;
  const dz = at.z - from.z;
  const distance = Math.hypot(dx, at.y - from.y, dz);
  let chasing = false;
  try {
    chasing = mob.target?.id === player.id;
  } catch (error) {
    chasing = distance < 12;
  }
  if (!chasing && distance > 16) return;
  try {
    mob.target = undefined;
  } catch (error) {
    // Turning and pushing still break the chase when the target cannot be cleared.
  }
  const scale = Math.hypot(dx, dz) || 1;
  try {
    mob.lookAt({
      x: at.x + (dx / scale) * 16,
      y: at.y + 1.2,
      z: at.z + (dz / scale) * 16,
    });
  } catch (error) {
    // Some mobs have no head to turn.
  }
  if (!chasing && distance > 5) return;
  try {
    mob.clearVelocity();
  } catch (error) {
    // The push still moves them.
  }
  const force = distance < 4 ? 0.95 : 0.5;
  try {
    mob.applyKnockback({ x: (dx / scale) * force, z: (dz / scale) * force }, 0.08);
  } catch (error) {
    try {
      mob.applyKnockback(dx / scale, dz / scale, force, 0.08);
    } catch (fallback) {
      // A mob that cannot be pushed still loses the player when the target clears.
    }
  }
}

function heal(entity, amount) {
  const health = entity.getComponent("minecraft:health");
  if (!health) return;
  try {
    health.setCurrentValue(Math.min(health.effectiveMax, health.currentValue + amount));
  } catch (error) {
    // The entity can die before the heal is applied.
  }
}

function isHostile(entity) {
  try {
    return entity.matches({ families: ["monster"] });
  } catch (error) {
    return false;
  }
}

function callWolves(player, target) {
  if (whistleUsed.has(target.id)) return;
  whistleUsed.add(target.id);
  const view = player.getViewDirection();
  const sideX = -view.z;
  const sideZ = view.x;
  const wolves = [];
  for (const sign of [-1, 1]) {
    try {
      const wolf = player.dimension.spawnEntity("minecraft:wolf", {
        x: player.location.x + sideX * sign + view.x,
        y: player.location.y,
        z: player.location.z + sideZ * sign + view.z,
      });
      try {
        wolf.getComponent("minecraft:tameable")?.tame(player);
      } catch (error) {
        // An untamed wolf still chases the mob it was spawned to fight.
      }
      try {
        wolf.applyDamage(1, { cause: EntityDamageCause.entityAttack, damagingEntity: target });
      } catch (error) {
        // The wolf still follows even if the anger hit is rejected.
      }
      wolves.push(wolf);
    } catch (error) {
      // Skip a wolf if that spot is blocked.
    }
  }
  whistlePacks.set(target.id, wolves);
}

function isWhistleWolf(id) {
  for (const wolves of whistlePacks.values()) {
    if (wolves.some((wolf) => wolf?.id === id)) return true;
  }
  return false;
}

function steerWhistleWolves() {
  for (const [targetId, wolves] of whistlePacks) {
    const target = world.getEntity(targetId);
    const health = target?.getComponent("minecraft:health");
    if (!target?.isValid || !health || health.currentValue <= 0) {
      for (const wolf of wolves) {
        if (!wolf?.isValid) continue;
        try {
          wolf.remove();
        } catch (error) {
          // A wolf that already left does not need to be removed.
        }
      }
      whistlePacks.delete(targetId);
      continue;
    }
    for (const wolf of wolves) {
      if (!wolf?.isValid) continue;
      const dx = target.location.x - wolf.location.x;
      const dy = target.location.y - wolf.location.y;
      const dz = target.location.z - wolf.location.z;
      const distance = Math.hypot(dx, dy, dz) || 1;
      if (distance < 8) continue;
      try {
        wolf.applyImpulse({
          x: (dx / distance) * 0.35,
          y: 0.04,
          z: (dz / distance) * 0.35,
        });
      } catch (error) {
        // The wolf can unload while it is still on the list.
      }
    }
  }
}

function befriend(target) {
  if (!isHostile(target) || friends.has(target.id)) return;
  friends.set(target.id, target);
}

function sendFriends(target) {
  if (friends.has(target.id)) return;
  friendTargetId = target.id;
}

function orderFriends() {
  const target = friendTargetId ? world.getEntity(friendTargetId) : null;
  const targetHealth = target?.getComponent("minecraft:health");
  const targetAlive = target?.isValid && targetHealth && targetHealth.currentValue > 0;
  if (!targetAlive) friendTargetId = null;
  for (const [id, friend] of friends) {
    const health = friend?.getComponent("minecraft:health");
    if (!friend?.isValid || !health || health.currentValue <= 0) {
      friends.delete(id);
      friendBite.delete(id);
      continue;
    }
    if (!targetAlive) continue;
    const dx = target.location.x - friend.location.x;
    const dy = target.location.y - friend.location.y;
    const dz = target.location.z - friend.location.z;
    const distance = Math.hypot(dx, dy, dz) || 1;
    if (distance > 2.4) {
      try {
        friend.applyImpulse({
          x: (dx / distance) * 0.28,
          y: Math.max(0, dy) * 0.04,
          z: (dz / distance) * 0.28,
        });
      } catch (error) {
        friends.delete(id);
      }
      continue;
    }
    if ((friendBite.get(id) ?? 0) > system.currentTick) continue;
    friendBite.set(id, system.currentTick + 12);
    try {
      target.applyDamage(3, { cause: EntityDamageCause.entityAttack, damagingEntity: friend });
    } catch (error) {
      // The enemy can die between the range check and the bite.
    }
  }
}

function axeHearts(player) {
  try {
    player.dimension.spawnParticle("mosttoolsz:life_heart", {
      x: player.location.x + (Math.random() - 0.5) * 0.7,
      y: player.location.y + 1.05,
      z: player.location.z + (Math.random() - 0.5) * 0.7,
    });
  } catch (error) {
    // Hearts only show while the resource pack is active.
  }
}

const gunReady = new Map();

function tryFireGun(player) {
  if (!player?.isValid) return;
  if ((gunReady.get(player.id) ?? 0) > system.currentTick) return;
  gunReady.set(player.id, system.currentTick + 8);
  const view = player.getViewDirection();
  const head = player.getHeadLocation();
  try {
    const bolt = player.dimension.spawnEntity("mosttoolsz:energy_bolt", {
      x: head.x + view.x * 1.4,
      y: head.y + view.y * 1.4,
      z: head.z + view.z * 1.4,
    });
    const projectile = bolt.getComponent("minecraft:projectile");
    projectile.owner = player;
    projectile.shoot({ x: view.x * 2.4, y: view.y * 2.4, z: view.z * 2.4 }, { uncertainty: 0 });
    try {
      bolt.lookAt({
        x: bolt.location.x + view.x * 8,
        y: bolt.location.y + view.y * 8,
        z: bolt.location.z + view.z * 8,
      });
    } catch (error) {
      // The bolt still flies if this build cannot turn it.
    }
    system.runTimeout(() => {
      if (bolt.isValid) bolt.remove();
    }, 80);
  } catch (error) {
    // The bolt can fail to spawn inside a block.
  }
}

const aiming = new Map();

function beginAim(player, typeId) {
  if (typeId !== ENERGY_GUN && typeId !== HOMING_BOW) return;
  if (!player?.id) return;
  aiming.set(player.id, typeId);
  holdAimTitle(player);
}

function holdAimTitle(player) {
  try {
    player.onScreenDisplay.setTitle("mosttoolsz_aim", {
      fadeInDuration: 0,
      stayDuration: 20,
      fadeOutDuration: 0,
    });
  } catch (error) {
    // The crosshair hides if the screen title cannot be set.
  }
}

function endAim(player) {
  if (!player?.id || !aiming.has(player.id)) return;
  aiming.delete(player.id);
  clearAimTitle(player);
}

function clearAimTitle(player) {
  try {
    player.onScreenDisplay.setTitle("", {
      fadeInDuration: 0,
      stayDuration: 0,
      fadeOutDuration: 0,
    });
  } catch (error) {
    // The crosshair only needs the title while this player is still loaded.
  }
}

world.afterEvents.itemStartUse.subscribe((event) => {
  beginAim(event.source, event.itemStack?.typeId);
});

world.afterEvents.itemStopUse.subscribe((event) => {
  endAim(event.source);
});

world.afterEvents.itemReleaseUse.subscribe((event) => {
  endAim(event.source);
  if (event.itemStack?.typeId === ENERGY_GUN) tryFireGun(event.source);
});

world.afterEvents.itemCompleteUse.subscribe((event) => {
  endAim(event.source);
  if (event.itemStack?.typeId === ENERGY_GUN) tryFireGun(event.source);
});

function showAimMarks() {
  for (const player of world.getPlayers()) {
    const wanted = aiming.get(player.id);
    if (!wanted || !player.isValid) continue;
    if (equipment(player, EquipmentSlot.Mainhand)?.typeId !== wanted) {
      aiming.delete(player.id);
      clearAimTitle(player);
      continue;
    }
    if (system.currentTick % 5 !== 0) continue;
    holdAimTitle(player);
  }
}
