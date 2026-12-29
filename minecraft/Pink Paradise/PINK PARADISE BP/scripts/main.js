import { world, system, BlockPermutation } from "@minecraft/server";

const COLORS = ["white", "pink", "red", "orange", "yellow", "green", "blue", "purple", "brown", "black"];
const CHERRY = "minecraft:cherry_grove";
const moving = new Set();

function currentColor(player) {
  const value = player.getDynamicProperty("pink_paradise:paint");
  return typeof value === "number" ? value : 1;
}

function isOverworld(dimension) {
  return dimension.id === "minecraft:overworld" || dimension.id === "overworld";
}

function biomeId(dimension, location) {
  try {
    if (!dimension.isChunkLoaded(location)) return "";
    return dimension.getBiome(location).id;
  } catch (e) {
    return "";
  }
}

function areaId(player) {
  return "pp_" + String(player.id).replace(/[^a-zA-Z0-9]/g, "").slice(-16);
}

async function sendToCherryGrove(player) {
  if (!player || !player.isValid || !isOverworld(player.dimension)) return;
  if (moving.has(player.id)) return;
  const here = {
    x: Math.floor(player.location.x),
    y: Math.floor(player.location.y),
    z: Math.floor(player.location.z),
  };
  if (biomeId(player.dimension, here) === CHERRY) return;

  moving.add(player.id);
  const ticket = areaId(player);
  try {
    let found;
    try {
      found = player.dimension.calculateClosestBiomeFromSeed(player.location, CHERRY);
    } catch (e) {
      found = undefined;
    }
    if (!found) {
      player.sendMessage("No cherry grove was found in this world, so spawn stayed where it was.");
      return;
    }
    const originX = Math.floor(found.x);
    const originZ = Math.floor(found.z);
    if (world.tickingAreaManager.hasTickingArea(ticket)) {
      world.tickingAreaManager.removeTickingArea(ticket);
    }
    await world.tickingAreaManager.createTickingArea(ticket, {
      dimension: player.dimension,
      from: { x: originX - 16, y: -64, z: originZ - 16 },
      to: { x: originX + 16, y: 319, z: originZ + 16 },
    });
    if (!player.isValid) return;
    let landing;
    for (let radius = 0; radius <= 16 && !landing; radius += 4) {
      for (let dx = -radius; dx <= radius && !landing; dx += 4) {
        for (let dz = -radius; dz <= radius && !landing; dz += 4) {
          if (radius > 0 && Math.abs(dx) !== radius && Math.abs(dz) !== radius) continue;
          const x = originX + dx;
          const z = originZ + dz;
          const top = player.dimension.getTopmostBlock({ x, z });
          if (!top || top.isLiquid) continue;
          const y = top.location.y + 1;
          if (biomeId(player.dimension, { x, y, z }) === CHERRY) {
            landing = { x: x + 0.5, y, z: z + 0.5 };
          }
        }
      }
    }
    if (!landing) {
      player.sendMessage("The closest cherry grove could not be confirmed after loading, so spawn stayed where it was.");
      return;
    }
    player.teleport(landing, { dimension: player.dimension });
    player.sendMessage("You arrived in a cherry grove.");
  } catch (e) {
    if (player.isValid) player.sendMessage("Cherry grove spawn could not finish, so you stayed where you were.");
  } finally {
    moving.delete(player.id);
    try {
      if (world.tickingAreaManager.hasTickingArea(ticket)) {
        world.tickingAreaManager.removeTickingArea(ticket);
      }
    } catch (e) {}
  }
}

world.afterEvents.playerSpawn.subscribe((event) => {
  const player = event.player;
  system.runTimeout(() => {
    void sendToCherryGrove(player);
  }, 20);
});

function placeCanvas(player, block) {
  const origin = block.location;
  const facing = player.getViewDirection();
  const alongX = Math.abs(facing.x) < Math.abs(facing.z);
  let placed = 0;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const x = alongX ? origin.x + col - 3 : origin.x;
      const z = alongX ? origin.z : origin.z + col - 3;
      const y = origin.y + 1 + row;
      try {
        const target = player.dimension.getBlock({ x, y, z });
        if (target && (target.isAir || target.typeId === "pink_paradise:pixel")) {
          target.setPermutation(BlockPermutation.resolve("pink_paradise:pixel", { "pink_paradise:color": 0 }));
          placed++;
        }
      } catch (e) {}
    }
  }
  if (placed === 0) {
    player.sendMessage("The canvas needs an open 8 by 8 space above that block.");
    return;
  }
  player.sendMessage("Canvas placed. Paint pixels with the brush. Sneak and use the brush on a block to change color.");
}

function cycleColor(player) {
  const next = (currentColor(player) + 1) % COLORS.length;
  player.setDynamicProperty("pink_paradise:paint", next);
  player.sendMessage("Paintbrush color: " + COLORS[next]);
}

world.afterEvents.playerInteractWithBlock.subscribe((event) => {
  const player = event.player;
  const item = event.itemStack;
  if (!player || !item || !event.isFirstEvent) return;
  if (item.typeId === "pink_paradise:canvas") {
    placeCanvas(player, event.block);
    return;
  }
  if (item.typeId !== "pink_paradise:paintbrush") return;
  if (player.isSneaking) {
    cycleColor(player);
    return;
  }
  if (event.block.typeId !== "pink_paradise:pixel") return;
  const color = currentColor(player);
  event.block.setPermutation(BlockPermutation.resolve("pink_paradise:pixel", { "pink_paradise:color": color }));
});

const DOG = "pink_paradise:flower_dog";
const DOG_HELP = "Pink Flower Dog tricks: sit, stay, stand, follow, come, jump, spin, bark, look, dance, go north, go south, go east, go west. Say anything else and it will try.";

function ownedDogs(player) {
  const dogs = [];
  for (const dimensionId of ["overworld", "nether", "the_end"]) {
    let dimension;
    try {
      dimension = world.getDimension(dimensionId);
    } catch (e) {
      continue;
    }
    for (const dog of dimension.getEntities({ type: DOG })) {
      if (!dog.isValid) continue;
      const tamed = dog.getComponent("minecraft:is_tamed");
      if (tamed && tamed.tamedToPlayerId === player.id) dogs.push(dog);
    }
  }
  return dogs;
}

function dogName(dog) {
  return dog.nameTag && dog.nameTag.length > 0 ? dog.nameTag : "Pink Flower Dog";
}

function distanceTo(dog, player) {
  const dx = dog.location.x - player.location.x;
  const dy = dog.location.y - player.location.y;
  const dz = dog.location.z - player.location.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function standDog(dog) {
  dog.triggerEvent("pink_paradise:chat_stand");
  dog.isSneaking = false;
}

function sitDog(dog) {
  dog.triggerEvent("pink_paradise:chat_sit");
  dog.isSneaking = true;
}

function comeDog(dog, player) {
  standDog(dog);
  if (dog.dimension.id !== player.dimension.id || distanceTo(dog, player) > 12) {
    dog.teleport(
      { x: player.location.x + 1, y: player.location.y, z: player.location.z },
      { dimension: player.dimension }
    );
  }
}

function stepDog(dog, dx, dz) {
  standDog(dog);
  const target = {
    x: dog.location.x + dx,
    y: dog.location.y,
    z: dog.location.z + dz,
  };
  if (!dog.tryTeleport(target)) {
    dog.applyImpulse({ x: dx * 0.2, y: 0, z: dz * 0.2 });
  }
}

function hasWord(text, words) {
  return words.some((word) => text === word || text.includes(" " + word) || text.startsWith(word + " ") || text.endsWith(" " + word) || text.includes(" " + word + " "));
}

function runDogCommand(player, dog, raw) {
  const text = raw.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  const name = dogName(dog);
  if (!text || text === "help" || text === "tricks") {
    player.sendMessage(DOG_HELP);
    return;
  }
  if (hasWord(text, ["sit", "stay", "down"])) {
    sitDog(dog);
    player.sendMessage(name + " sits and stays.");
    return;
  }
  if (hasWord(text, ["come", "here"])) {
    comeDog(dog, player);
    player.sendMessage(name + " comes to you.");
    return;
  }
  if (hasWord(text, ["follow", "heel"])) {
    standDog(dog);
    player.sendMessage(name + " follows you.");
    return;
  }
  if (hasWord(text, ["stand", "up"])) {
    standDog(dog);
    player.sendMessage(name + " stands up.");
    return;
  }
  if (hasWord(text, ["jump", "hop"])) {
    standDog(dog);
    dog.applyImpulse({ x: 0, y: 0.45, z: 0 });
    player.sendMessage(name + " jumps.");
    return;
  }
  if (hasWord(text, ["spin", "turn"])) {
    const rotation = dog.getRotation();
    dog.setRotation({ x: rotation.x, y: rotation.y + 180 });
    player.sendMessage(name + " spins.");
    return;
  }
  if (hasWord(text, ["bark", "speak", "woof"])) {
    dog.dimension.playSound("mob.wolf.bark", dog.location);
    player.sendMessage(name + " barks.");
    return;
  }
  if (hasWord(text, ["look", "watch"])) {
    dog.lookAt(player.getHeadLocation());
    player.sendMessage(name + " looks at you.");
    return;
  }
  if (hasWord(text, ["dance"])) {
    standDog(dog);
    dog.applyImpulse({ x: 0, y: 0.35, z: 0 });
    const rotation = dog.getRotation();
    dog.setRotation({ x: rotation.x, y: rotation.y + 90 });
    player.sendMessage(name + " dances.");
    return;
  }
  if (text.includes("go north") || text === "north") {
    stepDog(dog, 0, -3);
    player.sendMessage(name + " goes north.");
    return;
  }
  if (text.includes("go south") || text === "south") {
    stepDog(dog, 0, 3);
    player.sendMessage(name + " goes south.");
    return;
  }
  if (text.includes("go east") || text === "east") {
    stepDog(dog, 3, 0);
    player.sendMessage(name + " goes east.");
    return;
  }
  if (text.includes("go west") || text === "west") {
    stepDog(dog, -3, 0);
    player.sendMessage(name + " goes west.");
    return;
  }
  if (text.startsWith("say ")) {
    dog.dimension.playSound("mob.wolf.bark", dog.location);
    player.sendMessage(name + ": " + raw.trim().slice(4));
    return;
  }
  dog.lookAt(player.getHeadLocation());
  dog.applyImpulse({ x: 0, y: 0.25, z: 0 });
  player.sendMessage(name + " tries '" + raw.trim() + "', then looks back at you.");
}

function handleDogChat(player, message) {
  if (!player || !player.isValid) return;
  const dogs = ownedDogs(player);
  if (dogs.length === 0) return;
  for (const dog of dogs) {
    try {
      runDogCommand(player, dog, message);
    } catch (e) {
      player.sendMessage(dogName(dog) + " could not do that.");
    }
  }
}

if (world.afterEvents.chatSend) {
  world.afterEvents.chatSend.subscribe((event) => {
    handleDogChat(event.sender, event.message);
  });
} else if (world.beforeEvents.chatSend) {
  world.beforeEvents.chatSend.subscribe((event) => {
    const player = event.sender;
    const message = event.message;
    system.run(() => handleDogChat(player, message));
  });
}
