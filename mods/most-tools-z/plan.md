# Most Tools Z

Most Tools Z is a Minecraft Bedrock addon. It is its own behavior pack and resource pack, in `Most Tools Z Addon`. It sits beside One Block and does not change that world, its packs, or its plan. The empty `Most Tools Z` file stays empty.

Both packs target engine `1.21.100` and `@minecraft/server` `2.4.0`, the same line as One Block. Items use format `1.21.90`. Players get the gear from the Creative Equipment menu, or with `/give`. There is no crafting recipe, world, or win condition yet.

## Speedster Armour

Red and yellow lightning, in the shape and size of normal Minecraft armour. A full set is 26 armour points.

- Speedster Helmet: +4 armour
- Speedster Chestplate: +10 armour
- Speedster Leggings: +8 armour
- Speedster Boots: +4 armour

While the chestplate is worn, small lightning particles come off the chest. They are only a visual.

While the boots are worn, getting hit raises movement speed by 70 percent for 3 seconds. A second hit during those 3 seconds refreshes the timer and does not stack the bonus. This changes the movement attribute only. It does not use the Speed effect, so there is no particle and no other speed indicator.

## Lightning Sword

A deep red sword, the shape and size of a normal Minecraft sword. The swing deals 0 damage. Hitting a mob calls lightning onto that mob, and that strike deals 15 damage. The bolt is real lightning. The extra vanilla bolt damage and the burn are removed from the mob that was hit, so the hit stays at 15.

## Lifeleech Dagger

A small iron sword. It deals 5 damage. Hitting a mob heals the player by one heart. At full health the heal does nothing. On every hit, a heart leaves the mob and flies to the player. The dagger uses a short thrust for its swing, smaller than a normal sword swing.

## Still open

- How a player gets the gear in Survival.
- How the world starts.
- The win condition.
- Whether progress is shared by the world or kept per player.
