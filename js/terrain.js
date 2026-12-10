window.UKTerrain = (function () {
  const STAGES = [
    {
      name: 'MUSSOORIE GHAT',
      skyTop: 0x3b82f6,
      skyBottom: 0xdbeafe,
      fogColor: 0xcbd5e1,
      fogDensity: 0.0014,
      sunColor: 0xfff7ed,
      sunIntensity: 1.35,
      ambientIntensity: 0.75,
      rivals: 2,
      seedScale: 1.0,
      climbFactor: 0.16
    },
    {
      name: 'RISHIKESH NIGHT',
      skyTop: 0x090d16,
      skyBottom: 0x1e293b,
      fogColor: 0x0f172a,
      fogDensity: 0.0022,
      sunColor: 0x93c5fd,
      sunIntensity: 0.45,
      ambientIntensity: 0.35,
      rivals: 3,
      seedScale: 1.35,
      climbFactor: 0.12
    },
    {
      name: 'DHANAULTI RIDGE',
      skyTop: 0xea580c,
      skyBottom: 0xfef3c7,
      fogColor: 0xfde68a,
      fogDensity: 0.0016,
      sunColor: 0xffedd5,
      sunIntensity: 1.25,
      ambientIntensity: 0.65,
      rivals: 4,
      seedScale: 1.65,
      climbFactor: 0.22
    }
  ];

  function createAsphaltTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#23262d';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 14000; i++) {
      const v = 28 + Math.floor(Math.random() * 26);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }

    // Yellow outer mountain highway lines
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(18, 0, 8, 512);
    ctx.fillRect(486, 0, 8, 512);

    // White center dashed divider
    ctx.fillStyle = '#f4f2ee';
    ctx.fillRect(252, 30, 8, 180);
    ctx.fillRect(252, 290, 8, 180);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 240);
    tex.anisotropy = 8;
    return tex;
  }

  function buildStage(scene, stageIndex) {
    const cfg = STAGES[stageIndex] || STAGES[0];
    while (scene.children.length > 0) {
      scene.remove(scene.children[0]);
    }

    scene.background = new THREE.Color(cfg.skyBottom);
    scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);

    const hemi = new THREE.HemisphereLight(cfg.skyTop, 0x1e293b, cfg.ambientIntensity);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(cfg.sunColor, cfg.sunIntensity);
    sun.position.set(120, 220, -140);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    scene.add(sun);

    // Generate authentic Himalayan hairpin spline
    const points = [];
    const totalSegments = 48;
    const stepZ = -48;
    for (let i = 0; i <= totalSegments; i++) {
      const z = i * stepZ;
      const hairpin = Math.sin(i * 0.42 * cfg.seedScale) * 85 + Math.cos(i * 0.19) * 55;
      const climb = i * 48 * cfg.climbFactor + Math.sin(i * 0.25) * 6;
      points.push(new THREE.Vector3(hairpin, climb, z));
    }

    const curve = new THREE.CatmullRomCurve3(points);
    const roadHalfWidth = 9.5;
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

      // Mountain wall on left, deep valley drop on right
      const highRidge = leftEdge.clone().addScaledVector(right, -65).add(new THREE.Vector3(0, 48 + Math.sin(i * 0.2) * 14, 0));
      const valleyFloor = rightEdge.clone().addScaledVector(right, 85).add(new THREE.Vector3(0, -68, 0));

      cliffVerts.push(highRidge.x, highRidge.y, highRidge.z);
      cliffVerts.push(leftEdge.x, leftEdge.y - 0.15, leftEdge.z);
      cliffVerts.push(rightEdge.x, rightEdge.y - 0.15, rightEdge.z);
      cliffVerts.push(valleyFloor.x, valleyFloor.y, valleyFloor.z);

      cliffColors.push(0.24, 0.32, 0.22, 0.34, 0.33, 0.30, 0.30, 0.31, 0.28, 0.14, 0.24, 0.16);

      if (i < divisions) {
        const rBase = i * 2;
        roadIndices.push(rBase, rBase + 1, rBase + 2);
        roadIndices.push(rBase + 1, rBase + 3, rBase + 2);

        const cBase = i * 4;
        cliffIndices.push(cBase, cBase + 1, cBase + 4, cBase + 1, cBase + 5, cBase + 4);
        cliffIndices.push(cBase + 2, cBase + 3, cBase + 6, cBase + 3, cBase + 7, cBase + 6);
      }
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadVerts, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
    roadGeo.setIndex(roadIndices);
    roadGeo.computeVertexNormals();

    const roadMat = new THREE.MeshStandardMaterial({
      map: createAsphaltTexture(),
      roughness: 0.58,
      metalness: 0.12
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    const cliffGeo = new THREE.BufferGeometry();
    cliffGeo.setAttribute('position', new THREE.Float32BufferAttribute(cliffVerts, 3));
    cliffGeo.setAttribute('color', new THREE.Float32BufferAttribute(cliffColors, 3));
    cliffGeo.setIndex(cliffIndices);
    cliffGeo.computeVertexNormals();

    const cliffMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02
    });
    scene.add(new THREE.Mesh(cliffGeo, cliffMat));

    // Steel crash guardrails & Himalayan pine trees along track
    const postGeo = new THREE.BoxGeometry(0.22, 1.0, 0.22);
    const railGeo = new THREE.BoxGeometry(0.14, 0.32, 8.2);
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.75, roughness: 0.28 });

    const trunkGeo = new THREE.CylinderGeometry(0.35, 0.55, 5, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
    const foliageGeo = new THREE.ConeGeometry(2.6, 8.5, 7);
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.85 });

    for (let i = 4; i < divisions - 4; i += 4) {
      const t = i / divisions;
      const pt = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
      const yaw = Math.atan2(-tangent.x, -tangent.z);

      // Valley side guardrail
      const railPos = pt.clone().addScaledVector(right, roadHalfWidth + 0.35);
      const post = new THREE.Mesh(postGeo, steelMat);
      post.position.set(railPos.x, railPos.y + 0.45, railPos.z);
      const rail = new THREE.Mesh(railGeo, steelMat);
      rail.position.set(railPos.x, railPos.y + 0.72, railPos.z);
      rail.rotation.y = yaw;
      scene.add(post, rail);

      // Pine tree on mountain slope
      if (i % 8 === 0) {
        const treePos = pt.clone().addScaledVector(right, -roadHalfWidth - 6 - (i % 12));
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 2.5;
        const cone1 = new THREE.Mesh(foliageGeo, foliageMat);
        cone1.position.y = 6.8;
        const cone2 = new THREE.Mesh(foliageGeo, foliageMat);
        cone2.scale.setScalar(0.75);
        cone2.position.y = 10.2;
        tree.add(trunk, cone1, cone2);
        tree.position.set(treePos.x, treePos.y + 2, treePos.z);
        scene.add(tree);
      }
    }

    // Finish Archway
    const finishPt = curve.getPointAt(0.985);
    const finishTan = curve.getTangentAt(0.985).normalize();
    const archGroup = new THREE.Group();
    const pillarGeo = new THREE.BoxGeometry(1.1, 9, 1.1);
    const bannerGeo = new THREE.BoxGeometry(roadHalfWidth * 2 + 2, 1.8, 1.2);
    const archMat = new THREE.MeshStandardMaterial({ color: 0xff5500, roughness: 0.3, metalness: 0.4 });
    const pLeft = new THREE.Mesh(pillarGeo, archMat);
    pLeft.position.set(-roadHalfWidth, 4.5, 0);
    const pRight = new THREE.Mesh(pillarGeo, archMat);
    pRight.position.set(roadHalfWidth, 4.5, 0);
    const topBar = new THREE.Mesh(bannerGeo, archMat);
    topBar.position.set(0, 8.6, 0);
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
                          
