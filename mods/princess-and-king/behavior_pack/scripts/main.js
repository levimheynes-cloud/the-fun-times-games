import { world, system, ItemStack, BlockPermutation, EquipmentSlot } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { WAND_MENU } from "./blocks.js";

const WAND = "princessking:wand";
const CROWN = "princessking:crown";
const DRESS = "princessking:dress";
const PRINCESS_KEY = "princessking:princess";
const KING_KEY = "princessking:king";

const menuOpen = new Set();

system.beforeEvents.startup.subscribe((event) => {
  try {
    event.itemComponentRegistry.registerCustomComponent("princessking:wand", {
      onUse(data) {
        const player = data.source;
        if (!player) return;
        system.run(() => openWandAtLook(player));
      },
      onUseOn(data) {
        const player = data.source;
        const block = data.block;
        if (!player || !block) return;
        const x = Math.floor(block.location.x);
        const y = Math.floor(block.location.y);
        const z = Math.floor(block.location.z);
        system.run(() => {
          if (!player.isValid) return;
          queueMenu(player, player.dimension, x, y, z);
        });
      },
    });
  } catch (error) {
    // Block taps still open the menu through the world events.
  }
});

function savedName(key) {
  const value = world.getDynamicProperty(key);
  return typeof value === "string" ? value : "";
}

function assignRole(player) {
  const name = player.name;
  if (!name) return "";
  const princess = savedName(PRINCESS_KEY);
  const king = savedName(KING_KEY);
  if (princess === name) return "Princess";
  if (king === name) return "King";
  if (!princess) {
    world.setDynamicProperty(PRINCESS_KEY, name);
    return "Princess";
  }
  if (!king) {
    world.setDynamicProperty(KING_KEY, name);
    return "King";
  }
  return "";
}

function roleOf(player) {
  const name = player.name;
  if (name && savedName(PRINCESS_KEY) === name) return "Princess";
  if (name && savedName(KING_KEY) === name) return "King";
  try {
    if (player.hasTag("princess")) return "Princess";
    if (player.hasTag("king")) return "King";
  } catch (error) {
    // The saved name still decides the role.
  }
  return "";
}

function holdingWand(event) {
  if (event.itemStack?.typeId === WAND) return true;
  const player = event.source ?? event.player;
  try {
    return player?.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Mainhand)?.typeId === WAND;
  } catch (error) {
    return false;
  }
}

function openWandAtLook(player) {
  if (!player?.isValid) return;
  let hit;
  try {
    hit = player.getBlockFromViewDirection({ maxDistance: 6 });
  } catch (error) {
    return;
  }
  if (!hit?.block) {
    player.sendMessage("Look at a block, then use the Magic Wand.");
    return;
  }
  queueMenu(player, player.dimension, Math.floor(hit.block.location.x), Math.floor(hit.block.location.y), Math.floor(hit.block.location.z));
}

function changeBlock(player, block, choice) {
  if (!block || block.typeId === "minecraft:air" || block.typeId === "minecraft:bedrock") {
    player.sendMessage("The wand cannot change that block.");
    return;
  }
  try {
    block.setPermutation(BlockPermutation.resolve(choice.id));
    player.onScreenDisplay.setActionBar(`Changed to ${choice.name}`);
  } catch (error) {
    player.sendMessage("The wand cannot change that block.");
  }
}

function queueMenu(player, dimension, x, y, z) {
  if (!player?.isValid || menuOpen.has(player.id)) return;
  if (!roleOf(player)) {
    player.sendMessage("Only the Princess and the King can use the Magic Wand.");
    return;
  }
  let block;
  try {
    block = dimension.getBlock({ x, y, z });
  } catch (error) {
    return;
  }
  if (!block || block.typeId === "minecraft:air" || block.typeId === "minecraft:bedrock") {
    player.sendMessage("The wand cannot change that block.");
    return;
  }
  menuOpen.add(player.id);
  system.run(() => {
    if (!player.isValid) {
      menuOpen.delete(player.id);
      return;
    }
    openMenu(player, dimension, x, y, z);
  });
}

function showForm(player, form) {
  try {
    return form.show(player);
  } catch (error) {
    menuOpen.delete(player.id);
    if (player.isValid) player.sendMessage("The wand menu could not open. Try again.");
    return undefined;
  }
}

function finishMenu(player) {
  menuOpen.delete(player.id);
}

function openMenu(player, dimension, x, y, z) {
  const form = new ActionFormData().title("Magic Wand").body("Pick a group. Ores are first.");
  for (const group of WAND_MENU) form.button(group.name);
  const pending = showForm(player, form);
  if (!pending) return;
  pending
    .then((response) => {
      if (!player.isValid || response.canceled || response.selection === undefined) {
        finishMenu(player);
        return;
      }
      const group = WAND_MENU[response.selection];
      if (!group) {
        finishMenu(player);
        return;
      }
      if (group.pages) openPages(player, dimension, x, y, z, group);
      else openBlocks(player, dimension, x, y, z, group.name, group.blocks, () => openMenu(player, dimension, x, y, z));
    })
    .catch(() => {
      finishMenu(player);
      if (player.isValid) player.sendMessage("The wand menu could not open. Try again.");
    });
}

function openPages(player, dimension, x, y, z, group) {
  const form = new ActionFormData().title(group.name).body("Pick a page.");
  form.button("Back");
  for (const page of group.pages) form.button(page.name);
  const pending = showForm(player, form);
  if (!pending) return;
  pending
    .then((response) => {
      if (!player.isValid || response.canceled || response.selection === undefined) {
        finishMenu(player);
        return;
      }
      if (response.selection === 0) {
        openMenu(player, dimension, x, y, z);
        return;
      }
      const page = group.pages[response.selection - 1];
      if (!page) {
        finishMenu(player);
        return;
      }
      openBlocks(player, dimension, x, y, z, page.name, page.blocks, () => openPages(player, dimension, x, y, z, group));
    })
    .catch(() => {
      finishMenu(player);
      if (player.isValid) player.sendMessage("The wand menu could not open. Try again.");
    });
}

function openBlocks(player, dimension, x, y, z, title, blocks, back) {
  const form = new ActionFormData().title(title).body("Pick a block.");
  form.button("Back");
  for (const choice of blocks) form.button(choice.name);
  const pending = showForm(player, form);
  if (!pending) return;
  pending
    .then((response) => {
      if (!player.isValid || response.canceled || response.selection === undefined) {
        finishMenu(player);
        return;
      }
      if (response.selection === 0) {
        back();
        return;
      }
      const choice = blocks[response.selection - 1];
      finishMenu(player);
      if (!choice) return;
      let block;
      try {
        block = dimension.getBlock({ x, y, z });
      } catch (error) {
        return;
      }
      changeBlock(player, block, choice);
    })
    .catch(() => {
      finishMenu(player);
      if (player.isValid) player.sendMessage("The wand menu could not open. Try again.");
    });
}

function hasWand(container) {
  for (let slot = 0; slot < container.size; slot++) {
    if (container.getItem(slot)?.typeId === WAND) return true;
  }
  return false;
}

const wandPending = new Set();

function giveWand(player) {
  if (!player?.isValid || !roleOf(player) || wandPending.has(player.id)) return;
  wandPending.add(player.id);
  attemptWand(player, 100);
}

function attemptWand(player, triesLeft) {
  if (!player.isValid || !roleOf(player)) {
    wandPending.delete(player.id);
    return;
  }
  const container = player.getComponent("minecraft:inventory")?.container;
  if (!container) {
    if (triesLeft > 0) {
      system.run(() => attemptWand(player, triesLeft - 1));
      return;
    }
    wandPending.delete(player.id);
    player.sendMessage("The Magic Wand could not be given yet. Leave the world and join again.");
    return;
  }
  if (hasWand(container)) {
    wandPending.delete(player.id);
    return;
  }
  try {
    const leftover = container.addItem(new ItemStack(WAND, 1));
    wandPending.delete(player.id);
    if (leftover) player.sendMessage("Your inventory is full, so the Magic Wand did not fit.");
    else player.sendMessage("You receive a Magic Wand.");
  } catch (error) {
    if (triesLeft > 0) {
      system.run(() => attemptWand(player, triesLeft - 1));
      return;
    }
    wandPending.delete(player.id);
    player.sendMessage("The Magic Wand could not be given yet. Leave the world and join again.");
  }
}

const MERMAID_EFFECTS = [
  ["minecraft:water_breathing", 4],
  ["minecraft:dolphins_grace", 2],
  ["minecraft:speed", 2],
];

const mermaid = new Set();

function isWater(block) {
  if (!block) return false;
  const id = block.typeId;
  return id === "minecraft:water" || id === "minecraft:flowing_water" || id === "minecraft:bubble_column";
}

function touchingWater(player) {
  try {
    if (player.isInWater) return true;
  } catch (error) {
    // Older builds expose water only through the blocks at her feet.
  }
  const x = Math.floor(player.location.x);
  const y = Math.floor(player.location.y);
  const z = Math.floor(player.location.z);
  try {
    const dimension = player.dimension;
    return isWater(dimension.getBlock({ x, y, z })) || isWater(dimension.getBlock({ x, y: y + 1, z }));
  } catch (error) {
    return false;
  }
}

function giveEffect(player, effect, amplifier) {
  try {
    player.addEffect(effect, 30, { amplifier, showParticles: false });
  } catch (error) {
    try {
      player.addEffect(effect, 200, { amplifier: 0, showParticles: false });
    } catch (fallback) {
      // This build cannot grant that effect.
    }
  }
}

function becomeMermaid(player) {
  for (const [effect, amplifier] of MERMAID_EFFECTS) giveEffect(player, effect, amplifier);
  try {
    const place = player.location;
    player.dimension.spawnParticle("minecraft:bubble_column_up_particle", {
      x: place.x,
      y: place.y + 0.8,
      z: place.z,
    });
  } catch (error) {
    // The breathing and swim effects still apply without the bubbles.
  }
}

function endMermaid(player) {
  for (const [effect] of MERMAID_EFFECTS) {
    try {
      player.removeEffect(effect);
    } catch (error) {
      // The effect already wore off.
    }
  }
}

function updateMermaid(player) {
  if (!player.isValid || roleOf(player) !== "Princess") {
    if (mermaid.has(player.id)) {
      mermaid.delete(player.id);
      if (player.isValid) endMermaid(player);
    }
    return;
  }
  const inWater = touchingWater(player);
  const wasMermaid = mermaid.has(player.id);
  if (inWater) {
    becomeMermaid(player);
    if (!wasMermaid) {
      mermaid.add(player.id);
      player.sendMessage("You become a mermaid.");
      try {
        player.onScreenDisplay.setActionBar("Mermaid");
      } catch (error) {
        // The chat line already announced it.
      }
    }
    return;
  }
  if (!wasMermaid) return;
  mermaid.delete(player.id);
  endMermaid(player);
  player.sendMessage("You return to normal.");
}

function welcome(player, role) {
  try {
    player.onScreenDisplay.setTitle(`You are the ${role}`);
  } catch (error) {
    // The chat line still tells them the role.
  }
  player.sendMessage(`You are the ${role}.`);
  player.sendMessage("Tap a block with the Magic Wand, pick a group, then pick the new block. Ores are in the first group.");
  if (role === "Princess") {
    player.sendMessage("You wear a crown and a pink dress.");
    player.sendMessage("In water you become a mermaid. You can breathe and swim faster until you leave.");
  }
  if (role === "King") player.sendMessage("While you touch water, attacks and other damage cannot hurt you.");
}

world.afterEvents.playerSpawn.subscribe((event) => {
  const player = event.player;
  if (!player?.isValid) return;
  const role = assignRole(player);
  if (!role) return;
  try {
    player.addTag(role === "Princess" ? "princess" : "king");
  } catch (error) {
    // The saved name still decides who can use the wand.
  }
  if (event.initialSpawn) welcome(player, role);
  system.run(() => {
    giveWand(player);
    updatePrincessLook(player);
  });
});

function listen(signal, handler) {
  try {
    signal.subscribe(handler);
  } catch (error) {
    // This engine does not provide that event.
  }
}

listen(world.afterEvents.itemStartUseOn, (event) => {
  if (!holdingWand(event) || !event.block) return;
  const player = event.source;
  queueMenu(player, player.dimension, Math.floor(event.block.location.x), Math.floor(event.block.location.y), Math.floor(event.block.location.z));
});

listen(world.beforeEvents.playerInteractWithBlock, (event) => {
  if (event.itemStack?.typeId !== WAND) return;
  try {
    event.cancel = true;
  } catch (error) {
    // The menu still opens if this build cannot stop the tap.
  }
  const player = event.player;
  const block = event.block;
  if (!player || !block) return;
  const x = Math.floor(block.location.x);
  const y = Math.floor(block.location.y);
  const z = Math.floor(block.location.z);
  const dimension = player.dimension;
  system.run(() => queueMenu(player, dimension, x, y, z));
});

listen(world.afterEvents.playerInteractWithBlock, (event) => {
  const item = event.itemStack ?? event.beforeItemStack;
  if (item?.typeId !== WAND) return;
  const block = event.block;
  queueMenu(event.player, event.player.dimension, Math.floor(block.location.x), Math.floor(block.location.y), Math.floor(block.location.z));
});

listen(world.afterEvents.itemStartUse, (event) => {
  const player = event.source;
  if (!holdingWand(event) || !player?.isValid) return;
  let hit;
  try {
    hit = player.getBlockFromViewDirection({ maxDistance: 6 });
  } catch (error) {
    return;
  }
  if (!hit?.block) return;
  queueMenu(player, player.dimension, Math.floor(hit.block.location.x), Math.floor(hit.block.location.y), Math.floor(hit.block.location.z));
});

const KING_WARD = "minecraft:resistance";
const warded = new Set();
const kingHealth = new Map();

function shieldKing(player, damageJustTaken = 0) {
  try {
    const health = player.getComponent("minecraft:health");
    if (!health) return;
    const saved = kingHealth.get(player.id);
    const repaired = Math.min(health.defaultValue, health.currentValue + damageJustTaken);
    if (typeof saved !== "number") {
      kingHealth.set(player.id, repaired);
      if (health.currentValue < repaired) health.setCurrentValue(repaired);
      return;
    }
    const keep = Math.max(saved, repaired);
    kingHealth.set(player.id, keep);
    if (health.currentValue < keep) health.setCurrentValue(keep);
  } catch (error) {
    // Health cannot be read for this player right now.
  }
}

function endWard(player) {
  warded.delete(player.id);
  kingHealth.delete(player.id);
  try {
    player.removeEffect(KING_WARD);
  } catch (error) {
    // The shield already wore off.
  }
}

function updateKing(player) {
  if (!player.isValid || roleOf(player) !== "King") {
    if (warded.has(player.id)) endWard(player);
    return;
  }
  if (!touchingWater(player)) {
    if (!warded.has(player.id)) return;
    endWard(player);
    player.sendMessage("You can be hurt again.");
    return;
  }
  giveEffect(player, KING_WARD, 4);
  shieldKing(player);
  try {
    player.extinguishFire();
  } catch (error) {
    // Fire goes out in the water on its own.
  }
  if (warded.has(player.id)) return;
  warded.add(player.id);
  player.sendMessage("The water shields you. Nothing can hurt you.");
}

listen(world.afterEvents.entityHurt, (event) => {
  const player = event.hurtEntity;
  try {
    if (!player?.isValid || roleOf(player) !== "King" || !touchingWater(player)) return;
  } catch (error) {
    return;
  }
  shieldKing(player, event.damage);
  try {
    player.clearVelocity();
  } catch (error) {
    // The hit is still undone even if the knockback stays.
  }
  try {
    player.extinguishFire();
  } catch (error) {
    // The health restore is the shield.
  }
});

function pullCostume(container, typeId) {
  for (let slot = 0; slot < container.size; slot++) {
    const item = container.getItem(slot);
    if (item?.typeId !== typeId) continue;
    container.setItem(slot, undefined);
    return item;
  }
  return undefined;
}

function removeCostume(container, typeId) {
  for (let slot = 0; slot < container.size; slot++) {
    if (container.getItem(slot)?.typeId === typeId) container.setItem(slot, undefined);
  }
}

function ensureWorn(equip, inventory, slot, typeId) {
  let current;
  try {
    current = equip.getEquipment(slot);
  } catch (error) {
    return;
  }
  if (current?.typeId === typeId) {
    if (inventory) removeCostume(inventory, typeId);
    return;
  }
  if (current && inventory) {
    const leftover = inventory.addItem(current);
    if (leftover) return;
  } else if (current) {
    return;
  }
  const stack = (inventory && pullCostume(inventory, typeId)) || new ItemStack(typeId, 1);
  try {
    equip.setEquipment(slot, stack);
  } catch (error) {
    // The crown or dress is not registered yet.
  }
}

function clearCostume(player) {
  const equip = player.getComponent("minecraft:equippable");
  const inventory = player.getComponent("minecraft:inventory")?.container;
  if (equip) {
    for (const [slot, typeId] of [
      [EquipmentSlot.Head, CROWN],
      [EquipmentSlot.Chest, DRESS],
    ]) {
      try {
        if (equip.getEquipment(slot)?.typeId === typeId) equip.setEquipment(slot, undefined);
      } catch (error) {
        // That slot cannot be changed right now.
      }
    }
  }
  if (!inventory) return;
  removeCostume(inventory, CROWN);
  removeCostume(inventory, DRESS);
}

function updatePrincessLook(player) {
  if (!player.isValid) return;
  if (roleOf(player) !== "Princess") {
    clearCostume(player);
    return;
  }
  const equip = player.getComponent("minecraft:equippable");
  if (!equip) return;
  const inventory = player.getComponent("minecraft:inventory")?.container;
  ensureWorn(equip, inventory, EquipmentSlot.Head, CROWN);
  ensureWorn(equip, inventory, EquipmentSlot.Chest, DRESS);
}

function sweepCostumeDrops(dimension) {
  let drops;
  try {
    drops = dimension.getEntities({ type: "minecraft:item" });
  } catch (error) {
    return;
  }
  for (const drop of drops) {
    try {
      const id = drop.getComponent("minecraft:item")?.itemStack?.typeId;
      if (id === CROWN || id === DRESS) drop.remove();
    } catch (error) {
      // That drop is already gone.
    }
  }
}

system.runInterval(() => {
  try {
    const seen = new Set();
    for (const player of world.getPlayers()) {
      if (!roleOf(player)) assignRole(player);
      giveWand(player);
      updateMermaid(player);
      updateKing(player);
      updatePrincessLook(player);
      const dimension = player.dimension;
      if (!dimension || seen.has(dimension.id)) continue;
      seen.add(dimension.id);
      sweepCostumeDrops(dimension);
    }
  } catch (error) {
    // One failed check leaves the mermaid effects already applied.
  }
}, 10);
