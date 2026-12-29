(() => {
  const dialogue = document.getElementById("dialogue");
  const dialogueText = document.getElementById("dialogue-text");
  const speaker = document.getElementById("dialogue-speaker");
  const nameBox = document.getElementById("name-slime");
  const nameInput = document.getElementById("slime-name");
  const nameBtn = document.getElementById("btn-name");
  const allyName = document.getElementById("ally-hp-name");
  const battle = document.getElementById("battle");
  const enemyHp = document.getElementById("enemy-hp");
  const allyHp = document.getElementById("ally-hp");
  const orbChoice = document.getElementById("orb-choice");
  const swishBtn = document.getElementById("btn-swish");

  const DEFEAT = [
    ["Archer", "Arggghhhh.."],
    ["Archer", "how?"],
    ["Archer", "How did you defeat me?!"],
    ["Archer", "Take my bow,"],
    ["Archer", "do not thank me or show me any gratitude at all."],
    ["Archer", "Take it and leave,"],
    ["Archer", "its better then that blunt splinter of yours."],
    ["Archer", "Good luck..."]
  ];

  const ELDER = [
    ["Elder", "Wait!!"],
    ["Elder", "Those are the creatures from the forest"],
    ["Elder", "where we banished that archer boy!"]
  ];

  const ARGUE = [
    ["You", "He is friendly."],
    ["Elder", "Friendly? Those forest creatures are dangerous."],
    ["Elder", "We banished that archer boy for a reason."],
    ["Elder", "Take that slime and leave this village."]
  ];

  const BOY = [
    ["Boy", "i believe he is friendly.."],
    ["Boy", "is he?"]
  ];

  function makeVineCurtain() {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x7ed957, roughness: 0.5, emissive: 0x2f7a22, emissiveIntensity: 0.45 });
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 8), mat);
    rope.rotation.z = Math.PI / 2;
    rope.position.y = 2.7;
    group.add(rope);
    for (let i = 0; i < 9; i += 1) {
      const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.8, 6), mat);
      strand.position.set((i - 4) * 0.34, 1.35, 0);
      strand.castShadow = true;
      group.add(strand);
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat);
      leaf.scale.set(1.3, 0.7, 0.45);
      leaf.position.set((i - 4) * 0.34, 0.85 + (i % 3) * 0.35, 0.08);
      group.add(leaf);
    }
    group.visible = false;
    return group;
  }

  function chasePoint(t) {
    const u = clamp01(t / 50);
    const z = lerp(-26.4, -3.2, u);
    const x = 3.4 + Math.sin(u * Math.PI * 5) * 2.2;
    return { x, z, u };
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function create(scene) {
    const village = SlimeBattleVillage.createVillage();
    scene.add(village.group);
    const redSlime = SlimeBattleSlime.createSlime({ color: 0xe23b3b, deep: 0x8a1818 });
    redSlime.visible = false;
    scene.add(redSlime);
    const vine = makeVineCurtain();
    scene.add(vine);
    return {
      village,
      redSlime,
      vine,
      phase: "idle",
      started: 0,
      line: 0,
      lines: [],
      slimeName: "Blue Slime",
      heard: {},
      misses: 0,
      swishOpen: false,
      swishUntil: 0,
      nextSwish: 0,
      chaseCaught: false
    };
  }

  function hear(story, key, play) {
    if (story.heard[key] || !SlimeBattleSound.running()) return;
    story.heard[key] = true;
    play();
  }

  function showTalk(story, lines) {
    story.lines = lines;
    story.line = 0;
    speaker.textContent = lines[0][0];
    dialogueText.textContent = lines[0][1];
    dialogue.hidden = false;
    SlimeBattleSound.playTalk();
  }

  function begin(story, encounter, actors) {
    story.phase = "defeat";
    story.started = 0;
    story.player = actors.player;
    battle.hidden = true;
    enemyHp.hidden = true;
    allyHp.hidden = true;
    encounter.archer.rotation.z = 0;
    showTalk(story, DEFEAT);
    dialogue.onclick = () => advance(story, encounter);
  }

  function giveBow(encounter, player) {
    encounter.archer.userData.bow.visible = false;
    SlimeBattlePlayer.giveBow(player);
    SlimeBattleSound.playPickup();
  }

  function openNaming(story) {
    dialogue.hidden = true;
    nameBox.hidden = false;
    nameInput.value = "";
    nameInput.focus();
  }

  function confirmName(story, encounter, actors) {
    const raw = nameInput.value.trim();
    if (!raw || raw.length >= 15) return;
    story.slimeName = raw;
    allyName.textContent = raw;
    nameBox.hidden = true;
    story.phase = "walk";
    story.started = 0;
    story.village.group.visible = true;
    SlimeBattleSound.playHappy();
  }

  function advance(story, encounter) {
    if (dialogue.hidden) return;
    story.line += 1;
    if (story.line < story.lines.length) {
      speaker.textContent = story.lines[story.line][0];
      dialogueText.textContent = story.lines[story.line][1];
      SlimeBattleSound.playTalk();
      return;
    }
    dialogue.hidden = true;
    if (story.phase === "defeat") {
      giveBow(encounter, story.player);
      openNaming(story);
      story.phase = "name";
    } else if (story.phase === "elderTalk") {
      story.phase = "argue";
      showTalk(story, ARGUE);
    } else if (story.phase === "argue") {
      story.phase = "expel";
      story.started = 0;
    } else if (story.phase === "boyTalk") {
      showTalk(story, [["You", "yes"]]);
      story.phase = "yes";
    } else if (story.phase === "yes") {
      story.phase = "pet";
      story.started = 0;
    } else if (story.phase === "sendHome") {
      showTalk(story, [["Boy", "Bye!"]]);
      story.phase = "bye";
    } else if (story.phase === "bye") {
      story.phase = "leave";
      story.started = 0;
    }
  }

  function placeWalk(player, blue, z, time) {
    const hop = Math.abs(Math.sin(time * 5.2));
    player.position.set(0.28, (Math.sin(time * 11) * 0.5 + 0.5) * 0.05, z);
    player.rotation.y = Math.PI;
    player.rotation.x = 0;
    SlimeBattlePlayer.posePlayer(player, "run", time);
    blue.position.set(-0.42, 0.55 + hop * 0.14, z - 0.12);
    blue.rotation.y = Math.PI;
    blue.rotation.z = 0;
    SlimeBattleSlime.setMood(blue, "happy");
    SlimeBattleSound.playStep();
    if (hop > 0.92) SlimeBattleSound.playHop();
  }

  function holdPair(player, blue, z, time, pose) {
    player.position.set(0.35, 0, z);
    player.rotation.y = Math.PI;
    blue.position.set(-0.45, 0.55 + Math.sin(time * 3) * 0.03, z - 0.1);
    blue.rotation.y = Math.PI;
    SlimeBattlePlayer.posePlayer(player, pose || "idle", time);
  }

  function updateCrowd(story, time, lookZ) {
    SlimeBattleVillage.updateCrowd(story.village, time, lookZ);
  }

  function update(story, encounter, actors, time) {
    if (!story.started) story.started = time;
    story.player = actors.player;
    const { player, camera, blue } = actors;
    const t = time - story.started;
    const village = story.village;

    encounter.enemy.visible = false;
    encounter.archer.visible = story.phase === "defeat" || story.phase === "name";
    village.group.visible = story.phase !== "defeat" && story.phase !== "name" && story.phase !== "idle";

    if (story.phase === "defeat" || story.phase === "name") {
      player.position.set(0.9, 0, -11.15);
      player.rotation.y = Math.PI - 0.35;
      blue.position.set(-0.95, 0.55, -11.05);
      blue.rotation.y = Math.PI - 0.4;
      encounter.archer.position.set(0.05, 0, -12.55);
      encounter.archer.rotation.y = 0.15;
      encounter.archer.rotation.z = 0;
      SlimeBattleArcher.poseArcher(encounter.archer, "sit", time);
      SlimeBattlePlayer.posePlayer(player, story.phase === "name" ? "idle" : "look", time);
      SlimeBattleSlime.setMood(blue, "curious");
      camera.position.set(1.7, 3.15, -8.2);
      camera.lookAt(-0.05, 0.7, -12.1);
    } else if (story.phase === "walk") {
      const u = clamp01(t / 7.5);
      const z = lerp(-11.3, -20.4, u);
      placeWalk(player, blue, z, time);
      camera.position.set(1.3, 3.4, z + 4.5);
      camera.lookAt(0.05, 0.7, z - 1.8);
      if (u > 0.55) {
        hear(story, "farMusic", () => {
          SlimeBattleSound.startFestival();
          SlimeBattleSound.setFestivalVolume(0.04);
        });
        if (Math.sin(time * 1.7) > 0.92) SlimeBattleSound.playChatter();
      }
      if (u >= 1) {
        story.phase = "listen";
        story.started = time;
      }
    } else if (story.phase === "listen") {
      holdPair(player, blue, -20.4, time, "look");
      SlimeBattlePlayer.setExpression(player, "shock");
      SlimeBattleSlime.setMood(blue, "curious");
      camera.position.set(1.5, 3.5, -16.2);
      camera.lookAt(0.05, 0.8, -22);
      hear(story, "listen", () => {
        SlimeBattleSound.startFestival();
        SlimeBattleSound.setFestivalVolume(0.06);
        SlimeBattleSound.playChatter();
      });
      if (t > 2.2) {
        story.phase = "look";
        story.started = time;
      }
    } else if (story.phase === "look") {
      holdPair(player, blue, -20.4, time, "look");
      const u = clamp01(t / 2.4);
      camera.position.set(lerp(1.5, 0.4, u), lerp(3.5, 5.4, u), lerp(-16.2, -18.5, u));
      camera.lookAt(0.05, lerp(0.8, 1.4, u), lerp(-22, -34, u));
      SlimeBattleSound.setFestivalVolume(0.08);
      if (t > 3.2) {
        story.phase = "enter";
        story.started = time;
      }
    } else if (story.phase === "enter") {
      const u = clamp01(t / 6.2);
      const z = lerp(-20.4, -31.2, u);
      placeWalk(player, blue, z, time);
      camera.position.set(1.4, 3.6, z + 4.6);
      camera.lookAt(0.05, 0.8, z - 2.2);
      SlimeBattleSound.setFestivalVolume(0.08 + u * 0.22);
      if (Math.sin(time * 2.1) > 0.9) SlimeBattleSound.playChatter();
      updateCrowd(story, time);
      if (u >= 1) {
        story.phase = "aww";
        story.started = time;
      }
    } else if (story.phase === "aww") {
      holdPair(player, blue, -31.2, time, "idle");
      updateCrowd(story, time, -31.2);
      hear(story, "aww", () => SlimeBattleSound.playAww());
      camera.position.set(1.8, 3.4, -27.4);
      camera.lookAt(0.05, 0.8, -32.2);
      if (t > 1.8) {
        story.phase = "elderWalk";
        story.started = time;
        village.elder.visible = true;
      }
    } else if (story.phase === "elderWalk") {
      holdPair(player, blue, -31.2, time, "idle");
      const u = clamp01(t / 2.2);
      village.elder.position.set(lerp(0.2, 0.15, u), 0, lerp(-39.6, -33.4, u));
      village.elder.rotation.y = Math.PI;
      village.elder.lookAt(blue.position.x, 0.8, blue.position.z);
      updateCrowd(story, time, -31.2);
      camera.position.set(1.8, 3.3, -27.6);
      camera.lookAt(0.05, 0.85, -32.4);
      if (u >= 1) {
        story.phase = "elderTalk";
        showTalk(story, ELDER);
      }
    } else if (story.phase === "elderTalk" || story.phase === "argue") {
      holdPair(player, blue, -31.2, time, "idle");
      village.elder.position.set(0.15, 0, -33.4);
      village.elder.lookAt(blue.position.x, 0.9, blue.position.z);
      updateCrowd(story, time, -31.2);
      SlimeBattlePlayer.setExpression(player, story.phase === "argue" ? "determined" : "shock");
      camera.position.set(1.8, 3.3, -27.6);
      camera.lookAt(0.05, 0.85, -32.4);
    } else if (story.phase === "expel") {
      const u = clamp01(t / 4.4);
      const z = lerp(-31.2, -19.2, u);
      placeWalk(player, blue, z, time);
      player.rotation.y = 0;
      blue.rotation.y = 0;
      village.elder.position.set(0.15, 0, -33.4);
      updateCrowd(story, time, z);
      camera.position.set(1.5, 3.4, z - 4.4);
      camera.lookAt(0.05, 0.75, z + 1.2);
      SlimeBattleSound.setFestivalVolume(0.28 - u * 0.24);
      if (u >= 1) {
        story.phase = "boyIn";
        story.started = time;
        village.boy.visible = true;
        village.boy.position.set(-2.0, 0, -21.4);
      }
    } else if (story.phase === "boyIn") {
      holdPair(player, blue, -19.2, time, "idle");
      player.rotation.y = Math.PI;
      blue.rotation.y = Math.PI;
      const u = clamp01(t / 1.4);
      village.boy.position.set(lerp(-2.0, -1.2, u), 0, lerp(-21.4, -19.5, u));
      village.boy.rotation.y = Math.PI + 0.35;
      hear(story, "startle", () => {
        SlimeBattleSound.playShockAgain();
        SlimeBattleSound.playStartle();
      });
      SlimeBattlePlayer.setExpression(player, "shock");
      SlimeBattleSlime.setMood(blue, "shock");
      camera.position.set(-2.15, 2.75, -16.2);
      camera.lookAt(-0.25, 0.62, -19.45);
      if (u >= 1) {
        story.phase = "boyTalk";
        showTalk(story, BOY);
      }
    } else if (story.phase === "boyTalk" || story.phase === "yes") {
      holdPair(player, blue, -19.2, time, "idle");
      village.boy.position.set(-1.2, 0, -19.5);
      village.boy.rotation.y = Math.PI + 0.45;
      SlimeBattleSlime.setMood(blue, "curious");
      camera.position.set(-2.15, 2.75, -16.2);
      camera.lookAt(-0.25, 0.62, -19.45);
    } else if (story.phase === "pet") {
      holdPair(player, blue, -19.2, time, "idle");
      const u = clamp01(t / 2.4);
      village.boy.position.set(lerp(-1.2, -0.55, u), lerp(0, 0.1, Math.sin(u * Math.PI)), lerp(-19.5, -19.28, u));
      village.boy.rotation.x = 0.55;
      village.boy.rotation.y = Math.PI + 0.55;
      if (u > 0.7) {
        SlimeBattleSlime.setMood(blue, "happy");
        hear(story, "pet", () => {
          SlimeBattleSound.playPet();
          SlimeBattleSound.playHappy();
        });
      }
      camera.position.set(-2.15, 2.75, -16.2);
      camera.lookAt(-0.25, 0.62, -19.45);
      if (t > 3.2) {
        village.boy.rotation.x = 0;
        story.phase = "sendHome";
        showTalk(story, [["You", "You should go back home now."]]);
      }
    } else if (story.phase === "bye") {
      holdPair(player, blue, -19.2, time, "idle");
      village.boy.position.set(-0.55, 0, -19.28);
      village.boy.rotation.y = Math.PI + 0.55;
      SlimeBattleSlime.setMood(blue, "happy");
      camera.position.set(-2.15, 2.75, -16.2);
      camera.lookAt(-0.25, 0.62, -19.45);
    } else if (story.phase === "leave") {
      holdPair(player, blue, -19.2, time, "look");
      const u = clamp01(t / 2.4);
      village.boy.position.set(lerp(-0.55, -2.1, u), 0, lerp(-19.28, -24.2, u));
      village.boy.rotation.y = 0;
      village.boy.rotation.x = 0;
      SlimeBattleSlime.setMood(blue, "happy");
      camera.position.set(-2.15, 2.75, -16.2);
      camera.lookAt(-0.25, 0.62, -19.45);
      if (u >= 1) {
        village.boy.visible = false;
        story.phase = "returnWalk";
        story.started = time;
      }
    } else if (story.phase === "returnWalk") {
      const u = clamp01(t / 4.2);
      const z = lerp(-19.2, -25.0, u);
      placeWalk(player, blue, z, time);
      camera.position.set(1.4, 3.3, z + 4.4);
      camera.lookAt(0.05, 0.7, z - 1.8);
      if (u >= 1) story.phase = "fight";
    } else if (story.phase === "upgrade") {
      holdPair(player, blue, -25.0, time, "idle");
      camera.position.set(1.7, 3.15, -22.15);
      camera.lookAt(-0.05, 0.62, -26.35);
    } else if (story.phase === "redHop") {
      holdPair(player, blue, -25.0, time, "look");
      const u = clamp01(t / 2.2);
      story.redSlime.visible = true;
      story.redSlime.position.set(lerp(-2.4, 2.4, u), 0.42 + Math.abs(Math.sin(u * Math.PI * 4)) * 0.28, -26.2);
      SlimeBattleSlime.setMood(story.redSlime, "shock");
      SlimeBattleSlime.updateSlime(story.redSlime, time, 0.8);
      if (u > 0.15) {
        SlimeBattlePlayer.storeBow(player);
        hear(story, "swordOut", () => SlimeBattleSound.playDraw());
      }
      camera.position.set(1.6, 3.2, -21.4);
      camera.lookAt(0.05, 0.7, -26.0);
      if (u >= 1) {
        story.phase = "chase";
        story.started = time;
        story.misses = 0;
        story.nextSwish = time + 2.5;
        story.swishOpen = false;
        swishBtn.hidden = true;
      }
    } else if (story.phase === "chase") {
      updateChase(story, player, blue, camera, time, t);
    } else if (story.phase === "chaseEnd") {
      holdPair(player, blue, player.position.z, time, "idle");
      story.redSlime.visible = story.chaseCaught;
      if (story.chaseCaught) {
        story.redSlime.position.set(blue.position.x - 0.7, 0.42, blue.position.z);
        SlimeBattleSlime.setMood(story.redSlime, "happy");
        SlimeBattleSlime.updateSlime(story.redSlime, time, 0.3);
      }
      camera.position.set(player.position.x + 1.6, 3.2, player.position.z + 4.2);
      camera.lookAt(player.position.x, 0.7, player.position.z - 1.2);
    } else {
      holdPair(player, blue, -19.2, time, "idle");
      SlimeBattleSlime.setMood(blue, "happy");
      camera.position.set(-2.15, 2.75, -16.2);
      camera.lookAt(-0.25, 0.62, -19.45);
    }

    SlimeBattleSlime.updateSlime(blue, time, story.phase === "walk" || story.phase === "enter" || story.phase === "expel" ? 0.7 : 0.2);
    encounter.blueShadow.position.x = blue.position.x;
    encounter.blueShadow.position.z = blue.position.z;
  }

  function updateChase(story, player, blue, camera, time, t) {
    if (story.swishOpen) t = story.vineAt;
    const point = chasePoint(t);
    const x = point.x;
    const z = point.z;
    player.position.set(x + 0.2, (Math.sin(time * 11) * 0.5 + 0.5) * 0.05, z - 1.35);
    player.rotation.y = 0;
    SlimeBattlePlayer.posePlayer(player, "run", time);
    SlimeBattlePlayer.storeBow(player);
    blue.position.set(x - 0.5, 0.55 + Math.abs(Math.sin(time * 5.2)) * 0.14, z - 1.2);
    blue.rotation.y = 0;
    SlimeBattleSlime.setMood(blue, "determined");
    story.redSlime.visible = true;
    story.redSlime.position.set(x, 0.42 + Math.abs(Math.sin(time * 7)) * 0.22, z);
    story.redSlime.rotation.y = 0;
    SlimeBattleSlime.setMood(story.redSlime, "shock");
    SlimeBattleSlime.updateSlime(story.redSlime, time, 0.9);
    SlimeBattleSound.playStep();
    camera.position.set(x + 0.15, 3.15, z - 4.8);
    camera.lookAt(x, 1.15, z + 2.2);
    story.vine.rotation.z = Math.sin(time * 2.2) * 0.04;
    if (story.swishOpen) {
      story.vine.visible = true;
      story.vine.position.set(player.position.x - 0.1, 0, player.position.z + 3.1);
      story.vine.scale.setScalar(1.5);
    }

    if (story.swishHit) {
      story.swishHit = false;
      story.nextSwish = time + 6;
    }
    if (!story.swishOpen && time >= story.nextSwish && t < 46) {
      story.swishOpen = true;
      story.vineAt = t;
      story.swishUntil = time + 4;
      swishBtn.hidden = false;
      story.vine.visible = true;
      story.vine.position.set(x, 0, player.position.z + 1.6);
      story.vine.rotation.y = 0;
      story.vine.scale.setScalar(1.35);
      swishBtn.hidden = false;
      swishBtn.style.display = "block";
      SlimeBattleSound.playClick();
    }
    if (story.swishOpen && time > story.swishUntil) {
      story.misses += 1;
      story.swishOpen = false;
      swishBtn.hidden = true;
      swishBtn.style.display = "";
      story.vine.visible = false;
      story.nextSwish = time + 6;
      SlimeBattleSound.playBounce();
      if (story.misses >= 2) {
        story.chaseCaught = false;
        story.phase = "chaseEnd";
        story.redSlime.visible = false;
        return;
      }
    }
    if (!story.swishOpen && t >= 50) {
      story.chaseCaught = story.misses < 2;
      story.phase = "chaseEnd";
      swishBtn.hidden = true;
      story.vine.visible = false;
    }
  }

  function hitSwish(story) {
    if (story.phase !== "chase" || !story.swishOpen) return;
    story.swishOpen = false;
    swishBtn.hidden = true;
    swishBtn.style.display = "";
    story.vine.visible = false;
    story.nextSwish = 0;
    story.swishHit = true;
    SlimeBattleSound.playSwing();
  }

  function chooseUpgrade(story, encounter, kind) {
    if (story.phase !== "upgrade") return;
    if (kind === "damage") encounter.slimeDamageBonus += 0.2;
    else encounter.allyMaxHp += 0.2;
    orbChoice.hidden = true;
    encounter.dropOrb.visible = false;
    story.phase = "redHop";
    story.started = 0;
    SlimeBattleSound.playPickup();
  }

  function resumeAfterFight(story, encounter) {
    battle.hidden = true;
    document.getElementById("enemy-hp").hidden = true;
    allyHp.hidden = true;
    story.phase = "upgrade";
    story.started = 0;
    orbChoice.hidden = false;
  }

  function bindName(story, encounter, actors) {
    nameBtn.onclick = () => confirmName(story, encounter, actors);
    nameInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") confirmName(story, encounter, actors);
    });
    document.getElementById("btn-dmg").onclick = () => chooseUpgrade(story, encounter, "damage");
    document.getElementById("btn-hp").onclick = () => chooseUpgrade(story, encounter, "hp");
    swishBtn.onclick = () => hitSwish(story);
  }

  window.SlimeBattleStory = { create, begin, update, bindName, resumeAfterFight };
})();
