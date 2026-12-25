(() => {
  const HOVER_SELECTOR = ".game, .mod-row, .mod";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const host = document.createElement("div");
  host.className = "playroom-slime";
  host.setAttribute("aria-hidden", "true");
  document.body.appendChild(host);

  if (!window.THREE) return;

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
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
  camera.position.set(0, 0.18, 4.15);
  camera.lookAt(0, -0.05, 0);

  scene.add(new THREE.HemisphereLight(0xfff3d2, 0x3f6d28, 1.15));
  const key = new THREE.DirectionalLight(0xffffff, 1.55);
  key.position.set(-2.2, 3.4, 4.2);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xc8ff7a, 0.85);
  rim.position.set(2.8, 1.2, -2.4);
  scene.add(rim);
  const fill = new THREE.PointLight(0x9dff62, 0.55, 8);
  fill.position.set(0.2, -0.4, 2.2);
  scene.add(fill);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(makeEnvMap()).texture;
  pmrem.dispose();

  const slime = createSlime();
  scene.add(slime);

  let mouseX = window.innerWidth * 0.72;
  let mouseY = window.innerHeight * 0.42;
  let hovering = false;
  let lookX = 0;
  let lookY = 0;
  let happyMix = 0;
  let width = 0;
  let height = 0;

  function makeEnvMap() {
    const env = document.createElement("canvas");
    env.width = 256;
    env.height = 128;
    const ctx = env.getContext("2d");
    const sky = ctx.createLinearGradient(0, 0, 0, 128);
    sky.addColorStop(0, "#fff7df");
    sky.addColorStop(0.45, "#d7f0ff");
    sky.addColorStop(1, "#6aaa45");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.ellipse(70, 28, 34, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    const texture = new THREE.CanvasTexture(env);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  function jellyMaterial() {
    return new THREE.MeshPhysicalMaterial({
      color: 0x7dff45,
      roughness: 0.12,
      metalness: 0,
      transmission: 0.48,
      thickness: 1.2,
      ior: 1.34,
      transparent: true,
      opacity: 1,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      attenuationColor: new THREE.Color(0x2fbf22),
      attenuationDistance: 0.9,
      envMapIntensity: 1.15
    });
  }

  function moundGeometry() {
    const profile = [
      [0.00, 1.08],
      [0.36, 1.02],
      [0.70, 0.82],
      [0.94, 0.48],
      [1.06, 0.12],
      [1.10, -0.20],
      [1.02, -0.48],
      [0.74, -0.64],
      [0.34, -0.70],
      [0.00, -0.72]
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const geometry = new THREE.LatheGeometry(profile, 64);
    geometry.userData.rest = geometry.attributes.position.array.slice();
    return geometry;
  }

  function makeSmile(depth, drop) {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.2, -0.02, depth),
      new THREE.Vector3(0, -drop, depth + 0.06),
      new THREE.Vector3(0.2, -0.02, depth)
    );
    return new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, 0.024, 8, false),
      new THREE.MeshBasicMaterial({ color: 0x1d4a16 })
    );
  }

  function createSlime() {
    const group = new THREE.Group();
    const material = jellyMaterial();
    const body = new THREE.Mesh(moundGeometry(), material);
    body.renderOrder = 0;
    group.add(body);

    const gloss = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })
    );
    gloss.scale.set(1.45, 0.7, 0.32);
    gloss.position.set(-0.36, 0.58, 0.7);
    group.add(gloss);

    const eyes = [];
    const blushes = [];
    const glowLights = [];
    const halos = [];
    [-1, 1].forEach((side) => {
      const eye = new THREE.Group();
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 18, 14),
        new THREE.MeshBasicMaterial({
          color: 0xd8ff6a,
          transparent: true,
          opacity: 0,
          depthWrite: false
        })
      );
      halo.scale.set(1, 1.12, 0.45);
      const white = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 24, 18),
        new THREE.MeshPhysicalMaterial({
          color: 0xfffdf6,
          roughness: 0.18,
          clearcoat: 1,
          clearcoatRoughness: 0.12,
          emissive: 0x000000
        })
      );
      white.scale.set(0.92, 1.12, 0.55);
      const pupil = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 18, 14),
        new THREE.MeshPhysicalMaterial({
          color: 0x171717,
          roughness: 0.22,
          clearcoat: 0.85
        })
      );
      pupil.position.set(0, 0, 0.1);
      const shine = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      shine.position.set(-0.035, 0.045, 0.16);
      const glow = new THREE.PointLight(0xd8ff6a, 0, 1.4);
      glow.position.set(0, 0, 0.2);
      eye.add(halo, white, pupil, shine, glow);
      eye.position.set(side * 0.33, 0.16, 0.98);
      eye.traverse((node) => { node.renderOrder = 2; });
      group.add(eye);
      eyes.push(eye);
      glowLights.push(glow);
      halos.push(halo);

      const blush = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 14, 10),
        new THREE.MeshBasicMaterial({ color: 0xff8aa0, transparent: true, opacity: 0.28 })
      );
      blush.scale.set(1.35, 0.7, 0.28);
      blush.position.set(side * 0.54, -0.04, 0.92);
      group.add(blush);
      blushes.push(blush);
    });

    const idleMouth = makeSmile(1.05, 0.16);
    const happyMouth = makeSmile(1.06, 0.28);
    happyMouth.visible = false;
    group.add(idleMouth, happyMouth);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.72, 28),
      new THREE.MeshBasicMaterial({ color: 0x25221d, transparent: true, opacity: 0.16 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -0.78;
    group.add(shadow);

    idleMouth.renderOrder = 2;
    happyMouth.renderOrder = 2;
    group.userData = { body, eyes, blushes, glowLights, halos, idleMouth, happyMouth, shadow };
    return group;
  }

  function jiggleBody(time) {
    if (reduceMotion) return;
    const pos = slime.userData.body.geometry.attributes.position;
    const rest = slime.userData.body.geometry.userData.rest;
    const amp = hovering ? 1.45 : 1;
    for (let i = 0; i < pos.count; i += 1) {
      const i3 = i * 3;
      const x = rest[i3];
      const y = rest[i3 + 1];
      const z = rest[i3 + 2];
      const wobble = Math.sin(time * 8.4 + x * 4.2 + z * 3.4) * 0.028 * amp;
      const ripple = Math.sin(time * 11.6 + y * 6) * 0.016 * amp;
      pos.setXYZ(i, x * (1 + wobble), y + ripple, z * (1 + wobble * 0.9));
    }
    pos.needsUpdate = true;
    slime.userData.body.geometry.computeVertexNormals();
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
    const nextWidth = host.clientWidth || 188;
    const nextHeight = host.clientHeight || 188;
    if (nextWidth === width && nextHeight === height) return;
    width = nextWidth;
    height = nextHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function tick(now) {
    const time = now / 1000;
    resize();
    jiggleBody(time);

    const targetX = ((mouseX / window.innerWidth) * 2 - 1) * 0.55;
    const targetY = (-(mouseY / window.innerHeight) * 2 + 1) * 0.38;
    lookX += (targetX - lookX) * 0.12;
    lookY += (targetY - lookY) * 0.12;
    happyMix += ((hovering ? 1 : 0) - happyMix) * 0.16;

    slime.rotation.y = lookX * 0.55;
    slime.rotation.x = -lookY * 0.22;
    const bob = reduceMotion ? 0 : Math.sin(time * (hovering ? 8.5 : 2.4)) * (hovering ? 0.07 : 0.035);
    slime.position.y = bob + happyMix * 0.04;
    const squash = reduceMotion ? 0 : Math.sin(time * (hovering ? 8.5 : 2.4)) * 0.03;
    slime.scale.set(1 + squash + happyMix * 0.04, 1 - squash + happyMix * 0.03, 1 + squash * 0.6);

    slime.userData.eyes.forEach((eye) => {
      eye.rotation.y = lookX * 0.85;
      eye.rotation.x = -lookY * 0.65;
      eye.scale.setScalar(1 + happyMix * 0.08);
      const white = eye.children[1];
      white.material.emissive.setHex(0xd4ff7a);
      white.material.emissiveIntensity = happyMix * 0.55;
    });
    slime.userData.halos.forEach((halo) => {
      halo.material.opacity = happyMix * 0.55;
    });
    slime.userData.glowLights.forEach((light) => {
      light.intensity = happyMix * 1.8;
    });
    slime.userData.blushes.forEach((blush) => {
      blush.material.opacity = 0.28 + happyMix * 0.62;
    });
    slime.userData.idleMouth.visible = happyMix < 0.5;
    slime.userData.happyMouth.visible = happyMix >= 0.5;
    slime.userData.shadow.material.opacity = 0.16 - bob * 0.4;
    slime.userData.shadow.scale.setScalar(1 - bob * 0.8);

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }

  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("mousemove", onMove, { passive: true });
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
