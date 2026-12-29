import { world, system, EquipmentSlot } from "@minecraft/server";
import { actualLevel, enhanceItem, readLevels } from "./enchants.js";

const SLOTS = [
  EquipmentSlot.Mainhand,
  EquipmentSlot.Offhand,
  EquipmentSlot.Head,
  EquipmentSlot.Chest,
  EquipmentSlot.Legs,
  EquipmentSlot.Feet,
];

const wear = new Map();

function adjustDurability(item, before) {
  const durability = item.getComponent("minecraft:durability");
  if (!durability || !before || before.typeId !== item.typeId) return false;
  const levels = readLevels(item);
  if (!levels) return false;
  const damage = durability.damage;
  if (damage < before.damage && (levels.mending ?? 0) > actualLevel(item, "mending")) {
    durability.damage = Math.max(0, damage - (before.damage - damage));
    return true;
  }
  const lost = damage - before.damage;
  if (lost <= 0 || lost > 4) return false;
  if ((levels.unbreaking ?? 0) <= actualLevel(item, "unbreaking")) return false;
  let saved = 0;
  for (let point = 0; point < lost; point++) {
    if (Math.random() < 0.5) saved++;
  }
  if (saved <= 0) return false;
  durability.damage = Math.max(0, damage - saved);
  return true;
}

function selectedIndex(player) {
  try {
    if (typeof player.selectedSlotIndex === "number") return player.selectedSlotIndex;
  } catch (error) {
    // Older builds name this field differently.
  }
  try {
    if (typeof player.selectedSlot === "number") return player.selectedSlot;
  } catch (error) {
    return undefined;
  }
  return undefined;
}

function keptCopy(item) {
  try {
    if (typeof item.clone === "function") return item.clone();
  } catch (error) {
    // The original stack is still written if cloning is unavailable.
  }
  return item;
}

function writeSlot(player, equip, slot, item) {
  const saved = keptCopy(item);
  const index = selectedIndex(player);
  system.run(() => {
    if (!player.isValid) return;
    if (slot === EquipmentSlot.Mainhand && index != null) {
      try {
        const container = player.getComponent("minecraft:inventory")?.container;
        const current = container?.getItem(index);
        if (container && (!current || current.typeId === saved.typeId)) container.setItem(index, saved);
      } catch (error) {
        // The hotbar stack is what remains after the tool is put away.
      }
      if (selectedIndex(player) !== index) return;
    }
    try {
      equip.setEquipment(slot, saved);
    } catch (error) {
      // The slot can reject the write if the item broke on this tick.
    }
  });
}

function sync(player) {
  const equip = player.getComponent("minecraft:equippable");
  if (!equip) return;
  for (const slot of SLOTS) {
    const key = `${player.id}:${slot}`;
    let item;
    if (slot === EquipmentSlot.Mainhand) {
      const index = selectedIndex(player);
      try {
        item = player.getComponent("minecraft:inventory")?.container?.getItem(index);
      } catch (error) {
        item = undefined;
      }
    }
    if (!item) {
      try {
        item = equip.getEquipment(slot);
      } catch (error) {
        continue;
      }
    }
    if (!item) {
      wear.delete(key);
      continue;
    }
    const before = wear.get(key);
    let changed = false;
    try {
      if (adjustDurability(item, before)) changed = true;
    } catch (error) {
      // Durability can disappear if the item breaks on this tick.
    }
    try {
      const enhanced = enhanceItem(item);
      if (enhanced) {
        item = enhanced;
        changed = true;
      }
    } catch (error) {
      // Leave the item as it is if this enchantment cannot be written.
    }
    if (changed) writeSlot(player, equip, slot, item);
    const damage = item.getComponent("minecraft:durability")?.damage ?? 0;
    wear.set(key, { typeId: item.typeId, damage });
  }
}

system.runInterval(() => {
  for (const player of world.getPlayers()) {
    if (!player.isValid) continue;
    sync(player);
  }
}, 1);
