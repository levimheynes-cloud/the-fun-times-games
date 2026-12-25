(() => {
  const HOVER_SELECTOR = ".game, .mod-row, .mod";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const host = document.createElement("div");
  host.className = "playroom-slime";
  host.setAttribute("aria-hidden", "true");
  document.body.appendChild(host);

  if (!window.THREE || !window.SlimeBattleSlime) return;

  const canvas = document.createElement("canvas");
  host.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance"
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.environment = studioEnv(renderer);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
  camera.position.set(0, 0.12, 2.35);
  camera.lookAt(0, 0.02, 0);

  scene.add(new THREE.HemisphereLight(0xffd2b0, 0x4a5a38, 1.15));
  const key = new THREE.DirectionalLight(0xffc08a, 1.45);
  key.position.set(1.6, 2.4, 2.2);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x9ab0c8, 0.42);
  fill.position.set(-1.8, 1.4, -1.2);
  scene.add(fill);

  const slime = SlimeBattleSlime.createSlime();
  scene.add(slime);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.95 * SlimeBattleSlime.SIZE, 28),
    new THREE.MeshBasicMaterial({ color: 0x25221d, transparent: true, opacity: 0.22 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.42;
  scene.add(shadow);

  const eyeGlow = new THREE.PointLight(0xd8ff6a, 0, 1.6);
  eyeGlow.position.set(0, 0.12, 0.7);
  slime.add(eyeGlow);

  const eyeMats = [];
  const eyeHalos = [];
  slime.userData.eyes.forEach((eye) => {
    const ball = eye.children[0];
    const mat = ball.material.clone();
    mat.emissive = new THREE.Color(0x000000);
    mat.emissiveIntensity = 0;
    mat.toneMapped = false;
    ball.material = mat;
    ball.renderOrder = 3;
    eyeMats.push(mat);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.23, 0.034, 10, 28),
      new THREE.MeshBasicMaterial({
        color: 0xd4ff55,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false
      })
    );
    halo.scale.set(0.96, 1.24, 1);
    halo.position.z = 0.07;
    halo.renderOrder = 5;
    eye.add(halo);
    eyeHalos.push(halo);
    eye.children[1].renderOrder = 4;
    eye.children[2].renderOrder = 4;
  });

  let mouseX = window.innerWidth * 0.72;
  let mouseY = window.innerHeight * 0.42;
  let hovering = false;
  let lookX = 0;
  let lookY = 0;
  let happyMix = 0;
  let width = 0;
  let height = 0;

  function studioEnv(rend) {
    const envScene = new THREE.Scene();
    envScene.add(new THREE.HemisphereLight(0xffd8b8, 0x6a7a48, 1));
    envScene.add(new THREE.Mesh(
      new THREE.SphereGeometry(8, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xe8c4a0, side: THREE.BackSide })
    ));
    const pmrem = new THREE.PMREMGenerator(rend);
    const env = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();
    return env;
  }

  function setHappy(next) {
    hovering = next;
    host.classList.toggle("is-happy", next);
  }

  function isHoverTarget(node) {
    return Boolean(node && node.closest && node.closest(HOVER_SELECTOR));
  }

  function onMove(event) {
    mouseX = event.clientX;
    mouseY = event.clientY;
    setHappy(isHoverTarget(document.elementFromPoint(mouseX, mouseY)));
  }

  function resize() {
    const nextWidth = host.clientWidth || 210;
    const nextHeight = host.clientHeight || 210;
    if (nextWidth === width && nextHeight === height) return;
    width = nextWidth;
    height = nextHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function lookWithEyes() {
    slime.userData.eyes.forEach((eye) => {
      const side = eye.userData.side;
      eye.position.x = side * 0.34 + lookX * 0.07;
      eye.position.y += lookY * 0.05;
      eye.rotation.y = lookX * 0.55;
      eye.rotation.x = -lookY * 0.4;
      const shine = eye.children[1];
      const spark = eye.children[2];
      shine.position.x = -side * 0.06 + lookX * 0.05;
      shine.position.y = 0.1 + lookY * 0.04;
      spark.position.x = side * 0.05 + lookX * 0.04;
      spark.position.y = -0.04 + lookY * 0.03;
    });
  }

  function tick(now) {
    const time = now / 1000;
    resize();

    const targetX = ((mouseX / window.innerWidth) * 2 - 1);
    const targetY = (-(mouseY / window.innerHeight) * 2 + 1);
    lookX += (targetX - lookX) * 0.14;
    lookY += (targetY - lookY) * 0.14;
    happyMix += ((hovering ? 1 : 0) - happyMix) * 0.16;

    const hop = reduceMotion ? 0.35 : Math.abs(Math.sin(time * 2.35));
    slime.position.set(0, -0.02 + (reduceMotion ? 0 : hop * 0.04), 0);
    slime.rotation.set(0, 0, 0);
    SlimeBattleSlime.setMood(slime, "happy");
    SlimeBattleSlime.updateSlime(slime, time, hop);
    lookWithEyes();

    eyeMats.forEach((mat) => {
      mat.color.setHex(0x171717);
      mat.emissive.setRGB(0.18 * happyMix, 0.55 * happyMix, 0.05 * happyMix);
      mat.emissiveIntensity = happyMix * 0.45;
    });
    slime.userData.eyes.forEach((eye) => {
      eye.children[1].scale.setScalar(1 + happyMix * 0.18);
      eye.children[2].scale.setScalar(1 + happyMix * 0.12);
    });
    eyeHalos.forEach((halo) => {
      halo.material.opacity = happyMix * 0.95;
    });
    eyeGlow.intensity = happyMix * 1.4;
    slime.userData.blushes.forEach((blush) => {
      blush.material.opacity = 0.7 + happyMix * 0.25;
    });

    shadow.scale.setScalar(1.05 - hop * 0.18);
    shadow.material.opacity = 0.22 - hop * 0.06;

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }

  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("mousemove", onMove, { passive: true });
  window.addEventListener("pointerover", onMove, { passive: true });
  window.addEventListener("mouseover", onMove, { passive: true });
  window.addEventListener("touchmove", (event) => {
    const touch = event.touches[0];
    if (touch) onMove(touch);
  }, { passive: true });
  window.addEventListener("pointerleave", () => {
    mouseX = window.innerWidth * 0.72;
    mouseY = window.innerHeight * 0.42;
    setHappy(false);
  });
  document.addEventListener("focusin", (event) => {
    if (isHoverTarget(event.target)) setHappy(true);
  });
  document.addEventListener("focusout", (event) => {
    if (!isHoverTarget(event.target)) return;
    if (!isHoverTarget(event.relatedTarget)) setHappy(false);
  });
  window.addEventListener("resize", resize, { passive: true });

  resize();
  requestAnimationFrame(tick);
})();
