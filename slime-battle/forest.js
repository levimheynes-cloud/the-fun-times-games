(() => {
  function canvasTex(draw, repeatX, repeatY) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    draw(c.getContext("2d"));
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function floorTexture() {
    return canvasTex((g) => {
      g.fillStyle = "#2a3a22";
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 280; i += 1) {
        g.fillStyle = i % 3 === 0 ? "#3a5230" : i % 3 === 1 ? "#243820" : "#465a32";
        g.beginPath();
        g.ellipse(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 14, 3 + Math.random() * 8, Math.random(), 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 70; i += 1) {
        g.fillStyle = i % 2 ? "#5a3a1c" : "#6a4824";
        g.beginPath();
        g.ellipse(Math.random() * 256, Math.random() * 256, 3, 1.6, Math.random() * 3, 0, Math.PI * 2);
        g.fill();
      }
    }, 8, 8);
  }

  function pathTexture() {
    return canvasTex((g) => {
      g.fillStyle = "#6a5438";
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 90; i += 1) {
        g.fillStyle = i % 2 ? "#5c4630" : "#8a6a48";
        g.beginPath();
        g.ellipse(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 10, 5 + Math.random() * 6, Math.random(), 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 28; i += 1) {
        g.fillStyle = "#6e675c";
        g.beginPath();
        g.ellipse(20 + (i % 7) * 34, 16 + Math.floor(i / 7) * 58, 10, 7, 0.2, 0, Math.PI * 2);
        g.fill();
      }
    }, 2, 12);
  }

  function bark() {
    return new THREE.MeshStandardMaterial({ color: 0x3a2818, roughness: 0.95 });
  }

  function needle(color) {
    return new THREE.MeshStandardMaterial({ color, roughness: 0.88 });
  }

  function makePine(scale) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * scale, 0.18 * scale, 2.4 * scale, 7), bark());
    trunk.position.y = 1.2 * scale;
    trunk.castShadow = true;
    tree.add(trunk);
    const shades = [0x1a3c22, 0x24502c, 0x1e4626];
    [0, 1, 2, 3].forEach((i) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry((1.15 - i * 0.2) * scale, (1.15 - i * 0.08) * scale, 14),
        needle(shades[i % 3])
      );
      cone.position.y = (1.7 + i * 0.72) * scale;
      cone.castShadow = true;
      tree.add(cone);
    });
    return tree;
  }

  function makeOak(scale) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.3 * scale, 2.1 * scale, 7), bark());
    trunk.position.y = 1.05 * scale;
    trunk.castShadow = true;
    tree.add(trunk);
    const shades = [0x1e4020, 0x275028, 0x183818];
    [[0, 2.3, 0, 1.15], [0.45, 2.55, 0.15, 0.8], [-0.4, 2.5, -0.2, 0.85], [0.1, 3.05, 0.05, 0.7], [-0.15, 2.15, 0.4, 0.62]].forEach((bit, i) => {
      const crown = new THREE.Mesh(new THREE.SphereGeometry(bit[3] * scale, 16, 12), needle(shades[i % 3]));
      crown.scale.y = 0.78;
      crown.position.set(bit[0] * scale, bit[1] * scale, bit[2] * scale);
      crown.castShadow = true;
      tree.add(crown);
    });
    return tree;
  }

  function makeFern(scale) {
    const fern = new THREE.Group();
    for (let i = 0; i < 5; i += 1) {
      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(0.08 * scale, 0.55 * scale, 5),
        needle(0x2a5230)
      );
      blade.position.y = 0.22 * scale;
      blade.rotation.z = (i - 2) * 0.28;
      blade.rotation.y = i * 1.1;
      fern.add(blade);
    }
    return fern;
  }

  function makeLog(scale) {
    const log = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12 * scale, 0.14 * scale, 1.3 * scale, 7),
      bark()
    );
    log.rotation.z = Math.PI / 2;
    log.position.y = 0.12 * scale;
    log.castShadow = true;
    return log;
  }

  function createForest() {
    const group = new THREE.Group();

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.98 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    const path = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, 30),
      new THREE.MeshStandardMaterial({ map: pathTexture(), roughness: 0.94 })
    );
    path.rotation.x = -Math.PI / 2;
    path.position.y = 0.025;
    path.receiveShadow = true;
    group.add(path);

    for (let i = 0; i < 46; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -14 + (i % 23) * 1.25;
      const x = side * (2.55 + (i % 6) * 0.48 + (i % 3) * 0.18);
      const tree = i % 3 === 0 ? makeOak(1.05 + (i % 4) * 0.16) : makePine(1.0 + (i % 5) * 0.14);
      tree.position.set(x, 0, z);
      tree.rotation.y = i * 0.55;
      group.add(tree);
    }

    for (let i = 0; i < 18; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const fern = makeFern(0.9 + (i % 3) * 0.2);
      fern.position.set(side * (1.55 + (i % 2) * 0.2), 0, -12 + i * 1.4);
      group.add(fern);
    }

    [[-2.4, -6], [2.6, 3.5], [-2.8, 7], [2.3, -9]].forEach(([x, z], i) => {
      const log = makeLog(0.9 + (i % 2) * 0.2);
      log.position.set(x, 0, z);
      log.rotation.y = i * 0.8;
      group.add(log);
    });

    return group;
  }

  window.SlimeBattleForest = { createForest };
})();
