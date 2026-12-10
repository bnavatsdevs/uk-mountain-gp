window.UKTerrain = (function () {
  const STAGES = [
    {
      name: 'MUSSOORIE VALLEY',
      skyTop: 0x0284c7,
      skyBottom: 0xbae6fd,
      fogColor: 0xbae6fd,
      fogDensity: 0.00065,
      sunColor: 0xfffbeb,
      sunIntensity: 1.55,
      ambientIntensity: 0.95,
      hillGreen: [0.16, 0.52, 0.24],
      valleyGreen: [0.09, 0.36, 0.18],
      rivals: 2,
      seedScale: 1.0,
      climbFactor: 0.14
    },
    {
      name: 'RISHIKESH GORGE',
      skyTop: 0x0ea5e9,
      skyBottom: 0xd1fae5,
      fogColor: 0xa7f3d0,
      fogDensity: 0.0007,
      sunColor: 0xffffff,
      sunIntensity: 1.5,
      ambientIntensity: 0.9,
      hillGreen: [0.13, 0.48, 0.28],
      valleyGreen: [0.06, 0.42, 0.45],
      rivals: 3,
      seedScale: 1.25,
      climbFactor: 0.11
    },
    {
      name: 'DHANAULTI PEAKS',
      skyTop: 0x2563eb,
      skyBottom: 0xfef08a,
      fogColor: 0xfef3c7,
      fogDensity: 0.00075,
      sunColor: 0xffedd5,
      sunIntensity: 1.6,
      ambientIntensity: 0.92,
      hillGreen: [0.20, 0.46, 0.20],
      valleyGreen: [0.12, 0.34, 0.16],
      rivals: 4,
      seedScale: 1.5,
      climbFactor: 0.19
    }
  ];

  function createSkyDome(topHex, bottomHex) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#' + topHex.toString(16).padStart(6, '0'));
    grad.addColorStop(0.65, '#' + bottomHex.toString(16).padStart(6, '0'));
    grad.addColorStop(1, '#ffffff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);

    const tex = new THREE.CanvasTexture(c);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(950, 24, 16),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
    );
    return dome;
  }

  function createAsphaltTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#1e2430';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 16000; i++) {
      const v = 26 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }

    // Vibrant yellow shoulder borders & crisp white center lane markings
    ctx.fillStyle = '#facc15';
    ctx.fillRect(16, 0, 10, 512);
    ctx.fillRect(486, 0, 10, 512);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(251, 24, 10, 190);
    ctx.fillRect(251, 280, 10, 190);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 240);
    tex.anisotropy = 8;
    return tex;
  }

  function buildPahadiDhaba(x, y, z, yaw) {
    const g = new THREE.Group();
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(7.5, 3.6, 5.2),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 })
    );
    wall.position.y = 1.8;

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(5.6, 2.2, 4),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 })
    );
    roof.position.y = 4.6;
    roof.rotation.y = Math.PI / 4;

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.85, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x064e3b })
    );
    sign.position.set(0, 3.3, 2.7);

    g.add(wall, roof, sign);
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    return g;
  }

  function buildStage(scene, stageIndex) {
    const cfg = STAGES[stageIndex] || STAGES[0];
    while (scene.children.length > 0) {
      scene.remove(scene.children[0]);
    }

    scene.add(createSkyDome(cfg.skyTop, cfg.skyBottom));
    scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x15803d, cfg.ambientIntensity);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(cfg.sunColor, cfg.sunIntensity);
    sun.position.set(140, 260, -160);
    sun.castShadow = true;
    scene.add(sun);

    // Distant Snow-Capped Himalayan Peaks
    const peakMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
    const peakBaseMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
    for (let p = 0; p < 14; p++) {
      const peakGroup = new THREE.Group();
      const base = new THREE.Mesh(new THREE.ConeGeometry(95 + (p % 4) * 25, 190, 6), peakBaseMat);
      const snowCap = new THREE.Mesh(new THREE.ConeGeometry(46 + (p % 4) * 12, 92, 6), peakMat);
      snowCap.position.y = 50;
      peakGroup.add(base, snowCap);
      peakGroup.position.set(-420 + p * 85, 140, -1800 - (p % 3) * 260);
      scene.add(peakGroup);
    }

    const points = [];
    const totalSegments = 48;
    const stepZ = -48;
    for (let i = 0; i <= totalSegments; i++) {
      const z = i * stepZ;
      const hairpin = Math.sin(i * 0.38 * cfg.seedScale) * 82 + Math.cos(i * 0.18) * 50;
      const climb = i * 48 * cfg.climbFactor + Math.sin(i * 0.22) * 5;
      points.push(new THREE.Vector3(hairpin, climb, z));
    }

    const curve = new THREE.CatmullRomCurve3(points);
    const roadHalfWidth = 10.2;
    const divisions = 650;

    const roadVerts = [];
    const roadUvs = [];
    const roadIndices = [];
    const cliffVerts = [];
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
      roadUvs.push(0, t * 220);
      roadUvs.push(1, t * 220);

      const terraceMid = leftEdge.clone().addScaledVector(right, -22).add(new THREE.Vector3(0, 14, 0));
      const highRidge = leftEdge.clone().addScaledVector(right, -85).add(new THREE.Vector3(0, 64 + Math.sin(i * 0.16) * 16, 0));
      const valleySlope = rightEdge.clone().addScaledVector(right, 95).add(new THREE.Vector3(0, -72, 0));

      cliffVerts.push(highRidge.x, highRidge.y, highRidge.z);
      cliffVerts.push(terraceMid.x, terraceMid.y, terraceMid.z);
      cliffVerts.push(leftEdge.x, leftEdge.y - 0.15, leftEdge.z);
      cliffVerts.push(rightEdge.x, rightEdge.y - 0.15, rightEdge.z);
      cliffVerts.push(valleySlope.x, valleySlope.y, valleySlope.z);

      const hg = cfg.hillGreen;
      const vg = cfg.valleyGreen;
      cliffColors.push(
        hg[0], hg[1] + 0.08, hg[2],
        hg[0] + 0.06, hg[1] + 0.12, hg[2],
        0.38, 0.36, 0.32,
        0.36, 0.35, 0.31,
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

    const roadMesh = new THREE.Mesh(
      roadGeo,
      new THREE.MeshStandardMaterial({ map: createAsphaltTexture(), roughness: 0.48, metalness: 0.15 })
    );
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    const cliffGeo = new THREE.BufferGeometry();
    cliffGeo.setAttribute('position', new THREE.Float32BufferAttribute(cliffVerts, 3));
    cliffGeo.setAttribute('color', new THREE.Float32BufferAttribute(cliffColors, 3));
    cliffGeo.setIndex(cliffIndices);
    cliffGeo.computeVertexNormals();

    scene.add(new THREE.Mesh(cliffGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })));

    // Roadside Details: Stone Parapet Blocks, Lush Deodar Trees, Pahadi Dhabas & Overhead Gantries
    const blockGeo = new THREE.BoxGeometry(0.65, 0.85, 1.4);
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });

    const trunkGeo = new THREE.CylinderGeometry(0.32, 0.55, 5.5, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c2d16, roughness: 0.9 });
    const foliageGeo = new THREE.ConeGeometry(2.9, 9.2, 8);
    const foliageMat1 = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
    const foliageMat2 = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.78 });

    for (let i = 4; i < divisions - 4; i += 3) {
      const t = i / divisions;
      const pt = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
      const yaw = Math.atan2(-tangent.x, -tangent.z);

      // Painted Himalayan Parapet Stones on valley edge
      const parapetPos = pt.clone().addScaledVector(right, roadHalfWidth + 0.45);
      const parapet = new THREE.Mesh(blockGeo, i % 6 === 0 ? whiteMat : blackMat);
      parapet.position.set(parapetPos.x, parapetPos.y + 0.42, parapetPos.z);
      parapet.rotation.y = yaw;
      scene.add(parapet);

      // Dense Deodar Trees on both slopes
      if (i % 6 === 0) {
        const treeLeft = pt.clone().addScaledVector(right, -roadHalfWidth - 5 - (i % 9));
        const t1 = new THREE.Group();
        const tr = new THREE.Mesh(trunkGeo, trunkMat);
        tr.position.y = 2.7;
        const c1 = new THREE.Mesh(foliageGeo, i % 12 === 0 ? foliageMat1 : foliageMat2);
        c1.position.y = 7.2;
        const c2 = new THREE.Mesh(foliageGeo, foliageMat2);
        c2.scale.setScalar(0.72);
        c2.position.y = 11.0;
        t1.add(tr, c1, c2);
        t1.position.set(treeLeft.x, treeLeft.y + 2.2, treeLeft.z);
        scene.add(t1);
      }

      // Roadside Pahadi Dhaba every 60 segments
      if (i % 60 === 0) {
        const dhabaPos = pt.clone().addScaledVector(right, -roadHalfWidth - 4.8);
        scene.add(buildPahadiDhaba(dhabaPos.x, dhabaPos.y + 0.5, dhabaPos.z, yaw + Math.PI / 2));
      }

      // Highway Overhead Gantry Sign every 150 segments
      if (i % 150 === 0) {
        const gantry = new THREE.Group();
        const gMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.6, roughness: 0.3 });
        const pL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 7.5, 0.7), gMat);
        pL.position.set(-roadHalfWidth, 3.75, 0);
        const pR = new THREE.Mesh(new THREE.BoxGeometry(0.7, 7.5, 0.7), gMat);
        pR.position.set(roadHalfWidth, 3.75, 0);
        const board = new THREE.Mesh(new THREE.BoxGeometry(roadHalfWidth * 2 + 1.4, 1.5, 0.5), gMat);
        board.position.set(0, 7.2, 0);
        gantry.add(pL, pR, board);
        gantry.position.copy(pt);
        gantry.rotation.y = yaw;
        scene.add(gantry);
      }
    }

    // Emerald Finish Arch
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
        
