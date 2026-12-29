(() => {
  function mat(color, roughness) {
    return new THREE.MeshStandardMaterial({ color, roughness: roughness ?? 0.68 });
  }

  function box(w, h, d, color, roughness) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, roughness ?? 0.76));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function ball(radius, color, segs) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, segs || 16, segs || 12), mat(color, 0.58));
    mesh.castShadow = true;
    return mesh;
  }

  function capsule(radius, length, color) {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 6, 12), mat(color, 0.64));
    mesh.castShadow = true;
    return mesh;
  }

  function cobbleTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#6a5840";
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 8; x += 1) {
        g.fillStyle = (x + y) % 2 ? "#7a6648" : "#5c4a34";
        g.beginPath();
        g.ellipse(18 + x * 32, 16 + y * 32, 13, 10, 0.2, 0, Math.PI * 2);
        g.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 6);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeHouse(w, h, d, wall, roof, timber) {
    const house = new THREE.Group();
    const stone = box(w + 0.08, 0.28, d + 0.08, 0x6e675c, 0.9);
    stone.position.y = 0.14;
    const body = box(w, h, d, wall, 0.8);
    body.position.y = 0.28 + h / 2;
    house.add(stone, body);

    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
      const beam = box(0.08, h, 0.08, timber, 0.7);
      beam.position.set(sx * (w / 2 - 0.02), 0.28 + h / 2, sz * (d / 2 - 0.02));
      house.add(beam);
    });
    const belt = box(w + 0.04, 0.07, d + 0.04, timber, 0.7);
    belt.position.y = 0.28 + h * 0.52;
    house.add(belt);

    const roofL = box(w * 0.62, 0.08, d + 0.36, roof, 0.72);
    roofL.rotation.z = 0.58;
    roofL.position.set(-w * 0.22, 0.28 + h + 0.28, 0);
    const roofR = roofL.clone();
    roofR.rotation.z = -0.58;
    roofR.position.x = w * 0.22;
    const ridge = box(0.1, 0.1, d + 0.4, timber, 0.7);
    ridge.position.y = 0.28 + h + 0.5;
    house.add(roofL, roofR, ridge);

    const chimney = box(0.22, 0.55, 0.22, 0x6a4030, 0.82);
    chimney.position.set(w * 0.28, 0.28 + h + 0.55, -d * 0.18);
    house.add(chimney);

    const door = box(w * 0.22, h * 0.46, 0.05, 0x4a2c16, 0.7);
    door.position.set(0, 0.28 + h * 0.24, d / 2 + 0.03);
    const knob = ball(0.025, 0xc8a46a, 8);
    knob.position.set(w * 0.07, 0.28 + h * 0.24, d / 2 + 0.07);
    house.add(door, knob);

    [-1, 1].forEach((side) => {
      const frame = box(0.28, 0.28, 0.04, timber, 0.7);
      frame.position.set(side * w * 0.28, 0.28 + h * 0.62, d / 2 + 0.03);
      const glass = box(0.2, 0.2, 0.03, 0x8eb4c8, 0.25);
      glass.position.set(side * w * 0.28, 0.28 + h * 0.62, d / 2 + 0.05);
      const shutter = box(0.08, 0.26, 0.03, 0x3f6a3a, 0.7);
      shutter.position.set(side * w * 0.28 + side * 0.18, 0.28 + h * 0.62, d / 2 + 0.04);
      house.add(frame, glass, shutter);
    });

    const boxFlowers = box(0.42, 0.08, 0.1, 0x5a3a1c, 0.75);
    boxFlowers.position.set(0, 0.28 + h * 0.42, d / 2 + 0.08);
    house.add(boxFlowers);
    [-0.12, 0, 0.12].forEach((x, i) => {
      const bloom = ball(0.045, i === 1 ? 0xe07060 : 0xd4547a, 8);
      bloom.position.set(x, 0.28 + h * 0.48, d / 2 + 0.1);
      house.add(bloom);
    });
    return house;
  }

  function makeStall(color) {
    const stall = new THREE.Group();
    const table = box(1.05, 0.1, 0.62, 0x6a4324, 0.72);
    table.position.y = 0.58;
    const cloth = box(1.1, 0.03, 0.66, 0xf0e0c0, 0.7);
    cloth.position.y = 0.64;
    stall.add(table, cloth);
    [[-0.46, -0.24], [0.46, -0.24], [-0.46, 0.24], [0.46, 0.24]].forEach(([x, z]) => {
      const leg = box(0.06, 0.56, 0.06, 0x4a2c16, 0.7);
      leg.position.set(x, 0.28, z);
      stall.add(leg);
    });
    const poleL = box(0.05, 1.25, 0.05, 0x4a2c16, 0.7);
    const poleR = poleL.clone();
    poleL.position.set(-0.48, 0.9, -0.26);
    poleR.position.set(0.48, 0.9, -0.26);
    stall.add(poleL, poleR);
    for (let i = 0; i < 5; i += 1) {
      const stripe = box(0.22, 0.04, 0.78, i % 2 ? color : 0xf4ead2, 0.65);
      stripe.position.set(-0.44 + i * 0.22, 1.28, -0.04);
      stripe.rotation.x = -0.18;
      stall.add(stripe);
    }
    [[-0.22, 0xd4547a], [0.05, 0xe0b040], [0.28, 0x6aaa4a]].forEach(([x, c]) => {
      const goods = ball(0.08, c, 10);
      goods.position.set(x, 0.74, 0.08);
      stall.add(goods);
    });
    return stall;
  }

  function makeBanner(color) {
    const banner = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.4, 8), mat(0x4a2c16, 0.7));
    pole.position.y = 1.2;
    pole.castShadow = true;
    const flag = box(0.62, 0.36, 0.03, color, 0.6);
    flag.position.set(0.34, 2.05, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 3), mat(color, 0.6));
    tip.rotation.z = -Math.PI / 2;
    tip.position.set(0.74, 2.05, 0);
    banner.add(pole, flag, tip);
    return banner;
  }

  function makeLantern() {
    const lamp = new THREE.Group();
    const paper = ball(0.1, 0xffc46a, 12);
    paper.scale.set(1, 1.15, 1);
    paper.material.emissive = new THREE.Color(0xffaa44);
    paper.material.emissiveIntensity = 0.85;
    const cap = box(0.08, 0.04, 0.08, 0x6a4324, 0.6);
    cap.position.y = 0.12;
    lamp.add(paper, cap);
    return lamp;
  }

  function makeWell() {
    const well = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.42, 14), mat(0x6e675c, 0.88));
    ring.position.y = 0.21;
    ring.castShadow = true;
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.32, 16), mat(0x3a6a88, 0.25));
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.4;
    const postL = box(0.06, 0.9, 0.06, 0x4a2c16, 0.7);
    const postR = postL.clone();
    postL.position.set(-0.38, 0.7, 0);
    postR.position.set(0.38, 0.7, 0);
    const beam = box(0.86, 0.06, 0.06, 0x4a2c16, 0.7);
    beam.position.y = 1.14;
    const roof = box(0.7, 0.06, 0.5, 0x7a3030, 0.7);
    roof.position.y = 1.28;
    well.add(ring, water, postL, postR, beam, roof);
    return well;
  }

  function makeFace(head, scale, mood) {
    [-1, 1].forEach((side) => {
      const eye = new THREE.Group();
      const white = ball(0.034 * scale, 0xf7f1e8, 10);
      white.scale.set(1, 1.15, 0.55);
      const pupil = ball(0.017 * scale, 0x1a120c, 8);
      pupil.position.z = 0.018 * scale;
      const shine = ball(0.006 * scale, 0xffffff, 6);
      shine.position.set(-side * 0.005 * scale, 0.007 * scale, 0.026 * scale);
      eye.add(white, pupil, shine);
      eye.position.set(side * 0.048 * scale, 0.018 * scale, 0.125 * scale);
      head.add(eye);
      const brow = capsule(0.007 * scale, 0.038 * scale, 0x3a2414);
      brow.rotation.z = Math.PI / 2 + side * (mood === "stern" ? 0.3 : 0.08);
      brow.position.set(side * 0.048 * scale, 0.062 * scale, 0.128 * scale);
      head.add(brow);
    });
    const mouth = new THREE.Mesh(
      new THREE.TorusGeometry(0.032 * scale, 0.007 * scale, 8, 12, Math.PI),
      mat(0x6a3a28, 0.5)
    );
    mouth.rotation.z = mood === "stern" ? 0 : Math.PI;
    mouth.position.set(0, -0.042 * scale, 0.128 * scale);
    head.add(mouth);
    const nose = ball(0.018 * scale, 0xc48a68, 8);
    nose.scale.set(0.8, 0.7, 1);
    nose.position.set(0, -0.006 * scale, 0.138 * scale);
    head.add(nose);
  }

  function makeArm(side, scale, cloth, skin) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.17 * scale, 0.86 * scale, 0);
    arm.add(ball(0.055 * scale, cloth, 12));
    const upper = capsule(0.042 * scale, 0.18 * scale, cloth);
    upper.position.y = -0.13 * scale;
    arm.add(upper);
    const hand = ball(0.042 * scale, skin, 10);
    hand.position.y = -0.28 * scale;
    arm.add(hand);
    return arm;
  }

  function makeLeg(side, scale, pants) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.07 * scale, 0.46 * scale, 0);
    leg.add(ball(0.055 * scale, pants, 12));
    const thigh = capsule(0.048 * scale, 0.2 * scale, pants);
    thigh.position.y = -0.15 * scale;
    leg.add(thigh);
    const foot = ball(0.05 * scale, 0x2a1c12, 10);
    foot.scale.set(1, 0.55, 1.35);
    foot.position.set(0, -0.34 * scale, 0.025 * scale);
    leg.add(foot);
    return leg;
  }

  function makePerson(opts) {
    const group = new THREE.Group();
    const scale = opts.scale || 1;
    const cloth = opts.cloth;
    const skin = opts.skin || 0xd2a078;
    const pants = opts.pants || 0x3a2a1c;
    const body = new THREE.Group();

    const hips = capsule(0.12 * scale, 0.06 * scale, pants);
    hips.rotation.z = Math.PI / 2;
    hips.position.y = 0.46 * scale;
    body.add(hips);

    const torso = capsule(0.135 * scale, 0.24 * scale, cloth);
    torso.position.y = 0.68 * scale;
    body.add(torso);

    if (opts.apron) {
      const apron = box(0.2 * scale, 0.28 * scale, 0.04 * scale, 0xf0e0c0, 0.7);
      apron.position.set(0, 0.62 * scale, 0.12 * scale);
      body.add(apron);
    }

    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.135 * scale, 0.022 * scale, 8, 16), mat(0x5a3a1c, 0.6));
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.5 * scale;
    body.add(belt);

    const neck = capsule(0.04 * scale, 0.05 * scale, skin);
    neck.position.y = 0.9 * scale;
    body.add(neck);

    const head = new THREE.Group();
    head.position.y = 1.04 * scale;
    head.add(ball(0.135 * scale, skin, 18));
    const hair = ball(0.14 * scale, opts.hair || 0x3a2414, 14);
    hair.scale.set(1.04, opts.hairStyle === "long" ? 0.95 : 0.7, 1.04);
    hair.position.y = opts.hairStyle === "long" ? 0.02 * scale : 0.06 * scale;
    head.add(hair);
    if (opts.hairStyle === "long") {
      const fall = capsule(0.07 * scale, 0.16 * scale, opts.hair || 0x3a2414);
      fall.position.set(0, -0.08 * scale, -0.08 * scale);
      head.add(fall);
    }
    if (opts.hat) {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.18 * scale, 0.03 * scale, 14), mat(opts.hat, 0.65));
      brim.position.y = 0.1 * scale;
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.12 * scale, 0.12 * scale, 12), mat(opts.hat, 0.65));
      crown.position.y = 0.17 * scale;
      head.add(brim, crown);
    }
    makeFace(head, scale, opts.mood || "kind");
    body.add(head);

    const leftArm = makeArm(-1, scale, cloth, skin);
    const rightArm = makeArm(1, scale, cloth, skin);
    body.add(leftArm, rightArm);
    body.add(makeLeg(-1, scale, pants), makeLeg(1, scale, pants));

    if (opts.beard) {
      const beard = capsule(0.055 * scale, 0.26 * scale, 0xe8e0d4);
      beard.position.set(0, 0.86 * scale, 0.1 * scale);
      body.add(beard);
      const stache = capsule(0.018 * scale, 0.08 * scale, 0xe8e0d4);
      stache.rotation.z = Math.PI / 2;
      stache.position.set(0, 0.98 * scale, 0.13 * scale);
      body.add(stache);
      hair.material = mat(0xd8d0c4, 0.7);
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * scale, 0.022 * scale, 1.15 * scale, 8), mat(0x6a4324, 0.6));
      staff.position.set(0.02 * scale, -0.2 * scale, 0.04 * scale);
      staff.castShadow = true;
      rightArm.add(staff);
    }

    group.add(body);
    group.userData = { body, head, leftArm, rightArm };
    return group;
  }

  function createVillage() {
    const group = new THREE.Group();
    group.visible = false;

    const plaza = new THREE.Mesh(
      new THREE.CircleGeometry(11.2, 36),
      new THREE.MeshStandardMaterial({ map: cobbleTexture(), roughness: 0.92 })
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, 0.03, -36);
    plaza.receiveShadow = true;
    group.add(plaza);

    const houses = [
      [-6.2, -3.2, 2.2, 1.7, 2.0, 0xc4a070, 0x7a3030, 0x4a2c16],
      [-4.4, -6.4, 2.0, 1.55, 1.8, 0xb89068, 0x6a3a28, 0x3a2414],
      [5.8, -3.6, 2.3, 1.8, 2.1, 0xc8a878, 0x8a3830, 0x4a2c16],
      [4.2, -6.8, 1.9, 1.5, 1.8, 0xb88860, 0x6a3424, 0x3a2414],
      [-7.4, 1.2, 1.8, 1.45, 1.7, 0xc09a70, 0x743028, 0x4a2c16],
      [7.2, 0.8, 1.9, 1.55, 1.8, 0xbe986c, 0x7a3428, 0x3a2414],
      [0.2, -8.2, 2.6, 1.95, 2.3, 0xd0b080, 0x8a4030, 0x4a2c16],
      [-9.2, -5.4, 2.1, 1.65, 1.9, 0xc4a070, 0x7a3030, 0x3a2414],
      [9.0, -5.8, 2.2, 1.7, 2.0, 0xb89068, 0x6a3a28, 0x4a2c16],
      [-8.6, 3.4, 1.8, 1.45, 1.7, 0xc09a70, 0x743028, 0x3a2414],
      [8.8, 3.1, 1.9, 1.55, 1.8, 0xbe986c, 0x7a3428, 0x4a2c16],
      [-3.4, -10.4, 2.0, 1.55, 1.8, 0xc8a878, 0x8a3830, 0x3a2414],
      [3.6, -10.6, 2.1, 1.65, 1.9, 0xd0b080, 0x8a4030, 0x4a2c16]
    ];
    houses.forEach(([x, z, w, h, d, wall, roof, timber]) => {
      const house = makeHouse(w, h, d, wall, roof, timber);
      house.position.set(x, 0, z - 36);
      house.rotation.y = x > 0 ? -0.35 : 0.35;
      group.add(house);
    });

    [[-2.4, -1.2, 0xc43b4a], [2.5, -1.4, 0x3a6aaa], [-1.6, -4.2, 0xd4a03a], [1.8, -4.4, 0x3f8f3a]].forEach(([x, z, color]) => {
      const stall = makeStall(color);
      stall.position.set(x, 0, z - 36);
      stall.rotation.y = x > 0 ? -0.2 : 0.2;
      group.add(stall);
    });

    [[-3.4, 1.6, 0xc43b4a], [3.4, 1.6, 0x3a6aaa], [-5.2, -1.8, 0xd4a03a], [5.2, -1.8, 0xc43b4a], [0, 2.4, 0x3f8f3a]].forEach(([x, z, color]) => {
      const banner = makeBanner(color);
      banner.position.set(x, 0, z - 36);
      group.add(banner);
    });

    const well = makeWell();
    well.position.set(-0.2, 0, -38.6);
    group.add(well);

    for (let i = 0; i < 12; i += 1) {
      const lamp = makeLantern();
      const ang = (i / 12) * Math.PI * 2;
      lamp.position.set(Math.cos(ang) * 4.8, 1.85, Math.sin(ang) * 3.6 - 38);
      group.add(lamp);
    }

    const looks = [
      { cloth: 0x6a8a48, hair: 0x3a2414, hairStyle: "short", apron: true, pants: 0x3a2a1c },
      { cloth: 0x8a4a3a, hair: 0x5a3a20, hairStyle: "long", pants: 0x4a3020 },
      { cloth: 0x3a5a7a, hair: 0x2a1a10, hat: 0x2a3a4a, pants: 0x2a2a32 },
      { cloth: 0x7a5a38, hair: 0x4a3018, hairStyle: "short", pants: 0x3a2a1c },
      { cloth: 0x5a6a48, hair: 0x6a4a28, hairStyle: "long", apron: true, pants: 0x3a3224 },
      { cloth: 0x8a6a40, hair: 0x3a2414, hat: 0x6a4324, pants: 0x3a2a1c },
      { cloth: 0x4a6a5a, hair: 0x2a1a10, hairStyle: "short", pants: 0x2a3228 },
      { cloth: 0x7a4060, hair: 0x5a3a20, hairStyle: "long", pants: 0x3a2430 },
      { cloth: 0x4a5a78, hair: 0x3a2414, hairStyle: "short", pants: 0x2a2a32 },
      { cloth: 0x6a5038, hair: 0x4a3018, apron: true, pants: 0x3a2a1c },
      { cloth: 0x3f6a4a, hair: 0x2a1a10, hat: 0x2f5230, pants: 0x2a3228 },
      { cloth: 0x8a5a48, hair: 0x5a3a20, hairStyle: "long", pants: 0x3a2a1c }
    ];
    const villagers = [];
    looks.forEach((look, i) => {
      const person = makePerson({ ...look, scale: 0.94 + (i % 3) * 0.04 });
      const ang = (i / looks.length) * Math.PI * 1.45 - 0.45;
      person.position.set(Math.cos(ang) * 3.1, 0, Math.sin(ang) * 2.0 - 37.2);
      person.rotation.y = Math.PI;
      group.add(person);
      villagers.push(person);
    });

    const elder = makePerson({
      cloth: 0x5a4a68,
      hair: 0xd8d0c4,
      beard: true,
      mood: "stern",
      scale: 1.1,
      pants: 0x3a3040
    });
    elder.position.set(0.2, 0, -39.6);
    elder.rotation.y = Math.PI;
    elder.visible = false;
    group.add(elder);

    const boy = makePerson({
      cloth: 0x4a7aaa,
      hair: 0x4a3018,
      hairStyle: "short",
      scale: 0.7,
      skin: 0xd8aa80,
      pants: 0x3a4a38
    });
    boy.visible = false;
    group.add(boy);

    return { group, villagers, elder, boy };
  }

  function updateCrowd(village, time, lookZ) {
    village.villagers.forEach((person, i) => {
      person.position.y = Math.abs(Math.sin(time * 2.5 + i)) * 0.03;
      const sway = Math.sin(time * 2.1 + i) * 0.1;
      person.userData.leftArm.rotation.x = -0.15 + sway;
      person.userData.rightArm.rotation.x = -0.15 - sway;
      person.userData.body.position.y = Math.sin(time * 2.8 + i) * 0.012;
      if (lookZ != null) {
        person.lookAt(0.2, 0.85, lookZ);
        person.userData.leftArm.rotation.z = 0.45;
        person.userData.rightArm.rotation.z = -0.45;
      } else {
        person.userData.leftArm.rotation.z = 0.08;
        person.userData.rightArm.rotation.z = -0.08;
      }
    });
  }

  window.SlimeBattleVillage = { createVillage, updateCrowd };
})();
