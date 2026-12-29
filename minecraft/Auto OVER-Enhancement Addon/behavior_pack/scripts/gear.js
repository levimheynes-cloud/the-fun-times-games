import { world, system, EquipmentSlot } from "@minecraft/server";
import { actualLevel, isNative, readLevels, toolSpeed } from "./enchants.js";

const ARMOR = [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet];
const remembered = new Map();
const breath = new Map();
const groundY = new Map();
const loyalUntil = new Map();

function itemIn(player, slot) {
  return player.getComponent("minecraft:equippable")?.getEquipment(slot);
}

function wet(entity) {
  try {
    return entity.isInWater;
  } catch (error) {
    return false;
  }
}

function sneaking(player) {
  try {
    return player.isSneaking;
  } catch (error) {
    return false;
  }
}

function blockBelow(player) {
  try {
    return player.dimension.getBlock({
      x: Math.floor(player.location.x),
      y: Math.floor(player.location.y) - 1,
      z: Math.floor(player.location.z),
    });
  } catch (error) {
    return undefined;
  }
}

function hasteAmplifier(ratio) {
  const levels = Math.round((ratio - 1) / 0.2);
  return Math.max(0, Math.min(255, levels - 1));
}

export function fallBlocks(player) {
  const y = player.location.y;
  let onGround = false;
  try {
    onGround = player.isOnGround;
  } catch (error) {
    onGround = false;
  }
  if (onGround) {
    groundY.set(player.id, y);
    return 0;
  }
  const start = groundY.get(player.id);
  if (start == null) return 0;
  return Math.max(0, start - y);
}

function freeze(player, radius) {
  const origin = player.location;
  const reach = Math.min(radius, 6);
  for (let dx = -reach; dx <= reach; dx++) {
    for (let dz = -reach; dz <= reach; dz++) {
      if (dx * dx + dz * dz > reach * reach) continue;
      let block;
      try {
        block = player.dimension.getBlock({
          x: Math.floor(origin.x) + dx,
          y: Math.floor(origin.y) - 1,
          z: Math.floor(origin.z) + dz,
        });
      } catch (error) {
        continue;
      }
      if (!block || block.typeId !== "minecraft:water") continue;
      try {
        const depth = block.permutation.getState("liquid_depth");
        if (depth !== 0 && depth !== undefined) continue;
        block.setType("minecraft:frosted_ice");
      } catch (error) {
        // Flowing water and unloaded chunks are left alone.
      }
    }
  }
}

export function rememberedLevels(player) {
  const row = remembered.get(player.id);
  if (!row) return undefined;
  if (system.currentTick - row.tick > 40) return undefined;
  return row.levels;
}

function movement(player) {
  const boots = readLevels(itemIn(player, EquipmentSlot.Feet));
  const legs = readLevels(itemIn(player, EquipmentSlot.Legs));
  const feet = itemIn(player, EquipmentSlot.Feet);
  const legItem = itemIn(player, EquipmentSlot.Legs);
  let amplifier = -1;
  if (boots && wet(player) && (boots.depth_strider ?? 0) > actualLevel(feet, "depth_strider")) amplifier = 4;
  const under = blockBelow(player)?.typeId;
  if (boots && (under === "minecraft:soul_sand" || under === "minecraft:soul_soil")) {
    if ((boots.soul_speed ?? 0) > actualLevel(feet, "soul_speed")) amplifier = Math.max(amplifier, 4);
  }
  if (legs && sneaking(player) && (legs.swift_sneak ?? 0) > actualLevel(legItem, "swift_sneak")) amplifier = Math.max(amplifier, 4);
  if (amplifier >= 0) {
    try {
      player.addEffect("speed", 30, { amplifier, showParticles: false });
    } catch (error) {
      // Speed is optional if this player cannot take effects.
    }
  }

  const frost = itemIn(player, EquipmentSlot.Feet);
  const frostWant = readLevels(frost)?.frost_walker ?? 0;
  if (frostWant > actualLevel(frost, "frost_walker")) freeze(player, 6);

  let breathWant = 0;
  let breathHave = 0;
  for (const slot of ARMOR) {
    const piece = itemIn(player, slot);
    breathWant = Math.max(breathWant, readLevels(piece)?.respiration ?? 0);
    breathHave = Math.max(breathHave, actualLevel(piece, "respiration"));
  }
  if (breathWant > breathHave && wet(player)) {
    const step = (breath.get(player.id) ?? 0) + 1;
    breath.set(player.id, step);
    if (step % 2 === 0) {
      try {
        player.addEffect("water_breathing", 20, { amplifier: 0, showParticles: false });
      } catch (error) {
        // Breath still follows the normal Respiration enchant.
      }
    }
  }
}

function mining(player) {
  const held = itemIn(player, EquipmentSlot.Mainhand);
  const have = actualLevel(held, "efficiency");
  let ratio = 1;
  if ((readLevels(held)?.efficiency ?? 0) > have && have > 0) {
    const tool = toolSpeed(held.typeId);
    const bonus = have * have + 1;
    ratio = (tool + bonus * 2) / (tool + bonus);
  }
  const helmet = itemIn(player, EquipmentSlot.Head);
  if (wet(player) && (readLevels(helmet)?.aqua_affinity ?? 0) > actualLevel(helmet, "aqua_affinity")) ratio *= 2;
  if (ratio <= 1.01) return;
  try {
    player.addEffect("haste", 30, {
      amplifier: hasteAmplifier(ratio),
      showParticles: false,
    });
  } catch (error) {
    // The normal Efficiency enchant still mines if haste cannot be applied.
  }
}

function pullTridents(player) {
  if ((loyalUntil.get(player.id) ?? 0) < system.currentTick) return;
  let tridents = [];
  try {
    tridents = player.dimension.getEntities({
      type: "minecraft:thrown_trident",
      location: player.location,
      maxDistance: 32,
    });
  } catch (error) {
    return;
  }
  for (const trident of tridents) {
    try {
      const velocity = trident.getVelocity();
      const dx = player.location.x - trident.location.x;
      const dy = player.location.y + 1 - trident.location.y;
      const dz = player.location.z - trident.location.z;
      if (dx * velocity.x + dy * velocity.y + dz * velocity.z <= 0) continue;
      trident.applyImpulse({ x: velocity.x, y: velocity.y, z: velocity.z });
    } catch (error) {
      // A trident still returns at the normal Loyalty speed.
    }
  }
}

system.runInterval(() => {
  for (const player of world.getPlayers()) {
    if (!player.isValid) continue;
    const held = itemIn(player, EquipmentSlot.Mainhand);
    if (isNative(held)) {
      remembered.delete(player.id);
    } else {
      const levels = readLevels(held);
      if (levels) remembered.set(player.id, { levels, tick: system.currentTick });
      if ((levels?.loyalty ?? 0) > actualLevel(held, "loyalty")) loyalUntil.set(player.id, system.currentTick + 200);
    }
    try {
      fallBlocks(player);
      mining(player);
      movement(player);
      pullTridents(player);
    } catch (error) {
      // One player failing a block lookup should not stop the others.
    }
  }
}, 10);

try {
  world.afterEvents.itemReleaseUse?.subscribe((event) => {
    const player = event.source;
    const item = event.itemStack;
    if (!player?.isValid || item?.typeId !== "minecraft:trident") return;
    if ((readLevels(item)?.riptide ?? 0) <= actualLevel(item, "riptide")) return;
    system.run(() => {
      if (!player.isValid) return;
      try {
        const velocity = player.getVelocity();
        player.applyImpulse({ x: velocity.x, y: velocity.y, z: velocity.z });
      } catch (error) {
        // Riptide still launches at its normal distance.
      }
    });
  });
} catch (error) {
  // Riptide keeps its normal launch if this event is missing.
}
