(() => {
  function mat(color, roughness) {
    return new THREE.MeshStandardMaterial({ color, roughness: roughness ?? 0.62 });
  }

  function capsule(radius, length, color) {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 8, 16), mat(color));
    mesh.castShadow = true;
    return mesh;
  }

  function ball(radius, color, segs) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, segs || 18, segs || 14), mat(color));
    mesh.castShadow = true;
    return mesh;
  }

  function makeBow() {
    const bow = new THREE.Group();
    const wood = new THREE.Mesh(
      new THREE.TorusGeometry(0.3, 0.022, 8, 22, Math.PI * 1.15),
      mat(0x8a5428, 0.48)
    );
    wood.rotation.z = Math.PI * 0.42;
    wood.castShadow = true;
    const grip = capsule(0.028, 0.1, 0x4a2c16);
    grip.rotation.z = Math.PI / 2;
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.56, 6), mat(0xf4ead2, 0.35));
    string.position.x = -0.12;
    bow.add(wood, grip, string);
    bow.userData.string = string;
    return bow;
  }

  function makeQuiver() {
    const quiver = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.34, 10), mat(0x4a2e1a, 0.7));
    tube.castShadow = true;
    quiver.add(tube);
    for (let i = 0; i < 3; i += 1) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 6), mat(0xc8a46a, 0.45));
      shaft.position.set(-0.02 + i * 0.02, 0.22, -0.01 + (i % 2) * 0.02);
      const tip = ball(0.018, 0xb8b0a4, 8);
      tip.scale.set(0.7, 1.3, 0.7);
      tip.position.set(shaft.position.x, 0.38, shaft.position.z);
      quiver.add(shaft, tip);
    }
    quiver.position.set(-0.16, 0.78, -0.16);
    quiver.rotation.z = 0.25;
    quiver.rotation.x = 0.15;
    return quiver;
  }

  function makeArm(side) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.2, 0.9, 0);
    const shoulder = ball(0.072, 0x3f6a3a, 14);
    arm.add(shoulder);
    const upper = capsule(0.055, 0.2, 0x3f6a3a);
    upper.position.y = -0.15;
    arm.add(upper);
    const bracer = capsule(0.05, 0.08, 0x6a4324);
    bracer.position.y = -0.28;
    arm.add(bracer);
    const hand = ball(0.055, 0xd2a078, 12);
    hand.position.y = -0.36;
    arm.add(hand);
    return arm;
  }

  function makeLeg(side) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.085, 0.5, 0);
    const hip = ball(0.072, 0x3a2a1c, 14);
    leg.add(hip);
    const thigh = capsule(0.064, 0.24, 0x3d4a2c);
    thigh.position.y = -0.19;
    leg.add(thigh);
    const boot = ball(0.07, 0x2a1c12, 12);
    boot.scale.set(1, 0.58, 1.4);
    boot.position.set(0, -0.42, 0.035);
    leg.add(boot);
    return leg;
  }

  function makeFace(head) {
    [-1, 1].forEach((side) => {
      const eye = new THREE.Group();
      const white = ball(0.04, 0xf7f1e8, 12);
      white.scale.set(1, 1.18, 0.55);
      const pupil = ball(0.02, 0x1a120c, 10);
      pupil.position.z = 0.022;
      const shine = ball(0.008, 0xffffff, 8);
      shine.position.set(-side * 0.007, 0.01, 0.032);
      eye.add(white, pupil, shine);
      eye.position.set(side * 0.055, 0.02, 0.148);
      head.add(eye);

      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.048, 4, 8), mat(0x2a1a10, 0.5));
      brow.rotation.z = Math.PI / 2 + side * 0.32;
      brow.position.set(side * 0.055, 0.072, 0.15);
      head.add(brow);
    });

    const mouth = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.042, 4, 8), mat(0x6a3a28, 0.5));
    mouth.rotation.z = Math.PI / 2;
    mouth.position.set(0, -0.052, 0.152);
    head.add(mouth);

    const nose = ball(0.024, 0xc48a68, 10);
    nose.scale.set(0.8, 0.7, 1);
    nose.position.set(0, -0.008, 0.162);
    head.add(nose);
  }

  function createArcher() {
    const group = new THREE.Group();
    const body = new THREE.Group();

    const hips = capsule(0.145, 0.08, 0x3a2a1c);
    hips.rotation.z = Math.PI / 2;
    hips.position.y = 0.5;
    body.add(hips);

    const torso = capsule(0.168, 0.28, 0x3f6a3a);
    torso.position.y = 0.74;
    body.add(torso);

    const vest = capsule(0.15, 0.16, 0x6a4324);
    vest.position.set(0, 0.76, 0.04);
    vest.scale.set(1.02, 1, 0.72);
    body.add(vest);

    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.03, 10, 20), mat(0x4a2c16, 0.6));
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.54;
    belt.castShadow = true;
    body.add(belt);

    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 8, 18), mat(0x8a3030, 0.55));
    sash.rotation.x = Math.PI / 2;
    sash.rotation.z = 0.4;
    sash.position.y = 0.62;
    body.add(sash);

    const neck = capsule(0.052, 0.06, 0xd2a078);
    neck.position.y = 0.98;
    body.add(neck);

    const head = new THREE.Group();
    head.position.y = 1.12;
    const skull = ball(0.158, 0xd2a078, 22);
    head.add(skull);
    const bangs = ball(0.1, 0x2a1a10, 14);
    bangs.scale.set(1.15, 0.42, 0.7);
    bangs.position.set(0, 0.08, 0.08);
    head.add(bangs);
    makeFace(head);

    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mat(0x2f5230, 0.62)
    );
    hood.scale.set(1.12, 1.05, 1.18);
    hood.position.set(0, 0.04, -0.05);
    hood.rotation.x = -0.55;
    hood.castShadow = true;
    head.add(hood);
    const hoodBack = ball(0.13, 0x2f5230, 12);
    hoodBack.scale.set(1.15, 0.9, 1);
    hoodBack.position.set(0, -0.02, -0.14);
    head.add(hoodBack);
    const peak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 8), mat(0x274628, 0.6));
    peak.position.set(0, 0.16, -0.12);
    peak.rotation.x = -0.7;
    peak.castShadow = true;
    head.add(peak);
    const cowl = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 16), mat(0x274628, 0.6));
    cowl.rotation.x = Math.PI / 2;
    cowl.position.set(0, -0.12, -0.02);
    head.add(cowl);
    body.add(head);

    const cloak = capsule(0.2, 0.22, 0x2f5230);
    cloak.position.set(0, 0.7, -0.1);
    cloak.scale.set(1.05, 1, 0.55);
    body.add(cloak);

    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    const bow = makeBow();
    bow.position.set(-0.02, -0.36, 0.08);
    bow.rotation.y = 0.2;
    leftArm.add(bow);
    body.add(leftArm, rightArm);
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    body.add(leftLeg, rightLeg);
    body.add(makeQuiver());

    group.add(body);
    group.userData = { body, head, leftArm, rightArm, leftLeg, rightLeg, bow };
    group.scale.setScalar(1.18);
    group.visible = false;
    poseArcher(group, "ready", 0);
    return group;
  }

  function poseArcher(archer, pose, time) {
    const { body, head, leftArm, rightArm, leftLeg, rightLeg, bow } = archer.userData;
    const breathe = Math.sin(time * 2.4) * 0.015;
    body.position.y = breathe;
    head.rotation.y = Math.sin(time * 1.3) * 0.04;
    bow.userData.string.position.x = -0.12;
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;

    if (pose === "draw") {
      leftArm.rotation.set(-1.15, 0.15, 0.35);
      rightArm.rotation.set(-1.55, -0.35, -0.55);
      body.rotation.y = -0.18;
      head.rotation.x = -0.08;
      bow.userData.string.position.x = -0.2;
    } else if (pose === "down") {
      leftArm.rotation.set(-0.2, 0, 0.4);
      rightArm.rotation.set(-0.15, 0, -0.35);
      body.rotation.y = 0;
      head.rotation.x = 0.2;
    } else if (pose === "sit") {
      body.position.y = -0.28;
      leftArm.rotation.set(-0.35, 0.1, 0.45);
      rightArm.rotation.set(-0.25, -0.1, -0.4);
      leftLeg.rotation.x = 1.15;
      rightLeg.rotation.x = 1.15;
      body.rotation.y = 0;
      head.rotation.x = 0.12;
    } else {
      leftArm.rotation.set(-0.95, 0.1, 0.28);
      rightArm.rotation.set(-0.7, -0.15, -0.25);
      body.rotation.y = -0.08;
      head.rotation.x = -0.04;
    }
  }

  window.SlimeBattleArcher = { createArcher, poseArcher };
})();
