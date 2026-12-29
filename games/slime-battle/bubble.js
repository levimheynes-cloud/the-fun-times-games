(() => {
  function heartShape() {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.28);
    shape.bezierCurveTo(0, 0.28, -0.08, 0.02, -0.32, 0.02);
    shape.bezierCurveTo(-0.62, 0.02, -0.62, 0.38, -0.62, 0.38);
    shape.bezierCurveTo(-0.62, 0.62, -0.32, 0.78, 0, 1.02);
    shape.bezierCurveTo(0.32, 0.78, 0.62, 0.62, 0.62, 0.38);
    shape.bezierCurveTo(0.62, 0.38, 0.62, 0.02, 0.32, 0.02);
    shape.bezierCurveTo(0.08, 0.02, 0, 0.28, 0, 0.28);
    return shape;
  }

  function createBubble() {
    const group = new THREE.Group();
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 32, 24),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.04,
        metalness: 0,
        transmission: 0.95,
        thickness: 0.35,
        ior: 1.2,
        transparent: true,
        opacity: 0.55,
        clearcoat: 1,
        iridescence: 0.7,
        iridescenceIOR: 1.3,
        envMapIntensity: 1.4
      })
    );
    group.add(shell);

    const heart = new THREE.Mesh(
      new THREE.ExtrudeGeometry(heartShape(), {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.03,
        bevelSegments: 3
      }),
      new THREE.MeshPhysicalMaterial({
        color: 0xff5d7a,
        roughness: 0.28,
        metalness: 0.05,
        clearcoat: 0.7,
        emissive: 0x661022,
        emissiveIntensity: 0.18
      })
    );
    heart.scale.setScalar(0.28);
    heart.rotation.z = Math.PI;
    heart.position.set(0, 0.12, -0.04);
    group.add(heart);

    const shine = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
    );
    shine.position.set(-0.16, 0.18, 0.32);
    group.add(shine);

    const bang = makeBang();
    bang.visible = false;
    group.add(bang);

    group.scale.setScalar(1.25 * (window.SlimeBattleSlime ? SlimeBattleSlime.SIZE : 0.55));
    group.userData.heart = heart;
    group.userData.bang = bang;
    group.userData.alerted = false;
    return group;
  }

  function makeBang() {
    const bang = new THREE.Group();
    const markMat = new THREE.MeshPhysicalMaterial({
      color: 0xffd24a,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.7,
      emissive: 0x8a5a00,
      emissiveIntensity: 0.22
    });
    const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 12), markMat);
    stem.position.y = 0.08;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), markMat);
    dot.position.y = -0.16;
    bang.add(stem, dot);
    bang.userData.stem = stem;
    bang.userData.dot = dot;
    return bang;
  }

  function alertBubble(bubble) {
    if (bubble.userData.alerted) return;
    bubble.userData.alerted = true;
    bubble.userData.heart.visible = false;
    bubble.userData.bang.visible = true;
  }

  function hideBubble(bubble) {
    bubble.visible = false;
  }

  function showHeart(bubble) {
    bubble.visible = true;
    bubble.userData.alerted = false;
    bubble.userData.heart.visible = true;
    bubble.userData.bang.visible = false;
  }

  function updateBubble(bubble, slime, time) {
    bubble.position.set(
      slime.position.x + 0.85 * SlimeBattleSlime.SIZE + Math.sin(time * 1.4) * 0.08,
      slime.position.y + 1.05 * SlimeBattleSlime.SIZE + Math.sin(time * 2.1) * 0.1,
      slime.position.z + 0.35 * SlimeBattleSlime.SIZE
    );
    bubble.rotation.y = Math.sin(time * 0.8) * 0.25;
    const pulse = 1 + Math.sin(time * 3.2) * 0.06;
    bubble.userData.heart.scale.setScalar(0.28 * pulse);
    if (bubble.userData.alerted) {
      const pop = 1.08 + Math.sin(time * 8) * 0.06;
      bubble.userData.bang.scale.setScalar(pop);
    }
  }

  window.SlimeBattleBubble = { createBubble, updateBubble, alertBubble, hideBubble, showHeart };
})();
