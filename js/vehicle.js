window.UKVehicle = (function () {
  function buildProceduralGTCar(primaryColor) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: primaryColor || 0xff5500,
      metalness: 0.72,
      roughness: 0.22
    });
    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      metalness: 0.4,
      roughness: 0.5
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x090d16,
      metalness: 0.9,
      roughness: 0.1
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.56, 4.45), bodyMat);
    chassis.position.y = 0.58;
    chassis.castShadow = true;

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.52, 2.15), glassMat);
    cabin.position.set(0, 1.04, -0.15);

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.12, 0.55), carbonMat);
    splitter.position.set(0, 0.34, -2.15);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.1, 0.42), carbonMat);
    wing.position.set(0, 1.18, 2.02);

    // Headlights & Tail-lights
    const headMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.08), headMat);
    hlL.position.set(-0.68, 0.62, -2.23);
    const hlR = hlL.clone();
    hlR.position.x = 0.68;

    const tlBar = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.12, 0.08), tailMat);
    tlBar.position.set(0, 0.72, 2.23);

    group.add(chassis, cabin, splitter, wing, hlL, hlR, tlBar);

    const wheels = [];
    const tireGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.3, 18);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.85 });
    const wheelOffsets = [
      [-1.02, 0.38, -1.35],
      [1.02, 0.38, -1.35],
      [-1.02, 0.38, 1.38],
      [1.02, 0.38, 1.38]
    ];
    wheelOffsets.forEach(function (pos) {
      const w = new THREE.Mesh(tireGeo, tireMat);
      w.position.set(pos[0], pos[1], pos[2]);
      group.add(w);
      wheels.push(w);
    });

    group.userData.wheels = wheels;
    return group;
  }

  function buildProceduralSuperbike(primaryColor) {
    const group = new THREE.Group();
    const fairingMat = new THREE.MeshStandardMaterial({
      color: primaryColor || 0xff5500,
      metalness: 0.75,
      roughness: 0.2
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.6, roughness: 0.4 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.64, 1.85), fairingMat);
    body.position.set(0, 0.68, 0);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.36, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.9, roughness: 0.1 })
    );
    visor.position.set(0, 1.04, -0.58);
    visor.rotation.x = -0.35;

    const rider = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.72, 0.65), frameMat);
    rider.position.set(0, 1.15, 0.12);
    rider.rotation.x = 0.45;

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), fairingMat);
    helmet.position.set(0, 1.52, -0.18);

    const tailLight = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.1, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    tailLight.position.set(0, 0.85, 0.94);

    group.add(body, visor, rider, helmet, tailLight);

    const wheels = [];
    const tireGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.22, 18);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.85 });
    [
      [0, 0.36, -0.88],
      [0, 0.36, 0.88]
    ].forEach(function (pos) {
      const w = new THREE.Mesh(tireGeo, tireMat);
      w.position.set(pos[0], pos[1], pos[2]);
      group.add(w);
      wheels.push(w);
    });

    group.userData.wheels = wheels;
    return group;
  }

  function createVehicleMesh(type, color, onReady) {
    const holder = new THREE.Group();
    const fallback = type === 'bike' ? buildProceduralSuperbike(color) : buildProceduralGTCar(color);
    holder.add(fallback);

    // Automatically loads real GLB model if placed inside assets/car.glb or assets/bike.glb
    if (THREE.GLTFLoader) {
      const loader = new THREE.GLTFLoader();
      const url = type === 'bike' ? 'assets/bike.glb' : 'assets/car.glb';
      loader.load(
        url,
        function (gltf) {
          holder.remove(fallback);
          const model = gltf.scene;
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          box.getSize(size);
          const targetLen = type === 'bike' ? 2.2 : 4.4;
          const scale = targetLen / Math.max(size.z, size.x, 0.1);
          model.scale.setScalar(scale);
          holder.add(model);
          if (onReady) onReady(holder);
        },
        undefined,
        function () {
          if (onReady) onReady(holder);
        }
      );
    }
    return holder;
  }

  // Procedural Web Audio Engine Synth
  function createEngineSound() {
    let ctx = null;
    let osc1 = null;
    let osc2 = null;
    let gainNode = null;
    let enabled = true;

    function init() {
      if (ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
      osc1 = ctx.createOscillator();
      osc2 = ctx.createOscillator();
      gainNode = ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.value = 55;
      osc2.frequency.value = 110;
      gainNode.gain.value = 0.0;

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc1.start();
      osc2.start();
    }

    function update(speedKmh, isBike, nitroActive) {
      if (!ctx || !enabled) {
        if (gainNode && ctx) gainNode.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
        return;
      }
      if (ctx.state === 'suspended') ctx.resume();
      const baseFreq = isBike ? 72 : 48;
      const pitch = baseFreq + (speedKmh % 52) * (isBike ? 2.4 : 1.75) + (nitroActive ? 35 : 0);
      osc1.frequency.setTargetAtTime(pitch, ctx.currentTime, 0.06);
      osc2.frequency.setTargetAtTime(pitch * 1.98, ctx.currentTime, 0.06);
      const vol = speedKmh > 2 ? 0.055 : 0.018;
      gainNode.gain.setTargetAtTime(vol, ctx.currentTime, 0.08);
    }

    function setEnabled(flag) {
      enabled = flag;
      if (!flag && gainNode && ctx) {
        gainNode.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      }
    }

    return { init: init, update: update, setEnabled: setEnabled };
  }

  return {
    createVehicleMesh: createVehicleMesh,
    createEngineSound: createEngineSound
  };
})();
