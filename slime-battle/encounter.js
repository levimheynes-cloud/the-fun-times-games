(() => {
  const ui = document.getElementById("battle");
  const hp = document.getElementById("enemy-hp");
  const hpFill = document.getElementById("enemy-hp-fill");
  const note = document.getElementById("battle-note");
  const pack = document.getElementById("backpack-panel");

  function create(scene) {
    const enemy = SlimeBattleSlime.createSlime({ color: 0xc46bff, deep: 0x6a2ea8 });
    enemy.visible = false;
    enemy.position.set(0.05, 0.56, -8.4);
    scene.add(enemy);

    const enemyShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.5, 20),
      new THREE.MeshBasicMaterial({ color: 0x0a1008, transparent: true, opacity: 0.36 })
    );
    enemyShadow.rotation.x = -Math.PI / 2;
    enemyShadow.position.y = 0.04;
    enemyShadow.visible = false;
    scene.add(enemyShadow);

    const blueShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.48, 20),
      new THREE.MeshBasicMaterial({ color: 0x0a1008, transparent: true, opacity: 0.34 })
    );
    blueShadow.rotation.x = -Math.PI / 2;
    blueShadow.position.y = 0.04;
    blueShadow.visible = false;
    scene.add(blueShadow);

    const state = {
      phase: "run",
      started: 0,
      enemy,
      enemyShadow,
      blueShadow,
      hp: 1,
      busy: false
    };
    bindButtons(state);
    return state;
  }

  function bindButtons(state) {
    document.getElementById("btn-attack").onclick = () => act(state, "attack");
    document.getElementById("btn-befriend").onclick = () => act(state, "befriend");
    document.getElementById("btn-backpack").onclick = () => act(state, "backpack");
  }

  function act(state, kind) {
    if (state.phase !== "battle" || state.busy) return;
    pack.hidden = kind !== "backpack" ? true : !pack.hidden;
    if (kind === "backpack") {
      note.textContent = pack.hidden ? "" : "Backpack";
      return;
    }
    state.busy = true;
    state.action = kind;
    state.actionAt = performance.now() * 0.001;
    if (kind === "attack") {
      state.hp = Math.max(0, state.hp - 0.28);
      hpFill.style.transform = `scaleX(${state.hp})`;
      note.textContent = state.hp <= 0 ? "The slime wobbles and yields." : "Attack!";
      SlimeBattleSound.playPunch();
    } else {
      note.textContent = "You offer a friendly wave.";
    }
  }

  function showBattle(state) {
    state.phase = "battle";
    ui.hidden = false;
    hp.hidden = false;
    hpFill.style.transform = "scaleX(1)";
    note.textContent = "A wild slime blocks the path.";
  }

  function placeBar(enemy, camera) {
    const point = enemy.position.clone();
    point.y += 0.78;
    point.project(camera);
    const x = (point.x * 0.5 + 0.5) * innerWidth;
    const y = (-point.y * 0.5 + 0.5) * innerHeight;
    hp.style.transform = `translate(-50%, -100%) translate(${x}px, ${y}px)`;
    hp.hidden = point.z > 1;
  }

  function update(state, actors, time) {
    if (!state.started) state.started = time;
    const { player, camera, blue } = actors;
    const hop = Math.abs(Math.sin(time * 5.2));
    const enemy = state.enemy;

    blue.visible = true;
    blue.rotation.z = 0;
    enemy.visible = true;
    state.enemyShadow.visible = true;
    state.blueShadow.visible = true;

    if (state.phase === "run") {
      const u = Math.min(1, (time - state.started) / 3.4);
      const eased = u * u * (3 - 2 * u);
      player.position.set(0.28, (Math.sin(time * 11) * 0.5 + 0.5) * 0.05, 1.15 + (-6.5 - 1.15) * eased);
      player.rotation.y = Math.PI;
      player.rotation.x = 0;
      SlimeBattlePlayer.posePlayer(player, "run", time);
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
    } else {
      player.position.set(0.95, 0, -6.15);
      player.rotation.y = Math.PI - 0.45;
      blue.position.set(-1.05, 0.55 + Math.sin(time * 3) * 0.03, -6.05);
      blue.rotation.y = Math.PI - 0.55;
      enemy.position.set(-0.05, 0.58 + Math.abs(Math.sin(time * 2.6)) * 0.1, -8.05);
      enemy.rotation.y = 0.08;

      const acting = state.busy && time - state.actionAt < 0.55;
      if (acting && state.action === "attack") {
        SlimeBattlePlayer.posePlayer(player, "punch", time);
        SlimeBattleSlime.setMood(enemy, "hurt");
        enemy.position.x = 0.02 + Math.sin(time * 28) * 0.06;
      } else if (acting && state.action === "befriend") {
        SlimeBattlePlayer.posePlayer(player, "idle", time);
        SlimeBattlePlayer.setExpression(player, "relieved");
        SlimeBattleSlime.setMood(enemy, "shock");
        SlimeBattleSlime.setMood(blue, "happy");
      } else {
        SlimeBattlePlayer.posePlayer(player, "draw", time);
        SlimeBattlePlayer.setExpression(player, "determined");
        SlimeBattleSlime.setMood(enemy, state.hp <= 0 ? "hurt" : "angry");
        SlimeBattleSlime.setMood(blue, "determined");
        state.busy = false;
      }

      SlimeBattleSlime.updateSlime(enemy, time, Math.abs(Math.sin(time * 2.6)));
      SlimeBattleSlime.updateSlime(blue, time, 0.2);
      camera.position.set(1.7, 3.15, -3.15);
      camera.lookAt(-0.05, 0.62, -7.35);
      placeBar(enemy, camera);
    }

    state.enemyShadow.position.x = enemy.position.x;
    state.enemyShadow.position.z = enemy.position.z;
    state.blueShadow.position.x = blue.position.x;
    state.blueShadow.position.z = blue.position.z;
  }

  window.SlimeBattleEncounter = { create, update };
})();
