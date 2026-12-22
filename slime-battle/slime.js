(() => {
  const SIZE = 0.55;
  const BODY = 0x74f53a;
  const DEEP = 0x2fbf22;

  const MOODS = {
    happy: { eyeX: 0.92, eyeY: 1.12, eyeOpen: 1, brow: 0.08, browY: 0.42, mouth: "smile", blush: 0.82, look: 0 },
    shock: { eyeX: 1.18, eyeY: 1.38, eyeOpen: 1.2, brow: -0.42, browY: 0.52, mouth: "o", blush: 0.35, look: 0.04 },
    angry: { eyeX: 1.05, eyeY: 0.62, eyeOpen: 0.72, brow: 0.62, browY: 0.34, mouth: "angry", blush: 0.2, look: -0.02 },
    eat: { eyeX: 1.12, eyeY: 0.78, eyeOpen: 0.86, brow: 0.5, browY: 0.36, mouth: "maw", blush: 0.15, look: -0.04 },
    determined: { eyeX: 1.02, eyeY: 0.78, eyeOpen: 0.84, brow: 0.48, browY: 0.36, mouth: "frown", blush: 0.25, look: 0 },
    hurt: { eyeX: 1.08, eyeY: 0.42, eyeOpen: 0.38, brow: 0.28, browY: 0.3, mouth: "wince", blush: 0.1, look: 0.06 },
    curious: { eyeX: 1.04, eyeY: 1.22, eyeOpen: 1.08, brow: -0.12, browY: 0.46, mouth: "smile", blush: 0.7, look: 0.05 }
  };

  function jellyMaterial(color, deep) {
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.1,
      metalness: 0,
      transmission: 0.68,
      thickness: 1.15,
      ior: 1.33,
      transparent: true,
      opacity: 1,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      attenuationColor: new THREE.Color(deep),
      attenuationDistance: 0.85,
      envMapIntensity: 1.05
    });
  }

  function moundGeometry() {
    const profile = [
      [0.00, 1.12],
      [0.38, 1.06],
      [0.72, 0.86],
      [0.96, 0.52],
      [1.08, 0.16],
      [1.12, -0.18],
      [1.04, -0.46],
      [0.78, -0.62],
      [0.36, -0.68],
      [0.00, -0.70]
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const geometry = new THREE.LatheGeometry(profile, 64);
    geometry.userData.rest = geometry.attributes.position.array.slice();
    return geometry;
  }

  function jiggleBody(mesh, time, mood) {
    const pos = mesh.geometry.attributes.position;
    const rest = mesh.geometry.userData.rest;
    const amp = mood === "angry" || mood === "eat" ? 1.35 : mood === "shock" ? 1.55 : 1;
    for (let i = 0; i < pos.count; i += 1) {
      const i3 = i * 3;
      const x = rest[i3];
      const y = rest[i3 + 1];
      const z = rest[i3 + 2];
      const wobble = Math.sin(time * 9.2 + x * 4.4 + z * 3.6) * 0.03 * amp;
      const ripple = Math.sin(time * 12.4 + y * 6.2) * 0.018 * amp;
      pos.setXYZ(i, x * (1 + wobble), y + ripple, z * (1 + wobble * 0.9));
    }
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  }

  function addFace(group) {
    const eyeMat = new THREE.MeshPhysicalMaterial({
      color: 0x171717,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.9
    });
    const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const blushMat = new THREE.MeshBasicMaterial({
      color: 0xffb0c2,
      transparent: true,
      opacity: 0.8
    });
    const browMat = new THREE.MeshStandardMaterial({ color: 0x10240e, roughness: 0.4 });
    const mouthMat = new THREE.MeshBasicMaterial({ color: 0x245c1c });
    const eyes = [];
    const brows = [];
    const blushes = [];

    [-1, 1].forEach((side) => {
      const eye = new THREE.Group();
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 18), eyeMat);
      ball.scale.set(0.88, 1.18, 0.42);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), shineMat);
      shine.position.set(-side * 0.06, 0.1, 0.1);
      const spark = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), shineMat);
      spark.position.set(side * 0.05, -0.04, 0.1);
      eye.add(ball, shine, spark);
      eye.position.set(side * 0.34, 0.18, 1.02);
      eye.userData.side = side;
      group.add(eye);
      eyes.push(eye);

      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.24, 4, 8), browMat);
      brow.rotation.z = Math.PI / 2;
      brow.position.set(side * 0.34, 0.42, 1.08);
      group.add(brow);
      brows.push(brow);

      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), blushMat);
      blush.scale.set(1.35, 0.72, 0.28);
      blush.position.set(side * 0.56, -0.02, 0.96);
      group.add(blush);
      blushes.push(blush);
    });

    const mouths = {
      smile: makeSmile(mouthMat),
      o: makeO(),
      frown: makeFrown(mouthMat),
      wince: makeWince(mouthMat),
      angry: makeAngryMouth(),
      fangs: makeMouth(1),
      maw: makeMouth(1.35)
    };
    Object.values(mouths).forEach((mouth) => {
      mouth.visible = false;
      group.add(mouth);
    });
    mouths.smile.visible = true;

    const gloss = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })
    );
    gloss.scale.set(1.4, 0.7, 0.35);
    gloss.position.set(-0.38, 0.62, 0.72);
    group.add(gloss);

    group.userData.eyes = eyes;
    group.userData.brows = brows;
    group.userData.blushes = blushes;
    group.userData.mouths = mouths;
    group.userData.mood = "happy";
    group.userData.blink = 0;
  }

  function makeSmile(mouthMat) {
    const smile = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.18, -0.04, 1.08),
      new THREE.Vector3(0, -0.2, 1.14),
      new THREE.Vector3(0.18, -0.04, 1.08)
    );
    return new THREE.Mesh(new THREE.TubeGeometry(smile, 20, 0.022, 8, false), mouthMat);
  }

  function makeFrown(mouthMat) {
    const frown = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.16, -0.16, 1.1),
      new THREE.Vector3(0, -0.04, 1.14),
      new THREE.Vector3(0.16, -0.16, 1.1)
    );
    return new THREE.Mesh(new THREE.TubeGeometry(frown, 18, 0.022, 8, false), mouthMat);
  }

  function makeWince(mouthMat) {
    const wince = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.14, -0.1, 1.1),
      new THREE.Vector3(0.02, -0.16, 1.14),
      new THREE.Vector3(0.16, -0.08, 1.1)
    );
    return new THREE.Mesh(new THREE.TubeGeometry(wince, 16, 0.02, 8, false), mouthMat);
  }

  function makeO() {
    const mouth = new THREE.Mesh(
      new THREE.TorusGeometry(0.09, 0.026, 8, 16),
      new THREE.MeshBasicMaterial({ color: 0x245c1c })
    );
    mouth.position.set(0, -0.1, 1.12);
    return mouth;
  }

  function makeAngryMouth() {
    const mouth = new THREE.Group();
    const grimace = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0x3a1018 })
    );
    grimace.scale.set(1.55, 0.7, 0.4);
    grimace.position.set(0, -0.14, 1.12);
    mouth.add(grimace);
    const toothMat = new THREE.MeshStandardMaterial({ color: 0xfff6e8, roughness: 0.35 });
    [-0.1, 0, 0.1].forEach((x) => {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 6), toothMat);
      tooth.position.set(x, -0.06, 1.18);
      tooth.rotation.x = Math.PI;
      mouth.add(tooth);
    });
    return mouth;
  }

  function makeMouth(scale) {
    const mouth = new THREE.Group();
    const hole = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0x3a1018 })
    );
    hole.scale.set(1.15, 0.85, 0.45);
    hole.position.set(0, -0.08, 1.02);
    mouth.add(hole);
    const toothMat = new THREE.MeshStandardMaterial({ color: 0xfff6e8, roughness: 0.35 });
    for (let i = 0; i < 6; i += 1) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 6), toothMat);
      const x = -0.28 + i * 0.11;
      tooth.position.set(x, 0.08, 1.16);
      tooth.rotation.x = Math.PI;
      mouth.add(tooth);
      const lower = tooth.clone();
      lower.position.set(x + 0.04, -0.24, 1.14);
      lower.rotation.x = 0;
      mouth.add(lower);
    }
    mouth.scale.setScalar(scale);
    return mouth;
  }

  function addDrips(group, material) {
    const drips = [];
    for (let i = 0; i < 7; i += 1) {
      const ang = (i / 7) * Math.PI * 2 + 0.15;
      const len = 0.28 + (i % 3) * 0.1;
      const drip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), material);
      drip.scale.set(0.72, 1.7 + (i % 2) * 0.45, 0.72);
      drip.position.set(Math.cos(ang) * 0.7, -0.78 - len * 0.2, Math.sin(ang) * 0.62);
      drip.userData.baseY = drip.position.y;
      drip.userData.phase = i * 0.7;
      group.add(drip);
      drips.push(drip);
    }
    return drips;
  }

  function setMood(slime, mood) {
    slime.userData.mood = MOODS[mood] ? mood : "happy";
  }

  function animateFace(slime, time) {
    const mood = slime.userData.mood || "happy";
    const spec = MOODS[mood];
    const blinkWave = Math.sin(time * 1.7 + slime.id);
    const blink = blinkWave > 0.96 ? 0.12 : 1;
    slime.userData.eyes.forEach((eye) => {
      const side = eye.userData.side;
      eye.scale.set(spec.eyeX, spec.eyeY * spec.eyeOpen * blink, 1);
      eye.position.y = 0.18 + spec.look + (mood === "shock" ? Math.sin(time * 18) * 0.012 : 0);
      eye.rotation.z = side * (mood === "angry" || mood === "eat" ? -0.18 : mood === "shock" ? 0.08 : 0);
    });
    slime.userData.brows.forEach((brow, i) => {
      const side = i === 0 ? -1 : 1;
      brow.position.y = spec.browY;
      brow.rotation.z = Math.PI / 2 + side * spec.brow;
      brow.visible = mood !== "happy" || spec.brow !== 0.08;
      if (mood === "happy") brow.visible = false;
    });
    slime.userData.blushes.forEach((blush) => {
      blush.material.opacity = spec.blush;
    });
    Object.entries(slime.userData.mouths).forEach(([name, mouth]) => {
      mouth.visible = name === spec.mouth;
      if (name === "maw" || name === "fangs") {
        const chew = 1 + Math.sin(time * (mood === "eat" ? 10 : 7)) * 0.06;
        mouth.scale.setScalar((name === "maw" ? 1.35 : 1) * chew);
      }
    });
  }

  function createSlime(opts) {
    const group = new THREE.Group();
    const material = jellyMaterial(opts && opts.color ? opts.color : BODY, opts && opts.deep ? opts.deep : DEEP);
    const body = new THREE.Mesh(moundGeometry(), material);
    body.castShadow = true;
    group.add(body);
    addFace(group);
    const drips = addDrips(group, material);
    group.userData.body = body;
    group.userData.drips = drips;
    return group;
  }

  function updateSlime(slime, time, hop) {
    const mood = slime.userData.mood || "happy";
    jiggleBody(slime.userData.body, time, mood);
    animateFace(slime, time);
    const land = 1 - hop;
    const jiggle = Math.sin(time * 11) * 0.028;
    const squash = mood === "shock" ? 0.08 : mood === "hurt" ? 0.16 : 0.13;
    slime.scale.set(
      SIZE * (1 + land * squash + jiggle),
      SIZE * (1 - land * (squash + 0.02) - jiggle * 0.7),
      SIZE * (1 + land * 0.11 - jiggle * 0.35)
    );
    slime.userData.drips.forEach((drip) => {
      drip.position.y = drip.userData.baseY + Math.sin(time * 8 + drip.userData.phase) * 0.045 - land * 0.04;
      drip.rotation.z = Math.sin(time * 7 + drip.userData.phase) * 0.14;
    });
  }

  window.SlimeBattleSlime = { createSlime, updateSlime, setMood, SIZE };
})();
