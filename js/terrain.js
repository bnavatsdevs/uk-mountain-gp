window.UKTerrain = (function () {
  const STAGES = [
    {
      name: 'MUSSOORIE VALLEY',
      skyColor: 0x38bdf8,
      fogColor: 0xbae6fd,
      fogDensity: 0.00055,
      sunColor: 0xfffbeb,
      sunIntensity: 1.5,
      ambientIntensity: 0.9,
      hillGreen: [0.14, 0.45, 0.20],
      valleyGreen: [0.08, 0.34, 0.16],
      rivals: 2,
      seedScale: 1.0,
      climbFactor: 0.12
    },
    {
      name: 'RISHIKESH GORGE',
      skyColor: 0x0ea5e9,
      fogColor: 0xa7f3d0,
      fogDensity: 0.0006,
      sunColor: 0xffffff,
      sunIntensity: 1.45,
      ambientIntensity: 0.88,
      hillGreen: [0.12, 0.44, 0.25],
      valleyGreen: [0.06, 0.40, 0.44],
      rivals: 3,
      seedScale: 1.25,
      climbFactor: 0.10
    },
    {
      name: 'DHANAULTI PEAKS',
      skyColor: 0xf59e0b,
      fogColor: 0xfde68a,
      fogDensity: 0.00065,
      sunColor: 0xffedd5,
      sunIntensity: 1.55,
      ambientIntensity: 0.85,
      hillGreen: [0.18, 0.42, 0.18],
      valleyGreen: [0.10, 0.30, 0.14],
      rivals: 4,
      seedScale: 1.5,
      climbFactor: 0.16
    }
  ];

  function createAsphaltTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#1f242d';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 18000; i++) {
      const v = 24 + Math.floor(Math.random() * 26);
      ctx.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }

    // Yellow outer highway stripes & crisp white dashed center
    ctx.fillStyle = '#facc15';
    ctx.fillRect(14, 0, 10, 512);
    ctx.fillRect(488, 0, 10, 512);

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(251, 20, 10, 185);
    ctx.fillRect(251, 276, 10, 185);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 260);
    tex.anisotropy = 8;
    return tex;
  }

  function createRockGrassTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2d5a27';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 4000; i++) {
      const pick = Math.random();
      ctx.fillStyle = pick < 0.5 ? '#1e4620' : pick < 0.85 ? '#3f6212' : '#57534e';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 4, 4);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(18, 120);
    return tex;
  }

  function buildStage(scene, stageIndex) {
    const cfg = STAGES[stageIndex] || STAGES[0];
    while (scene.children.length > 0) {
      scene.remove(scene.children[0]);
    }

    // Solid bright sky background that never clips to black
    scene.background = new THREE.Color(cfg.skyColor);
    scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x166534, cfg.ambientIntensity);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(cfg.sunColor, cfg.sunIntensity);
    sun.position.set(160, 280, -180);
    scene.add(sun);

    // Glowing Sun Disc + Soft Clouds in Sky
    const sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(28, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false })
    );
    sunDisc.position.set(220, 360, -1400);
    scene.add(sunDisc);

    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, fog: false });
    for (let cl = 0; cl < 18; cl++) {
      const cloud = new THREE.Mesh(new THREE.BoxGeometry(70 + (cl % 3) * 30, 12, 35), cloudMat);
      cloud.position.set(-450 + cl * 65, 230 + (cl % 4) * 25, -400 - cl * 130);
      scene.add(cloud);
    }

    // Himalayan Mountain Range Backdrop (moves with horizon feel)
    const peakMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
    const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
    for (let p = 0; p < 16; p++) {
      const mGroup = new THREE.Group();
      const base = new THREE.Mesh(new THREE.ConeGeometry(130 + (p % 4) * 30, 260, 7), ridgeMat);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(62 + (p % 4) * 14, 125, 7), peakMat);
      cap.position.y = 68;
      mGroup.add(base, cap);
      mGroup.position.set(-550 + p * 85, 190, -2450 - (p % 3) * 180);
      scene.add(mGroup);
    }

    // Mountain Highway Spline
    const points = [];
    const totalSegments = 48;
    const stepZ = -48;
    for (let i = 0; i <= totalSegments; i++) {
      const z = i * stepZ;
      const hairpin = Math.sin(i * 0.36 * cfg.seedScale) * 78 + Math.cos(i * 0.17) * 46;
      const climb = i * 48 * cfg.climbFactor + Math.sin(i * 0.22) * 4;
      points.push(new THREE.Vector3(hairpin, climb, z));
    }

    const curve = new THREE.CatmullRomCurve3(points);
    const roadHalfWidth = 10.4;
    const divisions = 650;

    const roadVerts = [];
    const roadUvs = [];
    const roadIndices = [];
    const cliffVerts = [];
    const cliffUvs = [];
    const cliffColors = [];
    const cliffIndices = [];

    for (let i = 0; i <= divisions; i++) {
      const t = i / divisions;
      const pt = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();

      const leftEdge = pt.clone().addScaledVector(right, -roadHalfWidth);
      const rightEdge = pt.clone().addScaledVector(right, roadHalfWidth);

      roadVerts.push(leftEdge.x, leftEdge.y, leftEdge.z);
      roadVerts.push(rightEdge.x, rightEdge.y, rightEdge.z);
      roadUvs.push(0, t * 240);
      roadUvs.push(1, t * 240);

      const rockWallTop = leftEdge.clone().addScaledVector(right, -6).add(new THREE.Vector3(0, 9, 0));
      const highRidge = leftEdge.clone().addScaledVector(right, -95).add(new THREE.Vector3(0, 72 + Math.sin(i * 0.18) * 18, 0));
      const valleyFloor = rightEdge.clone().addScaledVector(right, 110).add(new THREE.Vector3(0, -85, 0));

      cliffVerts.push(highRidge.x, highRidge.y, highRidge.z);
      cliffVerts.push(rockWallTop.x, rockWallTop.y, rockWallTop.z);
      cliffVerts.push(leftEdge.x, leftEdge.y - 0.15, leftEdge.z);
      cliffVerts.push(rightEdge.x, rightEdge.y - 0.15, rightEdge.z);
      cliffVerts.push(valleyFloor.x, valleyFloor.y, valleyFloor.z);

      cliffUvs.push(0, t * 80, 0.3, t * 80, 0.5, t * 80, 0.7, t * 80, 1, t * 80);

      const hg = cfg.hillGreen;
      const vg = cfg.valleyGreen;
      cliffColors.push(
        hg[0], hg[1], hg[2],
        0.42, 0.39, 0.35,
        0.35, 0.33, 0.30,
        0.35, 0.33, 0.30,
        vg[0], vg[1], vg[2]
      );

      if (i < divisions) {
        const rBase = i * 2;
        roadIndices.push(rBase, rBase + 1, rBase + 2, rBase + 1, rBase + 3, rBase + 2);

        const cBase = i * 5;
        cliffIndices.push(
          cBase, cBase + 1, cBase + 5, cBase + 1, cBase + 6, cBase + 5,
          cBase + 1, cBase + 2, cBase + 6, cBase + 2, cBase + 7, cBase + 6,
          cBase + 3, cBase + 4, cBase + 8, cBase + 4, cBase + 9, cBase + 8
        );
      }
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadVerts, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
    roadGeo.setIndex(roadIndices);
    roadGeo.computeVertexNormals();

    scene.add(
      new THREE.Mesh(
        roadGeo,
        new THREE.MeshStandardMaterial({ map: createAsphaltTexture(), roughness: 0.45, metalness: 0.12 })
      )
    );

    const cliffGeo = new THREE.BufferGeometry();
    cliffGeo.setAttribute('position', new THREE.Float32BufferAttribute(cliffVerts, 3));
    cliffGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cliffUvs, 2));
    cliffGeo.setAttribute('color', new THREE.Float32BufferAttribute(cliffColors, 3));
    cliffGeo.setIndex(cliffIndices);
    cliffGeo.computeVertexNormals();

    scene.add(
      new THREE.Mesh(
        cliffGeo,
        new THREE.MeshStandardMaterial({ map: createRockGrassTexture(), vertexColors: true, roughness: 0.88 })
      )
    );

    // 400+ Instanced Deodar / Pine Trees for Rich Himalayan Forest (High FPS)
    const treeCount = 360;
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.32, 0.55, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 }),
      treeCount
    );
    const crownInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(3.2, 11, 7),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 }),
      treeCount
    );

    const dummy = new THREE.Object3D();
    for (let idx = 0; idx < treeCount; idx++) {
      const t = (idx / treeCount) * 0.97 + 0.01;
      const pt = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();

      const onLeft = idx % 3 !== 0;
      const lateral = onLeft
        ? -roadHalfWidth - 8 - ((idx * 7) % 45)
        : roadHalfWidth + 6 + ((idx * 5) % 28);
      const yOffset = onLeft ? Math.abs(lateral) * 0.58 : -Math.abs(lateral) * 0.55;
      const scale = 0.8 + (idx % 5) * 0.18;

      const pos = pt.clone().addScaledVector(right, lateral);
      pos.y += yOffset;

      dummy.position.set(pos.x, pos.y + 3 * scale, pos.z);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(pos.x, pos.y + 8.5 * scale, pos.z);
      dummy.updateMatrix();
      crownInst.setMatrixAt(idx, dummy.matrix);
    }
    scene.add(trunkInst, crownInst);

    // Instanced Parapet Stones & Roadside Electric Poles
    const parapetCount = 210;
    const parapetInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.65, 0.9, 1.5),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }),
      parapetCount
    );
    for (let p = 0; p < parapetCount; p++) {
      const t = (p / parapetCount) * 0.98;
      const pt = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
      const pos = pt.clone().addScaledVector(right, roadHalfWidth + 0.45);
      dummy.position.set(pos.x, pos.y + 0.45, pos.z);
      dummy.rotation.set(0, Math.atan2(-tangent.x, -tangent.z), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      parapetInst.setMatrixAt(p, dummy.matrix);
    }
    scene.add(parapetInst);

    // Finish Archway
    const finishPt = curve.getPointAt(0.985);
    const finishTan = curve.getTangentAt(0.985).normalize();
    const archGroup = new THREE.Group();
    const archMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x065f46, roughness: 0.25 });
    const pLeft = new THREE.Mesh(new THREE.BoxGeometry(1.1, 9.5, 1.1), archMat);
    pLeft.position.set(-roadHalfWidth, 4.75, 0);
    const pRight = new THREE.Mesh(new THREE.BoxGeometry(1.1, 9.5, 1.1), archMat);
    pRight.position.set(roadHalfWidth, 4.75, 0);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(roadHalfWidth * 2 + 2.2, 2.0, 1.2), archMat);
    topBar.position.set(0, 9.0, 0);
    archGroup.add(pLeft, pRight, topBar);
    archGroup.position.copy(finishPt);
    archGroup.rotation.y = Math.atan2(-finishTan.x, -finishTan.z);
    scene.add(archGroup);

    return {
      curve: curve,
      roadHalfWidth: roadHalfWidth,
      config: cfg
    };
  }

  return {
    STAGES: STAGES,
    buildStage: buildStage
  };
})();
