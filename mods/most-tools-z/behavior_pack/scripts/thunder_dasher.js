import { world, system, EquipmentSlot } from "@minecraft/server";

const SWORD = "mosttoolsz:thunder_dasher";
const WINDOW = 20;
const REACH = 10;
const STEP = 0.5;
const LIFT = 2.12;
const HIT_RADIUS = 1.4;

const lastJump = new Map();
const wasJumping = new Map();

function holding(player) {
  try {
    return player.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Mainhand)?.typeId === SWORD;
  } catch (error) {
    return false;
  }
}

function direction(player) {
  const view = player.getViewDirection();
  const length = Math.hypot(view.x, view.z);
  if (length < 0.15) {
    const yaw = (player.getRotation().y * Math.PI) / 180;
    return { x: -Math.sin(yaw), z: Math.cos(yaw) };
  }
  return { x: view.x / length, z: view.z / length };
}

function blocked(dimension, x, y, z) {
  try {
    const block = dimension.getBlock({ x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) });
    if (!block || block.isAir || block.isLiquid) return false;
    return block.isSolid !== false;
  } catch (error) {
    return true;
  }
}

function openAt(dimension, x, y, z) {
  return !blocked(dimension, x, y, z) && !blocked(dimension, x, y + 1, z);
}

function pathEnd(player, dir) {
  let x = player.location.x;
  let y = player.location.y;
  let z = player.location.z;
  const steps = Math.round(REACH / STEP);
  for (let i = 0; i < steps; i++) {
    const nx = x + dir.x * STEP;
    const nz = z + dir.z * STEP;
    if (openAt(player.dimension, nx, y, nz)) {
      x = nx;
      z = nz;
      continue;
    }
    if (openAt(player.dimension, nx, y + 1, nz)) {
      x = nx;
      y += 1;
      z = nz;
      continue;
    }
    break;
  }
  return { x, y, z };
}

function living(entity, player) {
  return (
    entity?.isValid &&
    entity.id !== player.id &&
    entity.typeId !== "minecraft:player" &&
    entity.getComponent("minecraft:health")
  );
}

function crossed(start, end, mob) {
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  const span = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((mob.location.x - start.x) * dx + (mob.location.z - start.z) * dz) / span));
  const dist = Math.hypot(mob.location.x - (start.x + dx * t), mob.location.z - (start.z + dz * t));
  const low = Math.min(start.y, end.y) - 0.5;
  const high = Math.max(start.y, end.y) + 2.2;
  return dist <= HIT_RADIUS && mob.location.y <= high && mob.location.y + 2 >= low;
}

function launch(mob) {
  try {
    mob.clearVelocity();
  } catch (error) {
    // The knockback still applies if this build cannot clear motion first.
  }
  try {
    mob.applyKnockback({ x: 0, z: 0 }, LIFT);
    return;
  } catch (error) {
    // Older builds take the four-number form.
  }
  try {
    mob.applyKnockback(0, 0, 0, LIFT);
  } catch (error) {
    // The dash still moves the player if this mob cannot be launched.
  }
}

function spark(dimension, x, y, z) {
  try {
    dimension.spawnParticle("minecraft:electric_spark_particle", { x, y, z });
  } catch (error) {
    // The dash does not depend on the spark.
  }
}

function sparks(dimension, start, end) {
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    spark(dimension, start.x + dx * t, start.y + 1, start.z + dz * t);
  }
}

function dash(player) {
  const dir = direction(player);
  const start = { x: player.location.x, y: player.location.y, z: player.location.z };
  const end = pathEnd(player, dir);
  if (Math.hypot(end.x - start.x, end.z - start.z) < 0.4) return;
  const rotation = player.getRotation();
  try {
    player.teleport(end, { rotation, checkForBlocks: false });
  } catch (error) {
    try {
      player.teleport(end);
    } catch (again) {
      return;
    }
  }
  sparks(player.dimension, start, end);
  try {
    player.dimension.playSound("item.trident.riptide_1", end, { volume: 0.8, pitch: 1.2 });
  } catch (error) {
    // The move still happens if this sound is missing.
  }
  try {
    player.dimension.playSound("item.trident.thunder", end, { volume: 0.4, pitch: 1.5 });
  } catch (error) {
    // Sparks still show the dash.
  }
  let mobs = [];
  try {
    mobs = player.dimension.getEntities({
      location: { x: (start.x + end.x) / 2, y: start.y + 1, z: (start.z + end.z) / 2 },
      maxDistance: REACH / 2 + HIT_RADIUS + 1,
    });
  } catch (error) {
    return;
  }
  for (const mob of mobs) {
    if (!living(mob, player) || !crossed(start, end, mob)) continue;
    launch(mob);
    spark(mob.dimension, mob.location.x, mob.location.y + 1, mob.location.z);
  }
}

system.runInterval(() => {
  for (const player of world.getPlayers()) {
    let jumping = false;
    try {
      jumping = player.isJumping;
    } catch (error) {
      continue;
    }
    const held = wasJumping.get(player.id) ?? false;
    wasJumping.set(player.id, jumping);
    if (!jumping || held) continue;
    const now = system.currentTick;
    const previous = lastJump.get(player.id) ?? -100;
    lastJump.set(player.id, now);
    if (now - previous > WINDOW || !holding(player)) continue;
    lastJump.set(player.id, -100);
    dash(player);
  }
}, 1);
