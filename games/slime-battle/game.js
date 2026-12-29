(() => {
  const canvas = document.getElementById("view");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.environment = studioEnv(renderer);
  scene.fog = new THREE.Fog(0xc4a882, 16, 54);

  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 90);
  camera.position.set(0, 9.2, 6.4);

  scene.add(new THREE.HemisphereLight(0xffd2b0, 0x4a5a38, 1.15));
  const sun = new THREE.DirectionalLight(0xffc08a, 1.45);
  sun.position.set(6.5, 5.2, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 28;
  sun.shadow.camera.left = -12;
  sun.shadow.camera.right = 12;
  sun.shadow.camera.top = 12;
  sun.shadow.camera.bottom = -12;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0x9ab0c8, 0.42);
  fill.position.set(-5, 4, -3);
  scene.add(fill);

  const forest = SlimeBattleForest.createForest();
  scene.add(forest);
  let lastPlayerX = 0;
  let lastPlayerZ = 0;

  const slime = SlimeBattleSlime.createSlime();
  scene.add(slime);
  const bubble = SlimeBattleBubble.createBubble();
  scene.add(bubble);
  const player = SlimeBattlePlayer.createPlayer();
  scene.add(player);
  const cutscene = SlimeBattleCutscene.create(scene);
  const encounter = SlimeBattleEncounter.create(scene);
  const story = SlimeBattleStory.create(scene);
  SlimeBattleStory.bindName(story, encounter, { player, blue: cutscene.blue });
  let cutsceneOn = false;
  let encounterOn = false;
  let storyOn = false;
  let heardHeart = false;
  let heardHop = false;

  const playerShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 20),
    new THREE.MeshBasicMaterial({ color: 0x0a1008, transparent: true, opacity: 0.38 })
  );
  playerShadow.rotation.x = -Math.PI / 2;
  playerShadow.position.y = 0.04;
  scene.add(playerShadow);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.95 * SlimeBattleSlime.SIZE, 28),
    new THREE.MeshBasicMaterial({ color: 0x0a1008, transparent: true, opacity: 0.42 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  scene.add(shadow);

  function skyTexture() {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 256;
    const g = c.getContext("2d");
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, "#6a8aaa");
    grd.addColorStop(0.38, "#e8b48a");
    grd.addColorStop(0.7, "#f0c9a0");
    grd.addColorStop(1, "#c4a882");
    g.fillStyle = grd;
    g.fillRect(0, 0, 16, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function studioEnv(rend) {
    const envScene = new THREE.Scene();
    envScene.add(new THREE.HemisphereLight(0xffd8b8, 0x6a7a48, 1));
    const box = new THREE.Mesh(
      new THREE.SphereGeometry(8, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xe8c4a0, side: THREE.BackSide })
    );
    envScene.add(box);
    const pmrem = new THREE.PMREMGenerator(rend);
    const env = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();
    return env;
  }

  function resize() {
    const w = innerWidth;
    const h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.8 ? 54 : 46;
    camera.updateProjectionMatrix();
  }

  function hopAt(time) {
    return Math.abs(Math.sin(time * 2.35));
  }

  function tick(now) {
    const time = now * 0.001;
    const hop = hopAt(time);
    if (storyOn) {
      SlimeBattleStory.update(story, encounter, { player, camera, blue: cutscene.blue }, time);
      if (story.phase === "fight") {
        storyOn = false;
        encounterOn = true;
        SlimeBattleEncounter.startOrbBattle(encounter);
      }
    } else if (encounterOn) {
      SlimeBattleEncounter.update(encounter, { player, camera, blue: cutscene.blue }, time);
      if (encounter.phase === "story") {
        storyOn = true;
        SlimeBattleStory.begin(story, encounter, { player, camera, blue: cutscene.blue });
      } else if (encounter.phase === "orbLoot" && story.phase === "fight") {
        storyOn = true;
        encounterOn = false;
        SlimeBattleStory.resumeAfterFight(story, encounter);
      }
    } else if (!cutsceneOn) {
      slime.position.set(
        Math.sin(time * 1.1) * 0.08,
        1.02 * SlimeBattleSlime.SIZE + hop * 0.26 * SlimeBattleSlime.SIZE,
        Math.sin(time * 0.7) * 0.18
      );
      slime.rotation.y = Math.sin(time * 1.1) * 0.1;
      slime.rotation.z = Math.sin(time * 2.35) * 0.06;
      SlimeBattleSlime.setMood(slime, time > 0.7 ? "curious" : "happy");
      SlimeBattleSlime.updateSlime(slime, time, hop);
      SlimeBattleBubble.updateBubble(bubble, slime, time);
      if (!heardHeart && SlimeBattleSound.running()) {
        heardHeart = true;
        SlimeBattleSound.playHeart();
        SlimeBattleSound.playBubble();
      }
      if (hop > 0.92 && !heardHop) {
        heardHop = true;
        SlimeBattleSound.playHop();
      }
      if (hop < 0.25) heardHop = false;
      if (time > 0.7 && time < 3.1) SlimeBattleSound.playStep();
      if (Math.sin(time * 0.35) > 0.98) SlimeBattleSound.playBird();
      const arrived = SlimeBattlePlayer.updatePlayer(player, time, slime);
      if (arrived) {
        SlimeBattleBubble.alertBubble(bubble);
        SlimeBattleSound.playShock();
        cutsceneOn = true;
      }
      const focusZ = (slime.position.z + player.position.z) * 0.5;
      camera.position.set(1.05, 4.8, focusZ + 5.4);
      camera.lookAt(0.05, 0.55, focusZ);
    } else {
      SlimeBattleCutscene.update(cutscene, { slime, player, bubble, camera }, time);
      if (cutscene.finished) {
        encounterOn = true;
        document.getElementById("health").hidden = true;
      }
    }
    shadow.position.x = slime.position.x;
    shadow.position.z = slime.position.z;
    shadow.visible = slime.visible;
    const shadowScale = 1.05 - hop * 0.28;
    shadow.scale.set(shadowScale, shadowScale, 1);
    shadow.material.opacity = 0.32 - hop * 0.12;
    playerShadow.position.x = player.position.x;
    playerShadow.position.z = player.position.z;
    playerShadow.visible = player.visible && player.rotation.x > -1;
    const moved = Math.hypot(player.position.x - lastPlayerX, player.position.z - lastPlayerZ) > 0.01;
    lastPlayerX = player.position.x;
    lastPlayerZ = player.position.z;
    SlimeBattleForest.updateGrass(forest, player, moved, time);
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }

  addEventListener("resize", resize);
  resize();
  requestAnimationFrame(tick);
})();
