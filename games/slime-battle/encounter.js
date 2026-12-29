(() => {
  const ui = document.getElementById("battle");
  const hp = document.getElementById("enemy-hp");
  const hpFill = document.getElementById("enemy-hp-fill");
  const hpName = document.getElementById("enemy-hp-name");
  const allyHp = document.getElementById("ally-hp");
  const allyFill = document.getElementById("ally-hp-fill");
  const note = document.getElementById("battle-note");
  const pack = document.getElementById("backpack-panel");
  const packText = document.getElementById("backpack-text");
  const berryBtn = document.getElementById("btn-berry");
  const choice = document.getElementById("attack-choice");
  const actions = document.getElementById("battle-actions");
  const befriendBtn = document.getElementById("btn-befriend");
  const dialogue = document.getElementById("dialogue");
  const dialogueText = document.getElementById("dialogue-text");

  const LINES = [
    "He, someone has defeated my slime,",
    "worthy, i see...",
    "Come at me and you wont be so lucky anymore."
  ];

  const HOME = {
    player: { x: 0.95, y: 0, z: -6.15 },
    blue: { x: -1.05, y: 0.55, z: -6.05 },
    enemy: { x: -0.05, y: 0.58, z: -8.05 }
  };

  const ARCHER_HOME = {
    player: { x: 0.9, y: 0, z: -11.15 },
    blue: { x: -0.95, y: 0.55, z: -11.05 },
    enemy: { x: 0.05, y: 0, z: -12.55 }
  };

  const ORB_HOME = {
    player: { x: 0.9, y: 0, z: -25.15 },
    blue: { x: -0.95, y: 0.55, z: -25.05 },
    enemy: { x: 0.0, y: 0.58, z: -27.05 }
  };

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function homes(state) {
    if (state.foe === "archer") return ARCHER_HOME;
    if (state.foe === "orb") return ORB_HOME;
    return HOME;
  }

  function foeBody(state) {
    return state.foe === "orb" ? state.orbFoe : state.enemy;
  }

  function makeBerries() {
    const group = new THREE.Group();
    const colors = [0xc43b4a, 0xd4547a, 0xa82838, 0xe07060];
    colors.forEach((color, i) => {
      const berry = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 10, 8),
        new THREE.MeshStandardMaterial({ color, roughness: 0.45 })
      );
      berry.position.set(-0.16 + (i % 2) * 0.16, 0.08, -0.08 + Math.floor(i / 2) * 0.14);
      berry.castShadow = true;
      group.add(berry);
    });
    group.visible = false;
    return group;
  }

  function makeArrow() {
    const arrow = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.52, 8),
      new THREE.MeshStandardMaterial({ color: 0xc8a46a, roughness: 0.45 })
    );
    shaft.rotation.x = Math.PI / 2;
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.028, 0.08, 8),
      new THREE.MeshStandardMaterial({ color: 0xc5c0b6, roughness: 0.35, metalness: 0.25 })
    );
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.3;
    const fletch = new THREE.Mesh(
      new THREE.ConeGeometry(0.035, 0.08, 6),
      new THREE.MeshStandardMaterial({ color: 0x8a3030, roughness: 0.55 })
    );
    fletch.rotation.x = -Math.PI / 2;
    fletch.position.z = -0.26;
    arrow.add(shaft, tip, fletch);
    arrow.visible = false;
    return arrow;
  }

  function makeFeedBerry() {
    const berry = new THREE.Group();
    const fruit = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0xff5d7a, roughness: 0.22, emissive: 0xff3366, emissiveIntensity: 0.95 })
    );
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0x3f8f3a, roughness: 0.5 })
    );
    leaf.scale.set(1.45, 0.38, 0.85);
    leaf.position.set(0.05, 0.08, 0);
    berry.add(fruit, leaf);
    berry.visible = false;
    return berry;
  }

  function makeBoostGlow() {
    const glow = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.045, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xff8fb0, transparent: true, opacity: 0.95 })
    );
    ring.rotation.x = Math.PI / 2;
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.03, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.9 })
    );
    ring2.rotation.x = Math.PI / 2;
    glow.add(ring, ring2);
    for (let i = 0; i < 10; i += 1) {
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 6),
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd0dc : 0xfff1a8 })
      );
      spark.userData.ang = (i / 10) * Math.PI * 2;
      spark.userData.lift = 0.12 + (i % 3) * 0.08;
      glow.add(spark);
    }
    glow.visible = false;
    return glow;
  }

  function shadowDisc(radius, opacity) {
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 20),
      new THREE.MeshBasicMaterial({ color: 0x0a1008, transparent: true, opacity })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.04;
    mesh.visible = false;
    return mesh;
  }

  function create(scene) {
    const enemy = SlimeBattleSlime.createSlime({ color: 0xc46bff, deep: 0x6a2ea8 });
    enemy.visible = false;
    enemy.position.set(0.05, 0.56, -8.4);
    scene.add(enemy);

    const orbFoe = SlimeBattleSlime.createSlime({ color: 0x3a8cff, deep: 0x1a3f9a });
    orbFoe.visible = false;
    const orbCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 16, 12),
      new THREE.MeshStandardMaterial({
        color: 0x9ef0ff,
        emissive: 0x66ddff,
        emissiveIntensity: 1.4,
        roughness: 0.2,
        transparent: true,
        opacity: 0.9
      })
    );
    orbCore.position.y = 0.05;
    orbFoe.add(orbCore);
    scene.add(orbFoe);

    const dropOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 18, 14),
      new THREE.MeshStandardMaterial({
        color: 0xb8f6ff,
        emissive: 0x66ddff,
        emissiveIntensity: 1.6,
        roughness: 0.18,
        transparent: true,
        opacity: 0.92
      })
    );
    dropOrb.visible = false;
    scene.add(dropOrb);

    const enemyShadow = shadowDisc(0.5, 0.36);
    const blueShadow = shadowDisc(0.48, 0.34);
    scene.add(enemyShadow, blueShadow);

    const berries = makeBerries();
    scene.add(berries);
    const archer = SlimeBattleArcher.createArcher();
    archer.position.set(0.1, 0, -12.6);
    archer.rotation.y = 0.2;
    scene.add(archer);
    const arrow = makeArrow();
    scene.add(arrow);
    const feedBerry = makeFeedBerry();
    scene.add(feedBerry);
    const boostGlow = makeBoostGlow();
    scene.add(boostGlow);

    const state = {
      phase: "run",
      turn: "idle",
      foe: "slime",
      started: 0,
      turnAt: 0,
      enemy,
      orbFoe,
      dropOrb,
      enemyShadow,
      blueShadow,
      berries,
      archer,
      arrow,
      feedBerry,
      boostGlow,
      hp: 1,
      allyHp: 1,
      allyMaxHp: 1,
      berryCount: 0,
      boostStacks: 0,
      slimeDamageBonus: 0,
      hasBow: false,
      bowShots: 0,
      dialogueIndex: 0,
      busy: false,
      heard: {}
    };
    bindButtons(state);
    return state;
  }

  function hear(state, key, play) {
    if (state.heard[key] || !SlimeBattleSound.running()) return;
    state.heard[key] = true;
    play();
  }

  function bindButtons(state) {
    document.getElementById("btn-attack").onclick = () => {
      SlimeBattleSound.playClick();
      openChoice(state);
    };
    befriendBtn.onclick = () => {
      SlimeBattleSound.playClick();
      act(state, "befriend");
    };
    document.getElementById("btn-backpack").onclick = () => {
      SlimeBattleSound.playClick();
      act(state, "backpack");
    };
    document.getElementById("btn-sword").onclick = () => {
      SlimeBattleSound.playClick();
      beginTurn(state, "sword");
    };
    document.getElementById("btn-slime").onclick = () => {
      SlimeBattleSound.playClick();
      beginTurn(state, "bite");
    };
    berryBtn.onclick = () => {
      SlimeBattleSound.playClick();
      beginTurn(state, "berry");
    };
    dialogue.onclick = () => advanceDialogue(state);
  }

  function refreshPack(state) {
    if (state.berryCount > 0) {
      packText.textContent = "Berries x" + state.berryCount + ". Each berry gives the blue slime a 20% damage boost.";
    } else {
      packText.textContent = "A wooden sword is already in your hand. The rest of the pack is empty.";
    }
    const canUse = state.phase === "battle" && state.foe === "archer" && state.turn === "idle" && !state.busy && state.berryCount > 0;
    berryBtn.hidden = !canUse;
    berryBtn.textContent = "Use berry (" + state.berryCount + ")";
  }

  function openChoice(state) {
    if (state.phase !== "battle" || state.busy || state.turn !== "idle") return;
    pack.hidden = true;
    choice.hidden = false;
    note.textContent = state.hasBow ? "Bow or slime?" : "Sword or slime?";
  }

  function beginTurn(state, kind) {
    if (state.phase !== "battle" || state.busy || state.turn !== "idle") return;
    if (kind === "berry" && (state.foe !== "archer" || state.berryCount <= 0)) return;
    if (kind === "sword" && state.hasBow && state.bowShots <= 0) {
      note.textContent = "No bow shots left this battle.";
      return;
    }
    choice.hidden = true;
    pack.hidden = true;
    state.busy = true;
    state.turn = kind;
    state.turnAt = 0;
    if (kind === "sword" && state.hasBow) {
      state.bowShots -= 1;
      state.turn = "bow";
      note.textContent = "You draw the bow. Shots left: " + state.bowShots + ".";
      SlimeBattleSound.playBow();
      return;
    }
    if (kind === "sword") {
      note.textContent = "You swing the wooden sword.";
      SlimeBattleSound.playSwing();
    } else if (kind === "bite") {
      note.textContent = "Blue slime rushes in.";
      SlimeBattleSound.playRush();
    } else {
      note.textContent = "You feed the blue slime a berry.";
      SlimeBattleSound.playRush();
    }
  }

  function act(state, kind) {
    if (state.phase !== "battle" || state.busy || state.turn !== "idle") return;
    choice.hidden = true;
    pack.hidden = kind !== "backpack" ? true : !pack.hidden;
    if (kind === "backpack") {
      refreshPack(state);
      note.textContent = pack.hidden ? "" : "Backpack";
      return;
    }
    if (state.foe === "archer") return;
    state.busy = true;
    state.turn = "befriend";
    state.turnAt = 0;
    SlimeBattleSound.playWave();
    note.textContent = "You offer a friendly wave.";
  }

  function showBattle(state) {
    state.phase = "battle";
    state.turn = "idle";
    state.busy = false;
    ui.hidden = false;
    actions.hidden = false;
    hp.hidden = false;
    allyHp.hidden = false;
    hp.dataset.done = "0";
    allyHp.dataset.done = "0";
    hpFill.style.transform = "scaleX(1)";
    allyFill.style.transform = "scaleX(1)";
    state.allyHp = state.allyMaxHp;
    hpName.textContent = state.foe === "archer" ? "Archer" : state.foe === "orb" ? "Orb Slime" : "Wild Slime";
    befriendBtn.hidden = state.foe === "archer" || state.foe === "orb";
    document.getElementById("btn-sword").textContent = state.hasBow ? "Bow" : "Sword";
    state.bowShots = state.hasBow ? 2 : 0;
    state.feedBerry.visible = false;
    state.boostGlow.visible = false;
    note.textContent = state.foe === "archer"
      ? "The archer draws his bow."
      : state.foe === "orb"
        ? "A slime with a glowing orb blocks the path."
        : "A wild slime blocks the path.";
    SlimeBattleSound.playBattle();
    SlimeBattleSound.startBossMusic(state.foe);
    if (state.foe === "archer") SlimeBattleSound.playBow();
    refreshPack(state);
  }

  function placeBar(bar, target, camera, lift) {
    const point = target.position.clone();
    point.y += lift;
    point.project(camera);
    const x = (point.x * 0.5 + 0.5) * innerWidth;
    const y = (-point.y * 0.5 + 0.5) * innerHeight;
    bar.style.transform = `translate(-50%, -100%) translate(${x}px, ${y}px)`;
    bar.hidden = point.z > 1 || bar.dataset.done === "1";
  }

  function setFill(fill, value) {
    fill.style.transform = `scaleX(${Math.max(0, value)})`;
  }

  function biteDamage(state) {
    return 0.25 * (1 + 0.2 * state.boostStacks) * (1 + state.slimeDamageBonus);
  }

  function bowDamage() {
    return 0.4;
  }

  function setAllyFill(state) {
    setFill(allyFill, state.allyHp / state.allyMaxHp);
  }

  function startEnemyTurn(state, time) {
    state.turn = "enemy";
    state.turnAt = time;
    if (state.foe === "archer") {
      note.textContent = "The archer lets an arrow fly.";
      SlimeBattleSound.playBow();
    } else {
      note.textContent = state.foe === "orb" ? "The orb slime attacks." : "The wild slime attacks.";
      SlimeBattleSound.playRush();
    }
  }

  function finishTurn(state, time) {
    if (state.allyHp <= 0) {
      state.phase = "lose";
      state.turn = "lose";
      state.turnAt = time;
      state.boostStacks = 0;
      actions.hidden = true;
      choice.hidden = true;
      pack.hidden = true;
      note.textContent = "The battle is lost. Blue slime fainted.";
      SlimeBattleSound.stopBossMusic();
      SlimeBattleSound.playLose();
      return;
    }
    if (state.hp <= 0) {
      state.boostStacks = 0;
      actions.hidden = true;
      choice.hidden = true;
      pack.hidden = true;
      SlimeBattleSound.stopBossMusic();
      if (state.foe === "archer") {
        state.phase = "archerWin";
        state.turn = "archerWin";
        state.turnAt = time;
        note.textContent = "The archer yields.";
        SlimeBattleSound.playKo();
        SlimeBattleSound.playWin();
        return;
      }
      if (state.foe === "orb") {
        state.phase = "orbLoot";
        state.turn = "orbLoot";
        state.turnAt = time;
        note.textContent = "The orb slime is knocked out.";
        SlimeBattleSound.playKo();
        SlimeBattleSound.playWin();
        return;
      }
      state.phase = "win";
      state.turn = "ko";
      state.turnAt = time;
      note.textContent = "The wild slime is knocked out.";
      SlimeBattleSound.playKo();
      return;
    }
    state.turn = "idle";
    state.busy = false;
    note.textContent = state.foe === "archer"
      ? "The archer draws his bow."
      : state.foe === "orb"
        ? "A slime with a glowing orb blocks the path."
        : "A wild slime blocks the path.";
    refreshPack(state);
  }

  function showDialogue(state) {
    state.phase = "dialogue";
    state.dialogueIndex = 0;
    dialogue.hidden = false;
    document.getElementById("dialogue-speaker").textContent = "Archer";
    dialogueText.textContent = LINES[0];
    ui.hidden = true;
    SlimeBattleSound.playTalk();
  }

  function advanceDialogue(state) {
    if (state.phase !== "dialogue") return;
    state.dialogueIndex += 1;
    if (state.dialogueIndex >= LINES.length) {
      dialogue.hidden = true;
      state.foe = "archer";
      state.hp = 1;
      state.allyHp = 1;
      state.boostStacks = 0;
      showBattle(state);
      return;
    }
    dialogueText.textContent = LINES[state.dialogueIndex];
    SlimeBattleSound.playTalk();
  }

  function updateRun(state, actors, time) {
    const { player, camera, blue } = actors;
    const hop = Math.abs(Math.sin(time * 5.2));
    const enemy = state.enemy;
    const u = Math.min(1, (time - state.started) / 3.4);
    const eased = u * u * (3 - 2 * u);
    player.position.set(0.28, (Math.sin(time * 11) * 0.5 + 0.5) * 0.05, 1.15 + (-6.5 - 1.15) * eased);
    player.rotation.y = Math.PI;
    player.rotation.x = 0;
    SlimeBattlePlayer.posePlayer(player, "run", time);
    SlimeBattleSound.playStep();
    if (hop > 0.92) SlimeBattleSound.playHop();
    blue.position.set(-0.45, 0.55 + hop * 0.16, player.position.z - 0.15);
    blue.rotation.y = Math.PI;
    SlimeBattleSlime.setMood(blue, "happy");
    SlimeBattleSlime.updateSlime(blue, time, hop);
    enemy.position.set(0.05, 0.56 + Math.abs(Math.sin(time * 2.4)) * 0.08, -8.4);
    enemy.rotation.y = 0;
    SlimeBattleSlime.setMood(enemy, "curious");
    SlimeBattleSlime.updateSlime(enemy, time, Math.abs(Math.sin(time * 2.4)));
    camera.position.set(1.2, 3.4, player.position.z + 4.6);
    camera.lookAt(0.05, 0.6, player.position.z - 1.4);
    if (u >= 1) showBattle(state);
  }

  function foeTarget(state) {
    if (state.foe === "archer") return state.archer;
    return foeBody(state);
  }

  function holdBattlePose(player, blue, state, time) {
    const spot = homes(state);
    player.position.set(spot.player.x, 0, spot.player.z);
    player.rotation.y = Math.PI - 0.45;
    player.rotation.x = 0;
    blue.position.set(spot.blue.x, spot.blue.y + Math.sin(time * 3) * 0.03, spot.blue.z);
    blue.rotation.y = Math.PI - 0.55;
    blue.rotation.z = 0;
    if (state.foe === "archer") {
      state.archer.position.set(spot.enemy.x, 0, spot.enemy.z);
      state.archer.rotation.y = 0.15;
      state.archer.rotation.z = 0;
      SlimeBattleArcher.poseArcher(state.archer, "ready", time);
      state.enemy.visible = true;
      state.enemy.position.set(HOME.enemy.x, 0.32, HOME.enemy.z);
      state.enemy.rotation.z = 1.35;
    } else {
      const foe = foeBody(state);
      foe.position.set(spot.enemy.x, spot.enemy.y + Math.abs(Math.sin(time * 2.6)) * 0.1, spot.enemy.z);
      foe.rotation.y = 0.08;
      foe.rotation.z = 0;
      SlimeBattleSlime.setMood(foe, state.hp <= 0 ? "hurt" : "angry");
    }
    SlimeBattlePlayer.posePlayer(player, "draw", time);
    SlimeBattlePlayer.setExpression(player, "determined");
    SlimeBattleSlime.setMood(blue, state.allyHp <= 0 ? "hurt" : "determined");
  }

  function updateSword(state, actors, time) {
    const { player, blue } = actors;
    const spot = homes(state);
    if (!state.turnAt) state.turnAt = time;
    const t = time - state.turnAt;
    holdBattlePose(player, blue, state, time);
    const hitZ = spot.enemy.z + 0.7;
    if (t < 0.4) {
      const u = t / 0.4;
      player.position.z = lerp(spot.player.z, hitZ, u);
      player.position.x = lerp(spot.player.x, 0.35, u);
      SlimeBattlePlayer.posePlayer(player, "swing", time);
    } else if (t < 0.7) {
      player.position.set(0.35, 0, hitZ);
      SlimeBattlePlayer.posePlayer(player, "swing", time);
      if (!state.bounced) {
        state.bounced = true;
        SlimeBattleSound.playBounce();
        note.textContent = "Your weapon is too blunt.";
      }
    } else if (t < 1.25) {
      const u = (t - 0.7) / 0.55;
      player.position.x = lerp(0.35, spot.player.x, u);
      player.position.z = lerp(hitZ, spot.player.z, u);
      player.position.y = Math.sin(u * Math.PI) * 0.35;
      SlimeBattlePlayer.posePlayer(player, "swing", time);
      SlimeBattlePlayer.setExpression(player, "shock");
    } else {
      state.bounced = false;
      player.position.y = 0;
      startEnemyTurn(state, time);
    }
  }

  function updateBow(state, actors, time) {
    const { player, blue } = actors;
    const spot = homes(state);
    if (!state.turnAt) state.turnAt = time;
    const t = time - state.turnAt;
    holdBattlePose(player, blue, state, time);
    const arrow = state.arrow;
    if (t < 0.35) {
      SlimeBattlePlayer.posePlayer(player, "draw", time);
    } else if (t < 0.8) {
      const u = (t - 0.35) / 0.45;
      arrow.visible = true;
      arrow.position.set(
        lerp(spot.player.x, spot.enemy.x, u),
        lerp(1.05, 0.7, u),
        lerp(spot.player.z, spot.enemy.z, u)
      );
    } else if (t < 1.15) {
      arrow.visible = false;
      if (!state.shot) {
        state.shot = true;
        state.hp = Math.max(0, state.hp - bowDamage());
        setFill(hpFill, state.hp);
        SlimeBattleSound.playHit();
        SlimeBattleSlime.setMood(foeBody(state), "hurt");
        note.textContent = "The arrow hits hard.";
      }
    } else {
      state.shot = false;
      arrow.visible = false;
      if (state.hp <= 0) finishTurn(state, time);
      else startEnemyTurn(state, time);
    }
  }

  function updateBite(state, actors, time) {
    const { player, blue } = actors;
    const spot = homes(state);
    if (!state.turnAt) state.turnAt = time;
    const t = time - state.turnAt;
    holdBattlePose(player, blue, state, time);
    SlimeBattleSlime.setMood(blue, "determined");
    const biteZ = spot.enemy.z + 0.6;
    if (t < 0.45) {
      const u = t / 0.45;
      blue.position.x = lerp(spot.blue.x, -0.15, u);
      blue.position.z = lerp(spot.blue.z, biteZ, u);
      blue.position.y = 0.55 + Math.sin(u * Math.PI) * 0.35;
    } else if (t < 0.9) {
      blue.position.set(-0.15, 0.55, biteZ);
      SlimeBattleSlime.setMood(blue, "eat");
      if (state.foe === "slime" || state.foe === "orb") SlimeBattleSlime.setMood(foeBody(state), "hurt");
      if (!state.bit) {
        state.bit = true;
        state.hp = Math.max(0, state.hp - biteDamage(state));
        setFill(hpFill, state.hp);
        SlimeBattleSound.playChomp();
        note.textContent = state.boostStacks ? "Blue slime bites harder." : "Blue slime bites.";
      }
    } else if (t < 1.4) {
      const u = (t - 0.9) / 0.5;
      blue.position.x = lerp(-0.15, spot.blue.x, u);
      blue.position.z = lerp(biteZ, spot.blue.z, u);
      blue.position.y = 0.55 + Math.sin(u * Math.PI) * 0.28;
      SlimeBattleSlime.setMood(blue, "happy");
    } else {
      state.bit = false;
      if (state.hp <= 0) finishTurn(state, time);
      else startEnemyTurn(state, time);
    }
  }

  function updateBerry(state, actors, time) {
    const { player, blue } = actors;
    const spot = homes(state);
    if (!state.turnAt) state.turnAt = time;
    const t = time - state.turnAt;
    holdBattlePose(player, blue, state, time);
    SlimeBattlePlayer.posePlayer(player, "feed", time);
    const berry = state.feedBerry;
    const glow = state.boostGlow;
    if (t < 0.4) {
      berry.visible = true;
      glow.visible = false;
      berry.position.set(spot.player.x - 0.18, 1.18, spot.player.z - 0.12);
      berry.rotation.y = time * 3;
      berry.scale.setScalar(1);
    } else if (t < 1.15) {
      const u = (t - 0.4) / 0.75;
      berry.visible = true;
      glow.visible = false;
      berry.position.set(
        lerp(spot.player.x - 0.18, spot.blue.x, u),
        lerp(1.18, 0.92, u) + Math.sin(u * Math.PI) * 0.55,
        lerp(spot.player.z - 0.12, spot.blue.z, u)
      );
      berry.rotation.y = time * 10;
      berry.rotation.z = time * 6;
      berry.scale.setScalar(1 + Math.sin(u * Math.PI) * 0.2);
      SlimeBattleSlime.setMood(blue, u > 0.55 ? "eat" : "curious");
    } else if (t < 2.45) {
      const burst = (t - 1.15) / 1.3;
      berry.visible = false;
      glow.visible = true;
      glow.position.set(blue.position.x, 0.18, blue.position.z);
      glow.rotation.y = time * 5;
      glow.scale.setScalar(0.7 + burst * 0.7 + Math.sin(time * 16) * 0.08);
      glow.children.forEach((child, i) => {
        if (!child.userData.ang && child.userData.ang !== 0) return;
        const rise = burst * 0.85;
        child.position.set(
          Math.cos(child.userData.ang + time * 3) * (0.38 + burst * 0.28),
          child.userData.lift + rise,
          Math.sin(child.userData.ang + time * 3) * (0.38 + burst * 0.28)
        );
        child.scale.setScalar(1.15 - burst * 0.45);
      });
      SlimeBattleSlime.setMood(blue, "happy");
      blue.position.y = spot.blue.y + Math.sin(burst * Math.PI) * 0.28;
      blue.userData.body.material.emissive = new THREE.Color(0xff6688);
      blue.userData.body.material.emissiveIntensity = 0.85 * (1 - burst * 0.35);
      if (!state.fed) {
        state.fed = true;
        state.berryCount -= 1;
        state.boostStacks += 1;
        SlimeBattleSound.playBerry();
        note.textContent = "Berry boost! Damage up " + (state.boostStacks * 20) + "%.";
        refreshPack(state);
      }
    } else {
      state.fed = false;
      berry.visible = false;
      glow.visible = false;
      blue.userData.body.material.emissiveIntensity = 0;
      startEnemyTurn(state, time);
    }
  }

  function updateEnemy(state, actors, time) {
    const { player, blue } = actors;
    const spot = homes(state);
    const t = time - state.turnAt;
    holdBattlePose(player, blue, state, time);
    if (state.foe === "archer") {
      updateArcherShot(state, blue, spot, time, t);
      return;
    }
    if (t < 0.4) {
      const u = t / 0.4;
      const foe = foeBody(state);
      foe.position.x = lerp(spot.enemy.x, spot.blue.x + 0.35, u);
      foe.position.z = lerp(spot.enemy.z, spot.blue.z - 0.45, u);
      SlimeBattleSlime.setMood(foe, "angry");
    } else if (t < 0.75) {
      foeBody(state).position.set(spot.blue.x + 0.35, 0.58, spot.blue.z - 0.45);
      hurtAlly(state, blue, time);
    } else if (t < 1.15) {
      const u = (t - 0.75) / 0.4;
      const foe = foeBody(state);
      foe.position.x = lerp(spot.blue.x + 0.35, spot.enemy.x, u);
      foe.position.z = lerp(spot.blue.z - 0.45, spot.enemy.z, u);
    } else {
      state.hitAlly = false;
      finishTurn(state, time);
    }
  }

  function updateArcherShot(state, blue, spot, time, t) {
    const arrow = state.arrow;
    if (t < 0.35) {
      arrow.visible = false;
      state.archer.rotation.y = 0.15;
      SlimeBattleArcher.poseArcher(state.archer, "draw", time);
    } else if (t < 0.8) {
      SlimeBattleArcher.poseArcher(state.archer, "draw", time);
      const u = (t - 0.35) / 0.45;
      arrow.visible = true;
      hear(state, "arrow" + state.turnAt, () => SlimeBattleSound.playArrow());
      arrow.position.set(
        lerp(spot.enemy.x, spot.blue.x, u),
        lerp(1.05, 0.7, u),
        lerp(spot.enemy.z + 0.3, spot.blue.z, u)
      );
    } else if (t < 1.15) {
      arrow.visible = false;
      hurtAlly(state, blue, time);
    } else {
      state.hitAlly = false;
      arrow.visible = false;
      finishTurn(state, time);
    }
  }

  function hurtAlly(state, blue, time) {
    blue.position.x = homes(state).blue.x + Math.sin(time * 24) * 0.05;
    SlimeBattleSlime.setMood(blue, "hurt");
    if (!state.hitAlly) {
      state.hitAlly = true;
      const hit = state.foe === "archer" ? 0.18 : 0.12;
      state.allyHp = Math.max(0, state.allyHp - hit);
      setAllyFill(state);
      SlimeBattleSound.playHit();
      SlimeBattleSound.playSad();
      note.textContent = "Blue slime is hurt.";
    }
  }

  function updateLose(state, actors, time) {
    const { player, blue, camera } = actors;
    holdBattlePose(player, blue, state, time);
    const u = clamp01((time - state.turnAt) / 0.6);
    blue.rotation.z = u * 1.2;
    blue.position.y = 0.28;
    SlimeBattleSlime.setMood(blue, "hurt");
    SlimeBattlePlayer.posePlayer(player, "look", time);
    SlimeBattlePlayer.setExpression(player, "shock");
    placeBattleCamera(state, camera);
  }

  function placeBattleCamera(state, camera) {
    if (state.foe === "archer") {
      camera.position.set(1.7, 3.15, -8.2);
      camera.lookAt(-0.05, 0.7, -12.1);
    } else if (state.foe === "orb") {
      camera.position.set(1.7, 3.15, -22.15);
      camera.lookAt(-0.05, 0.62, -26.35);
    } else {
      camera.position.set(1.7, 3.15, -3.15);
      camera.lookAt(-0.05, 0.62, -7.35);
    }
  }

  function startOrbBattle(state) {
    state.foe = "orb";
    state.hp = 1;
    state.allyHp = state.allyMaxHp;
    state.hasBow = true;
    state.boostStacks = 0;
    state.enemy.visible = false;
    state.orbFoe.visible = true;
    state.dropOrb.visible = false;
    showBattle(state);
  }

  function updateWin(state, actors, time) {
    const { player, blue, camera } = actors;
    const enemy = state.enemy;
    const t = time - state.turnAt;
    player.rotation.x = 0;
    blue.rotation.z = 0;

    if (state.turn === "ko") {
      holdBattlePose(player, blue, state, time);
      const u = clamp01(t / 0.55);
      enemy.rotation.z = u * 1.35;
      enemy.position.y = 0.32;
      SlimeBattleSlime.setMood(enemy, "hurt");
      if (t > 0.7) {
        state.turn = "berries";
        state.turnAt = time;
        state.berries.visible = true;
        state.berries.position.set(0.35, 0, -7.7);
        note.textContent = "The wild slime drops berries.";
        SlimeBattleSound.playDrop();
      }
    } else if (state.turn === "berries") {
      const u = clamp01(t / 1.3);
      player.position.set(lerp(HOME.player.x, 0.4, u), 0, lerp(HOME.player.z, -7.45, u));
      player.rotation.y = Math.PI;
      blue.position.set(lerp(HOME.blue.x, -0.35, u), 0.55, lerp(HOME.blue.z, -7.35, u));
      blue.rotation.y = Math.PI;
      enemy.position.set(HOME.enemy.x, 0.32, HOME.enemy.z);
      enemy.rotation.z = 1.35;
      SlimeBattlePlayer.posePlayer(player, "run", time);
      SlimeBattleSound.playStep();
      SlimeBattleSlime.setMood(blue, "happy");
      if (u >= 1) {
        state.turn = "pickup";
        state.turnAt = time;
      }
    } else if (state.turn === "pickup") {
      player.position.set(0.4, 0, -7.45);
      blue.position.set(-0.35, 0.55, -7.35);
      enemy.position.set(HOME.enemy.x, 0.32, HOME.enemy.z);
      enemy.rotation.z = 1.35;
      SlimeBattlePlayer.posePlayer(player, "feed", time);
      if (t > 0.2 && state.berries.visible) {
        const u = clamp01((t - 0.2) / 0.55);
        state.berries.position.y = u * 0.8;
        state.berries.scale.setScalar(1 - u * 0.7);
      }
      if (t > 0.8 && state.berries.visible) {
        state.berries.visible = false;
        state.berries.scale.setScalar(1);
        state.berryCount = 4;
        refreshPack(state);
        note.textContent = "4 berries went into the backpack.";
        SlimeBattleSound.playPickup();
      }
      if (t > 1.4) {
        state.turn = "walk";
        state.turnAt = time;
        state.archer.visible = true;
        SlimeBattleArcher.poseArcher(state.archer, "ready", time);
        hp.dataset.done = "1";
        allyHp.dataset.done = "1";
        hp.hidden = true;
        allyHp.hidden = true;
        ui.hidden = true;
        note.textContent = "You keep going down the path.";
      }
    } else if (state.turn === "walk") {
      const u = clamp01(t / 2.6);
      const z = lerp(-7.45, -11.3, u);
      player.position.set(0.28, (Math.sin(time * 11) * 0.5 + 0.5) * 0.05, z);
      player.rotation.y = Math.PI;
      blue.position.set(-0.4, 0.55 + Math.abs(Math.sin(time * 5)) * 0.12, z - 0.1);
      blue.rotation.y = Math.PI;
      enemy.position.set(HOME.enemy.x, 0.32, HOME.enemy.z);
      enemy.rotation.z = 1.35;
      SlimeBattlePlayer.posePlayer(player, "run", time);
      SlimeBattleSound.playStep();
      if (Math.abs(Math.sin(time * 5)) > 0.92) SlimeBattleSound.playHop();
      SlimeBattleSlime.setMood(blue, "happy");
      camera.position.set(1.3, 3.3, z + 4.4);
      camera.lookAt(0.05, 0.65, z - 1.6);
      if (u >= 1) showDialogue(state);
    }

    if (state.turn !== "walk") {
      camera.position.set(1.7, 3.15, -3.15);
      camera.lookAt(-0.05, 0.62, -7.35);
    }
  }

  function updateDialogueScene(state, actors) {
    const { player, blue, camera } = actors;
    player.position.set(0.45, 0, -11.3);
    player.rotation.y = Math.PI - 0.2;
    blue.position.set(-0.55, 0.55, -11.15);
    blue.rotation.y = Math.PI - 0.3;
    state.archer.visible = true;
    state.archer.rotation.y = 0.05;
    SlimeBattleArcher.poseArcher(state.archer, "ready", 0);
    SlimeBattlePlayer.posePlayer(player, "idle", 0);
    SlimeBattlePlayer.setExpression(player, "shock");
    SlimeBattleSlime.setMood(blue, "curious");
    camera.position.set(1.6, 3.1, -8.3);
    camera.lookAt(0.05, 0.7, -12.2);
  }

  function updateArcherWin(state, actors, time) {
    const { player, blue, camera } = actors;
    const u = clamp01((time - state.turnAt) / 0.6);
    player.position.set(ARCHER_HOME.player.x, 0, ARCHER_HOME.player.z);
    blue.position.set(ARCHER_HOME.blue.x, 0.55, ARCHER_HOME.blue.z);
    state.archer.position.set(ARCHER_HOME.enemy.x, 0, ARCHER_HOME.enemy.z);
    state.archer.rotation.z = u * 1.1;
    SlimeBattleArcher.poseArcher(state.archer, "down", time);
    SlimeBattlePlayer.posePlayer(player, "idle", time);
    SlimeBattleSlime.setMood(blue, "happy");
    placeBattleCamera(state, camera);
    if (time - state.turnAt > 0.9) state.phase = "story";
  }

  function update(state, actors, time) {
    if (!state.started) state.started = time;
    const { player, camera, blue } = actors;
    const enemy = state.enemy;

    blue.visible = true;
    enemy.visible = state.foe === "slime";
    state.orbFoe.visible = state.foe === "orb";
    if (state.phase === "orbLoot") {
      state.orbFoe.rotation.z = 1.2;
      state.orbFoe.position.y = 0.32;
      state.dropOrb.visible = true;
      state.dropOrb.position.set(0.35, 0.28 + Math.sin(time * 4) * 0.06, -26.4);
    }
    state.enemyShadow.visible = true;
    state.blueShadow.visible = true;

    if (Math.sin(time * 0.31) > 0.985) SlimeBattleSound.playBird();
    if (state.phase === "run") {
      enemy.visible = true;
      updateRun(state, actors, time);
    } else if (state.phase === "battle") {
      SlimeBattleSound.startBossMusic(state.foe);
      const turnActors = { player, camera, blue };
      if (state.turn === "sword") updateSword(state, turnActors, time);
      else if (state.turn === "bow") updateBow(state, turnActors, time);
      else if (state.turn === "bite") updateBite(state, turnActors, time);
      else if (state.turn === "berry") updateBerry(state, turnActors, time);
      else if (state.turn === "enemy") updateEnemy(state, turnActors, time);
      else if (state.turn === "befriend") {
        holdBattlePose(player, blue, state, time);
        if (!state.turnAt) state.turnAt = time;
        SlimeBattlePlayer.setExpression(player, "relieved");
        SlimeBattleSlime.setMood(enemy, "shock");
        SlimeBattleSlime.setMood(blue, "happy");
        if (time - state.turnAt > 0.7) {
          state.turn = "idle";
          state.busy = false;
          note.textContent = "A wild slime blocks the path.";
        }
      } else {
        holdBattlePose(player, blue, state, time);
      }
      placeBattleCamera(state, camera);
      if (hp.dataset.done !== "1") {
        placeBar(hp, foeTarget(state), camera, state.foe === "archer" ? 1.58 : 0.78);
        placeBar(allyHp, blue, camera, 0.78);
      }
    } else if (state.phase === "lose") {
      updateLose(state, { player, blue, camera }, time);
      placeBar(allyHp, blue, camera, 0.78);
    } else if (state.phase === "dialogue") {
      updateDialogueScene(state, actors);
    } else if (state.phase === "archerWin" || state.phase === "story") {
      updateArcherWin(state, actors, time);
    } else if (state.phase === "orbLoot") {
      holdBattlePose(player, blue, state, time);
      state.orbFoe.rotation.z = 1.2;
      state.orbFoe.position.y = 0.32;
      placeBattleCamera(state, camera);
    } else {
      updateWin(state, { player, blue, camera }, time);
    }

    if (state.foe === "slime" && (state.phase === "battle" || state.phase === "lose" || state.turn === "ko" || state.turn === "berries" || state.turn === "pickup" || state.phase === "win")) {
      SlimeBattleSlime.updateSlime(enemy, time, state.phase === "battle" ? Math.abs(Math.sin(time * 2.6)) : 0.05);
    }
    if (state.foe === "orb" && (state.phase === "battle" || state.phase === "lose" || state.phase === "orbLoot")) {
      SlimeBattleSlime.updateSlime(state.orbFoe, time, state.phase === "battle" ? Math.abs(Math.sin(time * 2.6)) : 0.05);
      state.orbFoe.children.forEach((child) => {
        if (child.material && child.material.emissiveIntensity) {
          child.material.emissiveIntensity = 1.1 + Math.sin(time * 6) * 0.4;
        }
      });
    }
    if (state.phase !== "run") {
      SlimeBattleSlime.updateSlime(blue, time, state.turn === "berry" ? 0.8 : 0.2);
      if (state.turn === "berry" && state.fed) {
        blue.scale.multiplyScalar(1.08 + Math.sin(time * 18) * 0.06);
      }
    }

    const shadowFoe = state.foe === "orb" ? state.orbFoe : enemy;
    state.enemyShadow.position.x = shadowFoe.position.x;
    state.enemyShadow.position.z = shadowFoe.position.z;
    state.blueShadow.position.x = blue.position.x;
    state.blueShadow.position.z = blue.position.z;
  }

  window.SlimeBattleEncounter = { create, update, startOrbBattle };
})();
