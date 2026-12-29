(() => {
  const health = document.getElementById("health");
  const healthFill = document.getElementById("health-fill");

  function makeBang() {
    const bang = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xffd24a });
    const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.18, 6, 10), mat);
    stem.position.y = 0.08;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), mat);
    dot.position.y = -0.14;
    bang.add(stem, dot);
    bang.visible = false;
    return bang;
  }

  function makeCloud() {
    const cloud = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xe8d8c0, roughness: 0.85, transparent: true, opacity: 0.38 });
    for (let i = 0; i < 8; i += 1) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.38 + (i % 3) * 0.08, 12, 10), mat);
      const ang = (i / 8) * Math.PI * 2;
      puff.position.set(Math.cos(ang) * 0.42, 0.35 + (i % 2) * 0.18, Math.sin(ang) * 0.42);
      cloud.add(puff);
    }
    cloud.visible = false;
    return cloud;
  }

  function create(scene) {
    const blue = SlimeBattleSlime.createSlime({ color: 0x4eb4ff, deep: 0x1d6fbf });
    blue.visible = false;
    scene.add(blue);
    const bang = makeBang();
    scene.add(bang);
    const cloud = makeCloud();
    scene.add(cloud);
    const blueBubble = SlimeBattleBubble.createBubble();
    blueBubble.visible = false;
    scene.add(blueBubble);
    return {
      started: 0,
      blue,
      bang,
      cloud,
      blueBubble,
      punchAt: 0,
      health: 1,
      heard: {}
    };
  }

  function setHealth(cut, value) {
    cut.health = Math.max(0.12, value);
    health.hidden = false;
    healthFill.style.transform = `scaleX(${cut.health})`;
  }

  function hideHealth() {
    health.hidden = true;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function hear(cut, key, play) {
    if (cut.heard[key] || !SlimeBattleSound.running()) return;
    cut.heard[key] = true;
    play();
  }

  function update(cut, actors, time) {
    if (!cut.started) cut.started = time;
    const t = time - cut.started;
    if (t >= 17.4) cut.finished = true;
    const { slime, player, bubble, camera } = actors;
    const hop = Math.abs(Math.sin(time * 2.35));

    slime.visible = t < 12.0;
    player.visible = true;
    cut.cloud.visible = false;
    cut.bang.visible = false;
    slime.rotation.x = 0;
    slime.rotation.z *= 0.85;

    if (t < 0.8) {
      SlimeBattleBubble.alertBubble(bubble);
      SlimeBattleSound.playShock();
      hear(cut, "shockHop", () => SlimeBattleSound.playHop());
      SlimeBattleSlime.setMood(slime, "shock");
      slime.position.set(-0.85, 0.7 + Math.sin(t * 22) * 0.04, 0.45);
      slime.rotation.y = 0.35;
      player.position.set(0.7, 0, 0.8);
      player.rotation.y = -0.4;
      SlimeBattlePlayer.posePlayer(player, "draw", time);
      SlimeBattlePlayer.setExpression(player, "shock");
    } else if (t < 1.8) {
      SlimeBattleBubble.hideBubble(bubble);
      setHealth(cut, 1);
      hear(cut, "growl", () => SlimeBattleSound.playGrowl());
      SlimeBattleSlime.setMood(slime, "angry");
      slime.position.set(-0.9, slime.position.y, 0.4);
      slime.rotation.y = 0.4 + Math.sin(time * 8) * 0.08;
      player.position.set(0.7, 0, 0.8);
      player.rotation.y = -0.45;
      SlimeBattlePlayer.posePlayer(player, "draw", time);
    } else if (t < 2.7) {
      hear(cut, "draw", () => SlimeBattleSound.playDraw());
      cut.bang.visible = true;
      cut.bang.position.set(player.position.x, 1.85, player.position.z);
      cut.bang.scale.setScalar(1 + Math.sin(time * 10) * 0.08);
      player.position.set(0.7, player.position.y, 0.8);
      player.rotation.y = -0.45;
      slime.position.set(-0.9, slime.position.y, 0.4);
      slime.rotation.y = 0.4;
      SlimeBattlePlayer.posePlayer(player, "draw", time);
      SlimeBattleSlime.setMood(slime, "angry");
    } else if (t < 3.6) {
      hear(cut, "charge", () => SlimeBattleSound.playCharge());
      SlimeBattleSound.playStep();
      const u = (t - 2.7) / 0.9;
      player.position.x = lerp(player.position.x, 0.45, 0.12);
      player.position.z = lerp(player.position.z, 0.8, 0.12);
      slime.position.x = lerp(slime.position.x, -0.5, 0.12);
      slime.position.z = lerp(slime.position.z, 0.55, u);
      player.rotation.y = -0.4;
      slime.rotation.y = 0.35;
      SlimeBattlePlayer.posePlayer(player, "run", time);
      SlimeBattleSlime.setMood(slime, "angry");
    } else if (t < 6.4) {
      const swing = Math.sin(time * 16);
      const hit = swing > 0;
      cut.cloud.visible = true;
      cut.cloud.position.set(0.1, 0.15, 0.7);
      cut.cloud.rotation.y = time * 6;
      cut.cloud.scale.setScalar(0.72 + Math.sin(time * 14) * 0.06);
      slime.visible = true;
      player.visible = true;
      slime.position.set(-0.7 + swing * 0.08, 0.62 + Math.abs(swing) * 0.12, 0.42);
      player.position.set(0.62 - swing * 0.08, Math.abs(swing) * 0.05, 0.78);
      player.rotation.y = -0.4;
      slime.rotation.y = 0.35 + swing * 0.12;
      slime.rotation.z = swing * 0.25;
      SlimeBattlePlayer.posePlayer(player, "punch", time);
      SlimeBattleSlime.setMood(slime, hit ? "hurt" : "angry");
      SlimeBattleSlime.updateSlime(slime, time, Math.abs(swing));
      setHealth(cut, 1 - (t - 3.6) / 3.2);
      if (time - cut.punchAt > 0.28) {
        cut.punchAt = time;
        SlimeBattleSound.playPunch();
      }
    } else if (t < 9.2) {
      hideHealth();
      hear(cut, "fall", () => SlimeBattleSound.playFall());
      if (t > 7.1) hear(cut, "chomp", () => SlimeBattleSound.playChomp());
      const fall = clamp01((t - 6.4) / 0.45);
      player.position.set(0.55, 0.18 * fall, 0.9);
      player.rotation.y = -0.4;
      player.rotation.x = -fall * Math.PI / 2;
      SlimeBattlePlayer.posePlayer(player, "down", time);
      slime.visible = true;
      const lean = 0.18 + Math.sin(time * 6) * 0.04;
      slime.position.set(-0.35, 0.58 + Math.sin(time * 5) * 0.03, 0.55);
      slime.rotation.y = 0.3;
      slime.rotation.x = lean;
      SlimeBattleSlime.setMood(slime, "eat");
      SlimeBattleSlime.updateSlime(slime, time, 0.2);
    } else if (t < 10.6) {
      hear(cut, "leap", () => SlimeBattleSound.playLeap());
      const u = (t - 9.2) / 1.4;
      cut.blue.visible = true;
      cut.blue.position.set(lerp(-4.2, 0.1, u), 0.55 + Math.sin(u * Math.PI) * 1.6, lerp(0.2, 0.4, u));
      cut.blue.rotation.y = 0.4;
      SlimeBattleSlime.updateSlime(cut.blue, time, Math.abs(Math.sin(u * Math.PI)));
      SlimeBattleSlime.setMood(cut.blue, "determined");
      player.position.set(0.1, 0.18, 1.2);
      player.rotation.y = 0;
      SlimeBattlePlayer.posePlayer(player, "down", time);
      SlimeBattleSlime.setMood(slime, u > 0.7 ? "shock" : "eat");
      slime.rotation.x = 0.12;
    } else if (t < 12.0) {
      hear(cut, "crash", () => SlimeBattleSound.playCrash());
      const u = (t - 10.6) / 1.4;
      slime.position.set(lerp(0.05, 4.6, u), 0.8 + Math.sin(u * Math.PI) * 1.8, lerp(0.35, -1.2, u));
      cut.blue.position.set(lerp(0.1, 5.1, u), 0.8 + Math.sin(u * Math.PI) * 1.5, lerp(0.4, -0.8, u));
      slime.rotation.z = u * 4;
      cut.blue.rotation.z = -u * 4;
      SlimeBattleSlime.setMood(slime, "hurt");
      SlimeBattleSlime.setMood(cut.blue, "determined");
      SlimeBattleSlime.updateSlime(slime, time, 0.8);
      SlimeBattleSlime.updateSlime(cut.blue, time, 0.8);
      player.position.set(0.1, 0.18, 1.2);
      SlimeBattlePlayer.posePlayer(player, "down", time);
      if (u > 0.92) {
        slime.visible = false;
        cut.blue.visible = false;
      }
    } else if (t < 13.4) {
      hear(cut, "rise", () => SlimeBattleSound.playHappy());
      const rise = clamp01((t - 12.0) / 0.5);
      player.rotation.x = lerp(-Math.PI / 2, 0, rise);
      player.position.set(0.15, 0.18 * (1 - rise), 1.15);
      player.rotation.y = 0.55;
      SlimeBattlePlayer.posePlayer(player, "look", time);
    } else if (t < 14.6) {
      hear(cut, "return", () => {
        SlimeBattleSound.playLeap();
        SlimeBattleSound.playHappy();
      });
      const u = (t - 13.4) / 1.2;
      cut.blue.visible = true;
      cut.blue.rotation.z = 0;
      cut.blue.rotation.y = -0.6;
      cut.blue.position.set(lerp(4.4, 2.2, u), 0.55 + Math.sin(u * Math.PI) * 1.3, lerp(-0.6, 0.3, u));
      SlimeBattleSlime.updateSlime(cut.blue, time, Math.abs(Math.sin(time * 4)));
      SlimeBattleSlime.setMood(cut.blue, "happy");
      player.rotation.y = 0.7;
      SlimeBattlePlayer.posePlayer(player, "look", time);
      SlimeBattlePlayer.setExpression(player, "shock");
    } else if (t < 16.4) {
      if (Math.abs(Math.sin(time * 6)) > 0.92) SlimeBattleSound.playHop();
      const u = (t - 14.6) / 1.8;
      cut.blue.position.set(lerp(2.2, 0.85, u), 0.55 + Math.abs(Math.sin(time * 6)) * 0.12, lerp(0.3, 1.05, u));
      cut.blue.rotation.y = -0.4;
      SlimeBattleSlime.updateSlime(cut.blue, time, Math.abs(Math.sin(time * 6)));
      SlimeBattleSlime.setMood(cut.blue, "happy");
      player.rotation.y = 0.45;
      SlimeBattlePlayer.posePlayer(player, "look", time);
      SlimeBattlePlayer.setExpression(player, "relieved");
    } else {
      hear(cut, "heart", () => {
        SlimeBattleSound.playHeart();
        SlimeBattleSound.playBubble();
      });
      cut.blue.position.set(0.85, 0.55 + Math.sin(time * 3) * 0.03, 1.15);
      cut.blue.rotation.y = 0.25;
      SlimeBattleSlime.updateSlime(cut.blue, time, 0.15);
      SlimeBattleSlime.setMood(cut.blue, "happy");
      player.rotation.y = 0.35;
      player.rotation.x = 0;
      player.position.set(0.15, 0, 1.15);
      SlimeBattlePlayer.posePlayer(player, "sit", time);
      SlimeBattleBubble.showHeart(cut.blueBubble);
      SlimeBattleBubble.updateBubble(cut.blueBubble, cut.blue, time);
    }

    if (slime.visible) {
      if (t < 6.4 && t >= 0.8) {
        slime.position.y = 1.02 * SlimeBattleSlime.SIZE + hop * 0.18 * SlimeBattleSlime.SIZE;
      }
      SlimeBattleSlime.updateSlime(slime, time, t < 0.8 ? 0.9 : hop);
    }

    camera.position.set(0.15, 2.35, 3.55);
    camera.lookAt(-0.05, 0.7, 0.6);
    if (t >= 6.4 && t < 9.2) {
      camera.position.set(1.95, 2.85, 3.7);
      camera.lookAt(-0.05, 0.45, 0.75);
    }
    if (t >= 12.0 && t < 13.4) {
      camera.position.set(1.7, 3.2, 4.0);
      camera.lookAt(1.2, 0.55, 0.15);
    }
    if (t >= 13.4) {
      camera.position.set(1.15, 3.25, 4.35);
      camera.lookAt(0.15, 0.55, 0.95);
    }
    if (bubble.visible) SlimeBattleBubble.updateBubble(bubble, slime, time);
  }

  window.SlimeBattleCutscene = { create, update };
})();
