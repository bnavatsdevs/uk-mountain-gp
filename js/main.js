(function () {
  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 1200);

  let selectedVehicle = 'car';
  let selectedMode = 'journey';
  let selectedStage = 0;
  let camMode = 0; // 0 = Chase, 1 = Hood/Cockpit
  let sfxEnabled = true;

  const engineAudio = window.UKVehicle.createEngineSound();

  // Lobby UI wiring
  document.querySelectorAll('#vehicle-select .pill-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('#vehicle-select .pill-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      selectedVehicle = btn.dataset.vehicle;
    });
  });

  document.querySelectorAll('#mode-select .pill-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('#mode-select .pill-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      selectedMode = btn.dataset.mode;
      document.getElementById('journey-box').classList.toggle('hidden', selectedMode !== 'journey');
      document.getElementById('multiplayer-box').classList.toggle('hidden', selectedMode !== 'multiplayer');
    });
  });

  document.querySelectorAll('.stage-card').forEach(function (card) {
    card.addEventListener('click', function () {
      document.querySelectorAll('.stage-card').forEach(function (c) { c.classList.remove('active'); });
      card.classList.add('active');
      selectedStage = Number(card.dataset.stage);
    });
  });

  // Input state (Touch + Keyboard)
  const input = { left: false, right: false, gas: false, brake: false, nitro: false };

  function bindTouchButton(id, key) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      input[key] = true;
      el.classList.add('pressed');
    });
    const release = function () {
      input[key] = false;
      el.classList.remove('pressed');
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointerleave', release);
    el.addEventListener('pointercancel', release);
  }

  bindTouchButton('btn-left', 'left');
  bindTouchButton('btn-right', 'right');
  bindTouchButton('btn-gas', 'gas');
  bindTouchButton('btn-brake', 'brake');
  bindTouchButton('btn-nitro', 'nitro');

  window.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'a') input.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd') input.right = true;
    if (e.key === 'ArrowUp' || e.key === 'w') input.gas = true;
    if (e.key === 'ArrowDown' || e.key === 's') input.brake = true;
    if (e.key === 'Shift' || e.key === ' ') input.nitro = true;
  });

  window.addEventListener('keyup', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'a') input.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') input.right = false;
    if (e.key === 'ArrowUp' || e.key === 'w') input.gas = false;
    if (e.key === 'ArrowDown' || e.key === 's') input.brake = false;
    if (e.key === 'Shift' || e.key === ' ') input.nitro = false;
  });

  // Race state
  let trackData = null;
  let playerMesh = null;
  let aiRacers = [];
  let racing = false;
  let raceStarted = false;
  let raceFinished = false;
  let raceTime = 0;
  let topSpeed = 0;

  const playerState = {
    t: 0.006,
    lane: 0,
    speed: 0,
    steerAngle: 0,
    nitro: 100
  };

  function placeOnSpline(mesh, t, laneOffset, leanAngle) {
    const clampedT = Math.max(0.001, Math.min(0.995, t));
    const pt = trackData.curve.getPointAt(clampedT);
    const tangent = trackData.curve.getTangentAt(clampedT).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();

    mesh.position.copy(pt).addScaledVector(right, laneOffset);
    const lookTarget = mesh.position.clone().add(tangent);
    mesh.lookAt(lookTarget);
    mesh.rotateY(Math.PI);
    mesh.rotateZ(leanAngle || 0);
  }

  function startRace() {
    engineAudio.init();
    document.getElementById('lobby-screen').classList.add('hidden');
    document.getElementById('finish-modal').classList.add('hidden');
    document.getElementById('hud-layer').classList.remove('hidden');

    trackData = window.UKTerrain.buildStage(scene, selectedStage);
    document.getElementById('hud-stage').textContent = trackData.config.name;

    playerState.t = 0.008;
    playerState.lane = -2.2;
    playerState.speed = 0;
    playerState.steerAngle = 0;
    playerState.nitro = 100;
    raceTime = 0;
    topSpeed = 0;
    raceFinished = false;
    raceStarted = false;
    racing = true;

    playerMesh = window.UKVehicle.createVehicleMesh(selectedVehicle, 0xff5500);
    scene.add(playerMesh);
    placeOnSpline(playerMesh, playerState.t, playerState.lane, 0);

    // Spawn AI Rivals
    aiRacers = [];
    const rivalColors = [0x38bdf8, 0xfbbf24, 0x22c55e, 0xa855f7];
    const rivalCount = trackData.config.rivals;
    for (let i = 0; i < rivalCount; i++) {
      const rType = i % 2 === 0 ? 'car' : 'bike';
      const rMesh = window.UKVehicle.createVehicleMesh(rType, rivalColors[i % rivalColors.length]);
      scene.add(rMesh);
      const ai = {
        mesh: rMesh,
        t: 0.009 + i * 0.0015,
        lane: (i % 2 === 0 ? 2.4 : -2.6),
        targetLane: (i % 2 === 0 ? 2.4 : -2.6),
        maxSpeed: (rType === 'bike' ? 232 : 224) + selectedStage * 12 + i * 4,
        speed: 0
      };
      placeOnSpline(rMesh, ai.t, ai.lane, 0);
      aiRacers.push(ai);
    }

    if (selectedMode === 'multiplayer') {
      const nameVal = document.getElementById('player-name').value;
      const codeVal = document.getElementById('room-code').value;
      const room = window.UKMultiplayer.connect(nameVal, codeVal, selectedVehicle);
      document.getElementById('hud-stage').textContent = 'ROOM: ' + room.roomId;
    }

    // 3-2-1-GO Countdown
    const banner = document.getElementById('countdown-banner');
    banner.classList.remove('hidden');
    let count = 3;
    banner.textContent = count;
    const timer = setInterval(function () {
      count--;
      if (count > 0) {
        banner.textContent = count;
      } else if (count === 0) {
        banner.textContent = 'GO!';
        raceStarted = true;
      } else {
        banner.classList.add('hidden');
        clearInterval(timer);
      }
    }, 850);
  }

  document.getElementById('start-race-btn').addEventListener('click', startRace);
  document.getElementById('retry-btn').addEventListener('click', startRace);
  document.getElementById('next-stage-btn').addEventListener('click', function () {
    selectedStage = (selectedStage + 1) % window.UKTerrain.STAGES.length;
    startRace();
  });

  document.getElementById('exit-race-btn').addEventListener('click', function () {
    racing = false;
    engineAudio.update(0, false, false);
    window.UKMultiplayer.disconnect();
    document.getElementById('hud-layer').classList.add('hidden');
    document.getElementById('finish-modal').classList.add('hidden');
    document.getElementById('lobby-screen').classList.remove('hidden');
  });

  document.getElementById('cam-toggle-btn').addEventListener('click', function () {
    camMode = (camMode + 1) % 2;
  });

  document.getElementById('sound-toggle-btn').addEventListener('click', function (e) {
    sfxEnabled = !sfxEnabled;
    engineAudio.setEnabled(sfxEnabled);
    e.target.textContent = sfxEnabled ? 'SFX ON' : 'SFX OFF';
  });

  function formatRaceClock(sec) {
    const mins = Math.floor(sec / 60);
    const rem = (sec % 60).toFixed(1);
    return String(mins).padStart(2, '0') + ':' + String(rem).padStart(4, '0');
  }

  let lastFrame = performance.now();
  function animate(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    if (racing && trackData && playerMesh) {
      const isBike = selectedVehicle === 'bike';
      const maxBaseSpeed = isBike ? 255 : 242;
      const accelRate = isBike ? 76 : 64;

      if (raceStarted && !raceFinished) {
        raceTime += dt;

        const usingNitro = input.nitro && playerState.nitro > 2 && input.gas;
        if (usingNitro) {
          playerState.nitro = Math.max(0, playerState.nitro - 28 * dt);
        } else {
          playerState.nitro = Math.min(100, playerState.nitro + 9 * dt);
        }

        const targetTop = usingNitro ? maxBaseSpeed * 1.24 : maxBaseSpeed;

        if (input.gas) {
          playerState.speed += accelRate * (usingNitro ? 1.45 : 1) * dt;
        } else if (input.brake) {
          playerState.speed -= 130 * dt;
        } else {
          playerState.speed -= 28 * dt;
        }
        playerState.speed = Math.max(0, Math.min(targetTop, playerState.speed));
        if (playerState.speed > topSpeed) topSpeed = playerState.speed;

        // Steering & guardrail friction
        const steerInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        playerState.steerAngle += (steerInput - playerState.steerAngle) * 10 * dt;
        const speedTurnFactor = Math.min(1, playerState.speed / 45);
        playerState.lane += playerState.steerAngle * (isBike ? 13.5 : 11.5) * speedTurnFactor * dt;

        const maxLane = trackData.roadHalfWidth - 1.3;
        if (Math.abs(playerState.lane) > maxLane) {
          playerState.lane = Math.sign(playerState.lane) * maxLane;
          playerState.speed *= 0.96;
        }

        // Advance along spline
        const trackLenMeters = 2300;
        const metersPerSec = (playerState.speed * 1000) / 3600;
        playerState.t += (metersPerSec * dt) / trackLenMeters;

        const lean = isBike ? -playerState.steerAngle * 0.42 : -playerState.steerAngle * 0.08;
        placeOnSpline(playerMesh, playerState.t, playerState.lane, lean);

        // Update AI rivals
        let rank = 1;
        for (let i = 0; i < aiRacers.length; i++) {
          const ai = aiRacers[i];
          ai.speed += (ai.maxSpeed - ai.speed) * 0.85 * dt;
          ai.t += (((ai.speed * 1000) / 3600) * dt) / trackLenMeters;
          if (Math.random() < 0.015) {
            ai.targetLane = (Math.random() - 0.5) * (trackData.roadHalfWidth * 1.3);
          }
          ai.lane += (ai.targetLane - ai.lane) * 2.2 * dt;
          placeOnSpline(ai.mesh, ai.t, ai.lane, 0);
          if (ai.t > playerState.t) rank++;
        }

        // Update HUD
        const spdInt = Math.round(playerState.speed);
        document.getElementById('hud-speed').textContent = spdInt;
        document.getElementById('hud-gear').textContent = spdInt === 0 ? 'N' : Math.min(6, Math.ceil(spdInt / 44));
        document.getElementById('nitro-fill').style.width = playerState.nitro + '%';
        document.getElementById('hud-pos').textContent = rank + ' / ' + (aiRacers.length + 1);
        document.getElementById('hud-progress').textContent = Math.min(100, Math.round((playerState.t / 0.985) * 100)) + '%';
        document.getElementById('hud-time').textContent = formatRaceClock(raceTime);

        engineAudio.update(playerState.speed, isBike, usingNitro);

        if (selectedMode === 'multiplayer') {
          window.UKMultiplayer.broadcastState({
            t: playerState.t,
            lane: playerState.lane,
            speed: spdInt,
            vehicle: selectedVehicle
          });
        }

        // Finish line check
        if (playerState.t >= 0.985) {
          raceFinished = true;
          engineAudio.update(0, isBike, false);
          document.getElementById('finish-title').textContent =
            rank === 1 ? 'P1 · HIMALAYAN CHAMPION' : 'P' + rank + ' · STAGE FINISHED';
          document.getElementById('finish-stats').textContent =
            'Time: ' + formatRaceClock(raceTime) + ' · Top Speed: ' + Math.round(topSpeed) + ' KM/H';
          document.getElementById('finish-modal').classList.remove('hidden');
        }
      }

      // Dynamic Chase / Cockpit Camera
      const pt = trackData.curve.getPointAt(Math.min(0.995, playerState.t));
      const tangent = trackData.curve.getTangentAt(Math.min(0.995, playerState.t)).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
      const carPos = pt.clone().addScaledVector(right, playerState.lane);

      if (camMode === 0) {
        const speedPullback = (playerState.speed / 260) * 1.8;
        const desiredCam = carPos
          .clone()
          .addScaledVector(tangent, -(6.8 + speedPullback))
          .add(new THREE.Vector3(0, 2.85, 0));
        camera.position.lerp(desiredCam, 0.16);
        const lookAtPt = carPos.clone().addScaledVector(tangent, 14).add(new THREE.Vector3(0, 1.2, 0));
        camera.lookAt(lookAtPt);
      } else {
        const hoodPos = carPos.clone().addScaledVector(tangent, 0.4).add(new THREE.Vector3(0, 1.45, 0));
        camera.position.copy(hoodPos);
        camera.lookAt(carPos.clone().addScaledVector(tangent, 25).add(new THREE.Vector3(0, 1.2, 0)));
      }
    }

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  function checkOrientation() {
    const overlay = document.getElementById('rotate-overlay');
    const isPortrait = window.innerHeight > window.innerWidth && window.innerWidth < 768;
    if (overlay) overlay.classList.toggle('hidden', !isPortrait);
  }

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    checkOrientation();
  });

  checkOrientation();
  requestAnimationFrame(animate);
})();
