window.UKVehicle = (function () {
  function buildSculptedSupercar(primaryColor) {
    const group = new THREE.Group();
    const paintMat = new THREE.MeshStandardMaterial({
      color: primaryColor || 0x00e5ff,
      metalness: 0.78,
      roughness: 0.18
    });
    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.5,
      roughness: 0.35
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x020617,
      metalness: 0.92,
      roughness: 0.08
    });

    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.48, 4.55), paintMat);
    mainBody.position.y = 0.54;

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.24, 1.65), paintMat);
    hood.position.set(0, 0.72, -1.35);
    hood.rotation.x = 0.12;

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.48, 2.05), glassMat);
    canopy.position.set(0, 0.98, -0.05);

    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 1.35), paintMat);
    roofCap.position.set(0, 1.22, 0.05);

    const rearDiffuser = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.24, 0.45), carbonMat);
    rearDiffuser.position.set(0, 0.36, 2.15);

    const gtWing = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.09, 0.44), carbonMat);
    gtWing.position.set(0, 1.24, 2.08);

    const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.22), carbonMat);
    strutL.position.set(-0.62, 1.0, 2.05);
    const strutR = strutL.clone();
    strutR.position.x = 0.62;

    const tailStrip = new THREE.Mesh(
      new THREE.BoxGeometry(1.94, 0.12, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xff1e42 })
    );
    tailStrip.position.set(0, 0.72, 2.29);

    const flameMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.0 });
    const flameL = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.25, 10), flameMat);
    flameL.rotation.x = Math.PI / 2;
    flameL.position.set(-0.52, 0.42, 2.85);
    const flameR = flameL.clone();
    flameR.position.x = 0.52;

    group.add(mainBody, hood, canopy, roofCap, rearDiffuser, gtWing, strutL, strutR, tailStrip, flameL, flameR);

    const tireGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.32, 20);
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.34, 14);
    rimGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });

    const wheels = [];
    [
      [-1.04, 0.4, -1.38],
      [1.04, 0.4, -1.38],
      [-1.04, 0.4, 1.42],
      [1.04, 0.4, 1.42]
    ].forEach(function (pos) {
      const wGroup = new THREE.Group();
      wGroup.add(new THREE.Mesh(tireGeo, tireMat), new THREE.Mesh(rimGeo, rimMat));
      wGroup.position.set(pos[0], pos[1], pos[2]);
      group.add(wGroup);
      wheels.push(wGroup);
    });

    group.userData.wheels = wheels;
    group.userData.flames = [flameL, flameR];
    return group;
  }

  function buildSculptedSuperbike(primaryColor) {
    const group = new THREE.Group();
    const fairingMat = new THREE.MeshStandardMaterial({
      color: primaryColor || 0x10b981,
      metalness: 0.8,
      roughness: 0.18
    });
    const suitMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 1.92), fairingMat);
    chassis.position.set(0, 0.68, 0);

    const aeroNose = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.85, 8), fairingMat);
    aeroNose.rotation.x = -Math.PI / 2;
    aeroNose.position.set(0, 0.82, -1.12);

    const riderTorso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.72, 0.68), suitMat);
    riderTorso.position.set(0, 1.15, 0.12);
    riderTorso.rotation.x = 0.48;

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 16), fairingMat);
    helmet.position.set(0, 1.54, -0.2);

    const flameMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.0 });
    const exhaustFlame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.15, 10), flameMat);
    exhaustFlame.rotation.x = Math.PI / 2;
    exhaustFlame.position.set(0.24, 0.56, 1.45);

    group.add(chassis, aeroNose, riderTorso, helmet, exhaustFlame);

    const tireGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.24, 20);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
    const wheels = [];
    [
      [0, 0.38, -0.92],
      [0, 0.38, 0.92]
    ].forEach(function (pos) {
      const w = new THREE.Mesh(tireGeo, tireMat);
      w.position.set(pos[0], pos[1], pos[2]);
      group.add(w);
      wheels.push(w);
    });

    group.userData.wheels = wheels;
    group.userData.flames = [exhaustFlame];
    return group;
  }

  function createVehicleMesh(type, color) {
    const holder = new THREE.Group();
    const fallback = type === 'bike' ? buildSculptedSuperbike(color) : buildSculptedSupercar(color);
    holder.add(fallback);
    holder.userData = fallback.userData;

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
        },
        undefined,
        function () {}
      );
    }
    return holder;
  }

  // Android Chrome & iOS Unlocked Multi-Harmonic Exhaust Sound
  function createEngineSound() {
    let ctx = null;
    let oscBass = null;
    let oscGrowl = null;
    let oscTurbo = null;
    let filterNode = null;
    let masterGain = null;
    let enabled = true;

    function unlockAndInit() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!ctx) {
        ctx = new AudioCtx();
        oscBass = ctx.createOscillator();
        oscGrowl = ctx.createOscillator();
        oscTurbo = ctx.createOscillator();
        filterNode = ctx.createBiquadFilter();
        masterGain = ctx.createGain();

        oscBass.type = 'sawtooth';
        oscGrowl.type = 'square';
        oscTurbo.type = 'sine';

        filterNode.type = 'lowpass';
        filterNode.frequency.value = 340;
        filterNode.Q.value = 3.5;

        masterGain.gain.value = 0.001;

        oscBass.connect(filterNode);
        oscGrowl.connect(filterNode);
        oscTurbo.connect(masterGain);
        filterNode.connect(masterGain);
        masterGain.connect(ctx.destination);

        oscBass.start();
        oscGrowl.start();
        oscTurbo.start();
      }
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
    }

    // Unlock audio on ANY first touch anywhere on screen
    window.addEventListener('pointerdown', unlockAndInit, { once: false });

    function update(speedKmh, isBike, nitroActive, activeRace) {
      if (!ctx || !enabled || !activeRace) {
        if (masterGain && ctx) masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
        return;
      }
      if (ctx.state === 'suspended') ctx.resume();

      const gearRpm = (speedKmh % 48) / 48;
      const baseFreq = isBike ? 72 : 44;
      const rpmFreq = baseFreq + gearRpm * (isBike ? 115 : 82) + (speedKmh * 0.25);

      oscBass.frequency.setTargetAtTime(rpmFreq, ctx.currentTime, 0.04);
      oscGrowl.frequency.setTargetAtTime(rpmFreq * 0.5, ctx.currentTime, 0.04);
      oscTurbo.frequency.setTargetAtTime(nitroActive ? 920 + gearRpm * 400 : 120, ctx.currentTime, 0.06);

      filterNode.frequency.setTargetAtTime(260 + gearRpm * 680 + (nitroActive ? 450 : 0), ctx.currentTime, 0.05);
      const targetVol = speedKmh > 2 ? 0.22 : 0.06;
      masterGain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.06);
    }

    function setEnabled(flag) {
      enabled = flag;
      unlockAndInit();
      if (!flag && masterGain && ctx) {
        masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
      }
    }

    return { init: unlockAndInit, update: update, setEnabled: setEnabled };
  }

  return {
    createVehicleMesh: createVehicleMesh,
    createEngineSound: createEngineSound
  };
})();
