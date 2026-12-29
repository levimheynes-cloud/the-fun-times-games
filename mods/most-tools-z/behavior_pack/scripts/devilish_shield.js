import { world, system, EquipmentSlot, EntityDamageCause } from "@minecraft/server";

const SHIELD = "mosttoolsz:devilish_shield";
const reflected = new Set();

function itemIn(player, slot) {
  return player.getComponent("minecraft:equippable")?.getEquipment(slot);
}

function holdingShield(player) {
  return (
    itemIn(player, EquipmentSlot.Mainhand)?.typeId === SHIELD ||
    itemIn(player, EquipmentSlot.Offhand)?.typeId === SHIELD
  );
}

function livingAttacker(source) {
  const direct = source?.damagingEntity;
  if (!direct?.isValid) return undefined;
  try {
    const projectile = direct.getComponent("minecraft:projectile");
    const owner = projectile?.owner;
    if (owner?.isValid && owner.getComponent("minecraft:health")) return owner;
  } catch (error) {
    // A normal hit has no projectile owner.
  }
  if (direct.getComponent("minecraft:health")) return direct;
  return undefined;
}

function restore(player, amount) {
  const health = player.getComponent("minecraft:health");
  if (!health) return;
  try {
    health.setCurrentValue(Math.min(health.effectiveMax, health.currentValue + amount));
  } catch (error) {
    // The hit already landed if this player is no longer there.
  }
}

world.afterEvents.entityHurt.subscribe((event) => {
  const player = event.hurtEntity;
  if (!player?.isValid || player.typeId !== "minecraft:player") return;
  if (reflected.has(player.id) || event.damage <= 0) return;
  if (!player.isSneaking || !holdingShield(player)) return;
  const attacker = livingAttacker(event.damageSource);
  if (!attacker || attacker.id === player.id) return;

  const amount = event.damage;
  restore(player, amount);
  reflected.add(attacker.id);
  try {
    attacker.applyDamage(amount * 2, {
      cause: EntityDamageCause.entityAttack,
      damagingEntity: player,
    });
  } catch (error) {
    // The attack was still stopped if the attacker is already gone.
  }
  try {
    attacker.setOnFire(2, true);
  } catch (error) {
    // The returned hit still lands if this mob cannot burn.
  }
  system.run(() => reflected.delete(attacker.id));
});

system.runInterval(() => {
  for (const player of world.getPlayers()) {
    if (!player.isValid || !holdingShield(player)) continue;
    const spot = player.location;
    for (let i = 0; i < 2; i++) {
      try {
        player.dimension.spawnParticle("mosttoolsz:devil_cross", {
          x: spot.x + (Math.random() - 0.5) * 1.6,
          y: spot.y + 0.4 + Math.random() * 1.6,
          z: spot.z + (Math.random() - 0.5) * 1.6,
        });
      } catch (error) {
        // The crosses only show while the resource pack is active.
      }
    }
  }
}, 8);
