(() => {
  const EXPRESSIONS = {
    calm: { eye: 1, brow: 0.05, mouth: "smile", look: 0 },
    run: { eye: 0.92, brow: 0.22, mouth: "focus", look: 0.01 },
    shock: { eye: 1.35, brow: -0.45, mouth: "o", look: 0.02 },
    determined: { eye: 0.78, brow: 0.5, mouth: "grit", look: 0 },
    hurt: { eye: 0.28, brow: 0.3, mouth: "wince", look: -0.01 },
    dazed: { eye: 0.55, brow: -0.1, mouth: "o", look: 0.03 },
    relieved: { eye: 1.05, brow: -0.08, mouth: "smile", look: 0.01 }
  };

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

  function makeSword() {
    const sword = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.038, 0.72, 12), mat(0xd8b57a, 0.48));
    blade.position.y = 0.44;
    blade.castShadow = true;
    const tip = ball(0.03, 0xd8b57a, 12);
    tip.scale.set(0.9, 1.4, 0.7);
    tip.position.y = 0.8;
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.035, 12), mat(0x6a4a28, 0.55));
    guard.rotation.z = Math.PI / 2;
    guard.position.y = 0.08;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.16, 12), mat(0x4a3018, 0.65));
    sword.add(blade, tip, guard, grip);
    return sword;
  }

  function makeArm(side) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.2, 0.9, 0);
    const shoulder = ball(0.075, 0x6a8a48, 14);
    arm.add(shoulder);
    const upper = capsule(0.058, 0.22, 0x6a8a48);
    upper.position.y = -0.16;
    arm.add(upper);
    const hand = ball(0.058, 0xd2a078, 12);
    hand.position.y = -0.34;
    arm.add(hand);
    return arm;
  }

  function makeLeg(side) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.085, 0.5, 0);
    const hip = ball(0.075, 0x3a2a1c, 14);
    leg.add(hip);
    const thigh = capsule(0.068, 0.26, 0x3a2a1c);
    thigh.position.y = -0.2;
    leg.add(thigh);
    const foot = ball(0.072, 0x2a1c12, 12);
    foot.scale.set(1, 0.55, 1.35);
    foot.position.set(0, -0.42, 0.03);
    leg.add(foot);
    return leg;
  }

  function makeFace(head) {
    const eyes = [];
    const brows = [];
    [-1, 1].forEach((side) => {
      const eye = new THREE.Group();
      const white = ball(0.034, 0xf7f1e8, 10);
      white.scale.set(1, 1.15, 0.55);
      const pupil = ball(0.018, 0x1a120c, 10);
      pupil.position.z = 0.02;
      const shine = ball(0.007, 0xffffff, 8);
      shine.position.set(-side * 0.006, 0.008, 0.03);
      eye.add(white, pupil, shine);
      eye.position.set(side * 0.055, 0.02, 0.14);
      head.add(eye);
      eyes.push(eye);

      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.04, 4, 8), mat(0x3a2414, 0.5));
      brow.rotation.z = Math.PI / 2;
      brow.position.set(side * 0.055, 0.07, 0.145);
      head.add(brow);
      brows.push(brow);
    });

    const mouths = {
      smile: makeSmile(),
      focus: makeFocus(),
      o: makeO(),
      grit: makeGrit(),
      wince: makeWince()
    };
    Object.values(mouths).forEach((mouth) => {
      mouth.visible = false;
      head.add(mouth);
    });
    mouths.smile.visible = true;
    return { eyes, brows, mouths };
  }

  function makeSmile() {
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 14, Math.PI), mat(0x6a3a28, 0.5));
    smile.rotation.z = Math.PI;
    smile.position.set(0, -0.05, 0.145);
    return smile;
  }

  function makeFocus() {
    const focus = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.04, 4, 8), mat(0x6a3a28, 0.5));
    focus.rotation.z = Math.PI / 2;
    focus.position.set(0, -0.05, 0.148);
    return focus;
  }

  function makeO() {
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.01, 8, 14), mat(0x6a3a28, 0.5));
    mouth.position.set(0, -0.055, 0.148);
    return mouth;
  }

  function makeGrit() {
    const grit = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.055, 4, 8), mat(0xfff4ea, 0.4));
    bar.rotation.z = Math.PI / 2;
    grit.add(bar);
    grit.position.set(0, -0.05, 0.148);
    return grit;
  }

  function makeWince() {
    const wince = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 12, Math.PI), mat(0x6a3a28, 0.5));
    wince.position.set(0, -0.04, 0.145);
    return wince;
  }

  function createPlayer() {
    const group = new THREE.Group();
    const body = new THREE.Group();

    const hips = capsule(0.15, 0.08, 0x3a2a1c);
    hips.rotation.z = Math.PI / 2;
    hips.position.y = 0.5;
    body.add(hips);

    const torso = capsule(0.175, 0.3, 0x6a8a48);
    torso.position.y = 0.74;
    body.add(torso);

    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.032, 10, 20), mat(0x5a3a1c, 0.6));
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.54;
    belt.castShadow = true;
    body.add(belt);

    const neck = capsule(0.055, 0.06, 0xd2a078);
    neck.position.y = 0.98;
    body.add(neck);

    const head = new THREE.Group();
    head.position.y = 1.12;
    const skull = ball(0.165, 0xd2a078, 22);
    head.add(skull);
    const hair = ball(0.17, 0x3a2414, 16);
    hair.scale.set(1.02, 0.72, 1.02);
    hair.position.y = 0.08;
    head.add(hair);
    const face = makeFace(head);
    body.add(head);

    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    const sword = makeSword();
    sword.position.set(0.02, -0.36, 0.04);
    sword.rotation.x = -0.35;
    rightArm.add(sword);
    body.add(leftArm, rightArm);

    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    body.add(leftLeg, rightLeg);

    group.add(body);
    group.userData = {
      body,
      head,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      sword,
      face,
      expression: "calm",
      pose: {
        leftArmX: -0.15,
        rightArmX: -0.45,
        leftLegX: 0,
        rightLegX: 0,
        bodyX: 0.03,
        headY: 0,
        swordZ: 0.32
      }
    };
    group.rotation.y = Math.PI;
    group.scale.setScalar(1.2);
    return group;
  }

  function setExpression(player, name) {
    player.userData.expression = EXPRESSIONS[name] ? name : "calm";
  }

  function animateFace(player, time) {
    const spec = EXPRESSIONS[player.userData.expression] || EXPRESSIONS.calm;
    const blink = Math.sin(time * 1.9) > 0.965 ? 0.12 : 1;
    player.userData.face.eyes.forEach((eye, i) => {
      const side = i === 0 ? -1 : 1;
      eye.scale.set(1, spec.eye * blink, 1);
      eye.position.y = 0.02 + spec.look;
      eye.rotation.z = side * (player.userData.expression === "determined" ? -0.12 : 0);
    });
    player.userData.face.brows.forEach((brow, i) => {
      const side = i === 0 ? -1 : 1;
      brow.rotation.z = Math.PI / 2 + side * spec.brow;
      brow.position.y = 0.07 + (spec.brow < 0 ? 0.015 : 0);
    });
    Object.entries(player.userData.face.mouths).forEach(([name, mouth]) => {
      mouth.visible = name === spec.mouth;
    });
  }

  function aimPose(player, next) {
    const pose = player.userData.pose;
    Object.keys(next).forEach((key) => {
      pose[key] = next[key];
    });
  }

  function applyPose(player) {
    const parts = player.userData;
    const pose = parts.pose;
    const ease = 0.22;
    parts.leftArm.rotation.x += (pose.leftArmX - parts.leftArm.rotation.x) * ease;
    parts.rightArm.rotation.x += (pose.rightArmX - parts.rightArm.rotation.x) * ease;
    parts.leftLeg.rotation.x += (pose.leftLegX - parts.leftLeg.rotation.x) * ease;
    parts.rightLeg.rotation.x += (pose.rightLegX - parts.rightLeg.rotation.x) * ease;
    parts.body.rotation.x += (pose.bodyX - parts.body.rotation.x) * ease;
    parts.head.rotation.y += (pose.headY - parts.head.rotation.y) * ease;
    parts.sword.rotation.z += (pose.swordZ - parts.sword.rotation.z) * ease;
  }

  function updatePlayer(player, time, slime) {
    const start = 0.7;
    const duration = 2.4;
    const fromZ = 5.1;
    const toZ = slime.position.z + 1.7;
    const t = Math.max(0, Math.min(1, (time - start) / duration));
    const eased = t * t * (3 - 2 * t);
    const running = t > 0 && t < 1;
    const stride = running ? Math.sin(time * 10.5) : Math.sin(time * 2.2) * 0.08;

    player.position.set(
      slime.position.x * 0.15 + 0.28,
      running ? (Math.sin(time * 10.5) * 0.5 + 0.5) * 0.045 : 0,
      fromZ + (toZ - fromZ) * eased
    );
    player.rotation.y = Math.PI;
    player.rotation.x = 0;
    player.rotation.z = 0;

    setExpression(player, running ? "run" : t >= 1 ? "shock" : "calm");
    aimPose(player, {
      leftLegX: stride * 0.62,
      rightLegX: -stride * 0.62,
      leftArmX: -stride * 0.48,
      rightArmX: running ? -0.8 + stride * 0.16 : -0.5,
      bodyX: running ? 0.1 : 0.03,
      headY: running ? 0 : 0.08,
      swordZ: running ? 0.12 : 0.32
    });
    player.userData.body.position.y = running ? Math.sin(time * 21) * 0.012 : 0;
    applyPose(player);
    animateFace(player, time);
    return t >= 1;
  }

  function posePlayer(player, pose, time) {
    const stride = Math.sin(time * 11);
    const punch = Math.sin(time * 16);
    player.rotation.z = 0;
    if (pose !== "down") player.rotation.x = 0;
    player.userData.body.position.y = 0;

    if (pose === "draw") {
      setExpression(player, "shock");
      aimPose(player, { rightArmX: -2.15, leftArmX: -0.55, leftLegX: 0.12, rightLegX: -0.18, bodyX: -0.08, headY: 0, swordZ: 0.05 });
    } else if (pose === "run") {
      setExpression(player, "determined");
      player.position.y = (Math.sin(time * 11) * 0.5 + 0.5) * 0.05;
      aimPose(player, { leftLegX: stride * 0.7, rightLegX: -stride * 0.7, leftArmX: -stride * 0.5, rightArmX: -1.15 + stride * 0.15, bodyX: 0.16, headY: 0, swordZ: 0.2 });
    } else if (pose === "feed") {
      setExpression(player, "relieved");
      aimPose(player, { rightArmX: -1.35, leftArmX: -0.9, leftLegX: 0.08, rightLegX: -0.08, bodyX: 0.12, headY: -0.25, swordZ: 0.7 });
    } else if (pose === "swing") {
      setExpression(player, "determined");
      aimPose(player, { rightArmX: -2.35, leftArmX: -0.35, leftLegX: 0.28, rightLegX: -0.22, bodyX: 0.22, headY: -0.08, swordZ: -0.55 });
    } else if (pose === "punch") {
      setExpression(player, punch > 0 ? "determined" : "hurt");
      aimPose(player, {
        leftLegX: 0.25,
        rightLegX: -0.2,
        leftArmX: punch > 0 ? -1.7 : -0.4,
        rightArmX: punch > 0 ? -0.5 : -1.8,
        bodyX: 0.18 + punch * 0.08,
        headY: punch * 0.08,
        swordZ: 0.4
      });
    } else if (pose === "down") {
      setExpression(player, "hurt");
      aimPose(player, { leftArmX: -0.7, rightArmX: 0.35, leftLegX: 0.2, rightLegX: -0.15, bodyX: 0, headY: 0.2, swordZ: 0.8 });
    } else if (pose === "look") {
      setExpression(player, "dazed");
      aimPose(player, { rightArmX: -0.35, leftArmX: -0.15, leftLegX: 0, rightLegX: 0, bodyX: 0.04, headY: 0.55, swordZ: 0.5 });
    } else if (pose === "sit") {
      setExpression(player, "relieved");
      aimPose(player, { rightArmX: -0.2, leftArmX: -0.1, leftLegX: 0.55, rightLegX: 0.5, bodyX: 0.08, headY: -0.35, swordZ: 0.55 });
    } else {
      setExpression(player, "calm");
      aimPose(player, { leftArmX: -0.15, rightArmX: -0.45, leftLegX: 0, rightLegX: 0, bodyX: 0.03, headY: 0, swordZ: 0.32 });
    }
    applyPose(player);
    animateFace(player, time);
  }

  function giveBow(player) {
    player.userData.sword.visible = false;
    if (!player.userData.bow) {
      const bow = new THREE.Group();
      const wood = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.022, 8, 20, Math.PI * 1.15),
        mat(0x8a5428, 0.48)
      );
      wood.rotation.z = Math.PI * 0.42;
      wood.castShadow = true;
      const string = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.52, 6), mat(0xf4ead2, 0.35));
      string.position.x = -0.11;
      bow.add(wood, string);
      bow.position.set(0.02, -0.36, 0.06);
      bow.rotation.y = 0.25;
      player.userData.rightArm.add(bow);
      player.userData.bow = bow;
    }
    player.userData.bow.visible = true;
  }

  function storeBow(player) {
    if (player.userData.bow) player.userData.bow.visible = false;
    if (player.userData.sword) player.userData.sword.visible = true;
  }

  window.SlimeBattlePlayer = { createPlayer, updatePlayer, posePlayer, setExpression, giveBow, storeBow };
})();
