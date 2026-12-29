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
    }, 14, 22);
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

  function makeGrassClump() {
    const clump = new THREE.Group();
    const shades = [0x2f6a32, 0x3a7a38, 0x245828, 0x4a8a40];
    for (let i = 0; i < 6; i += 1) {
      const h = 0.22 + (i % 3) * 0.08;
      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(0.028, h, 4),
        needle(shades[i % shades.length])
      );
      blade.position.set((i - 2.5) * 0.035, h / 2, ((i % 2) - 0.5) * 0.05);
      blade.rotation.z = (i - 2.5) * 0.08;
      blade.castShadow = true;
      clump.add(blade);
    }
    return clump;
  }

  function makeGrassField() {
    const grass = [];
    for (let i = 0; i < 520; i += 1) {
      const x = ((i * 17) % 240) / 10 - 12;
      const z = 12 - ((i * 29) % 620) / 10;
      if (Math.abs(x) < 1.35) continue;
      if (Math.hypot(x, z + 36) < 12) continue;
      const clump = makeGrassClump();
      clump.position.set(x, 0, z);
      clump.userData.phase = i * 0.37;
      grass.push(clump);
    }
    return grass;
  }

  function makeBush(scale) {
    const bush = new THREE.Group();
    [[0, 0.28, 0, 0.32], [0.18, 0.22, 0.08, 0.22], [-0.16, 0.2, -0.06, 0.2]].forEach((bit, i) => {
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(bit[3] * scale, 10, 8),
        needle(i === 1 ? 0x2a6230 : 0x1f4e28)
      );
      leaf.position.set(bit[0] * scale, bit[1] * scale, bit[2] * scale);
      leaf.castShadow = true;
      bush.add(leaf);
    });
    return bush;
  }

  function makeHangVine(length) {
    const vine = new THREE.Group();
    const strand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.03, length, 5),
      needle(0x2f6a30)
    );
    strand.position.y = -length / 2;
    vine.add(strand);
    for (let i = 0; i < 3; i += 1) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), needle(0x3a7a38));
      leaf.scale.set(1.3, 0.45, 0.7);
      leaf.position.set((i % 2 ? 0.06 : -0.06), -0.35 - i * 0.28, 0);
      vine.add(leaf);
    }
    return vine;
  }

  function chaseX(z) {
    if (z > -3.2 || z < -26.4) return null;
    const u = (-26.4 - z) / 23.2;
    return 3.4 + Math.sin(u * Math.PI * 5) * 2.2;
  }

  function openGround(x, z) {
    if (Math.abs(x) < 2.25 && z < 13 && z > -34) return true;
    if (z > 1.2 && Math.abs(x) < 3.4) return true;
    if (Math.hypot(x, z + 36) < 12.2) return true;
    const spots = [[0, 0.5], [0, -7.2], [0, -12.1], [0, -19.2], [0, -26.2]];
    if (spots.some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 3.1)) return true;
    const route = chaseX(z);
    if (route != null && Math.abs(x - route) < 5.1) return true;
    const behind = chaseX(z + 5.4);
    return behind != null && Math.abs(x - behind) < 3.2;
  }

  function updateGrass(forest, player, moving, time) {
    const clumps = forest.userData.grass || [];
    clumps.forEach((clump) => {
      const dx = clump.position.x - player.position.x;
      const dz = clump.position.z - player.position.z;
      const dist = Math.hypot(dx, dz);
      const sway = Math.sin(time * 1.8 + clump.userData.phase) * 0.04;
      const push = moving && dist < 1.25 ? (1.25 - dist) * 0.7 : 0;
      clump.rotation.z = sway + dx * push;
      clump.rotation.x = -dz * push;
    });
  }

  function createForest() {
    const group = new THREE.Group();

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(56, 92),
      new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.98 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = -18;
    floor.receiveShadow = true;
    group.add(floor);

    const path = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, 56),
      new THREE.MeshStandardMaterial({ map: pathTexture(), roughness: 0.94 })
    );
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0.025, -13);
    path.receiveShadow = true;
    group.add(path);

    let planted = 0;
    for (let z = 13; z > -50; z -= 1.05) {
      for (let x = -13; x <= 13; x += 1.15) {
        const jx = x + Math.sin(z * 1.7 + x) * 0.28;
        const jz = z + Math.cos(x * 1.3 + z) * 0.24;
        if (openGround(jx, jz)) continue;
        const tree = planted % 3 === 0 ? makeOak(0.95 + (planted % 5) * 0.12) : makePine(0.92 + (planted % 6) * 0.1);
        tree.position.set(jx, 0, jz);
        tree.rotation.y = planted * 0.61;
        group.add(tree);
        if (planted % 2 === 0) {
          const bush = makeBush(0.8 + (planted % 3) * 0.15);
          bush.position.set(jx + 0.45, 0, jz - 0.3);
          group.add(bush);
        }
        if (planted % 4 === 0) {
          const hang = makeHangVine(1.3 + (planted % 3) * 0.25);
          hang.position.set(jx + 0.2, 2.6, jz);
          group.add(hang);
        }
        planted += 1;
      }
    }

    for (let i = 0; i < 36; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const fern = makeFern(0.95 + (i % 3) * 0.18);
      const z = 10 - i * 1.15;
      if (Math.hypot(side * 1.7, z + 36) < 12) continue;
      fern.position.set(side * 1.72, 0, z);
      group.add(fern);
    }

    [[-2.4, -6], [2.6, 3.5], [-2.8, 7], [2.3, -9]].forEach(([x, z], i) => {
      const log = makeLog(0.9 + (i % 2) * 0.2);
      log.position.set(x, 0, z);
      log.rotation.y = i * 0.8;
      group.add(log);
    });

    const grass = makeGrassField();
    grass.forEach((clump) => group.add(clump));
    group.userData.grass = grass;

    return group;
  }

  window.SlimeBattleForest = { createForest, updateGrass };
})();
