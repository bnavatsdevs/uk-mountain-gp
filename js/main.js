(function () {
  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.2, 3200);

  let selectedVehicle = 'car';
  let selectedMode = 'journey';
  let selectedStage = 0;
  let camMode = 0; // 0: Chase, 1: Wide Drone, 2: Bonnet/Hood, 3: Bumper
  const CAM_LABELS = ['CHASE', 'WIDE', 'BONNET', 'BUMPER'];
  let sfxEnabled = true;

  const engineAudio = window.UKVehicle.createEngineSound();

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
      document.getElementById('solo-footer').classList.toggle('hidden', selectedMode !== 'journey');
    });
  });

  document.querySelectorAll('.stage-card').forEach(function (card) {
    card.addEventListener('click', function () {
      document.querySelectorAll('.stage-card').forEach(function (c) { c.classList.remove('active'); });
      card.classList.add('active');
      selectedStage = Number(card.dataset.stage);
    });
  });

  function openWaitingRoom(isHost) {
    const nameInput = document.getElementById('player-name').value;
    const codeInput = document.getElementById('room-code-input').value;
    if (!isHost && !codeInput.trim()) {
      alert('Enter the Room Code shared by your Host!');
      return;
    }

    document.getElementById('lobby-screen').classList.add('hidden');
    document.getElementById('waiting-room').classList.remove('hidden');

    const hostStartBtn = document.getElementById('host-start-btn');
    const roleBadge = document.getElementById('room-role-badge');
    const statusText = document.getElementById('waiting-status-text');

    if (isHost) {
      roleBadge.textContent = 'HOST LOBBY';
      hostStartBtn.classList.remove('hidden');
      statusText.textContent = 'Share code with 2–10 friends. Race starts only when you press START RACE FOR ALL.';
    } else {
      roleBadge.textContent = 'DRIVER LOBBY';
      hostStartBtn.classList.add('hidden');
      statusText.textContent = 'In lobby! Waiting for Host to start the race...';
    }

    const info = window.UKMultiplayer.enterLobby({
      isHost: isHost,
      name: nameInput,
      code: codeInput,
      vehicle: selectedVehicle,
      onLobbyChange: function (players) {
        document.getElementById('player-count').textContent = players.length;
        const ul = document.getElementById('player-roster');
        ul.innerHTML = '';
        players.forEach(function (p, idx) {
          const li = document.createElement('li');
          li.innerHTML =
            '<span>' + (idx + 1) + '. ' + p.name + (p.isHost ? ' (HOST)' : '') + '</span>' +
            '<span style="color:#00e5ff">' + p.vehicle.toUpperCase() + '</span>';
          ul.appendChild(li);
        });
      },
      onRaceStartSignal: function (stageIdx) {
        document.getElementById('waiting-room').classList.add('hidden');
        selectedStage = stageIdx;
        startRace();
      },
      onPeerPosition: function (peer) {
        updateRemotePeer(peer);
      }
    });

    document.getElementById('display-room-code').textContent = info.roomId;
  }

  document.getElementById('create-room-btn').addEventListener('click', function () { openWaitingRoom(true); });
  document.getElementById('join-room-btn').addEventListener('click', function () { openWaitingRoom(false); });

  document.getElementById('copy-room-btn').addEventListener('click', function (e) {
    const code = document.getElementById('display-room-code').textContent;
    if (navigator.clipboard) navigator.clipboard.writeText(code);
    e.target.textContent = 'COPIED!';
    setTimeout(function () { e.target.textContent = 'COPY CODE'; }, 1500);
  });

  document.getElementById('host-start-btn').addEventListener('click', function () {
    window.UKMultiplayer.hostTriggerStart(selectedStage);
  });

  document.getElementById('leave-room-btn').addEventListener('click', function () {
    window.UKMultiplayer.leaveLobby();
    document.getElementById('waiting-room').classList.add('hidden');
    document.getElementById('lobby-screen').classList.remove('hidden');
  });

  const input = { left: false, right: false, gas: false, brake: false, nitro: false };

  function bindTouchButton(id, key) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      engineAudio.init();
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
    engineAudio.init();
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

  let trackData = null;
  let playerMesh = null;
  let aiRacers = [];
  const remoteMeshes = {};
  let racing = false;
  let raceStarted = false;
  let raceFinished = false;
  let topSpeed = 0;

  const playerState = { t: 0.008, lane: -2.2, speed: 0, steerAngle: 0, nitro: 100 };

  function placeOnSpline(mesh, t, laneOffset, leanAngle) {
    const clampedT = Math.max(0.001, Math.min(0.995, t));
    const pt = trackData.curve.getPointAt(clampedT);
    const tangent = trackData.curve.getTangentAt(clampedT).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();

    mesh.position.copy(pt).addScaledVector(right, laneOffset);
    mesh.lookAt(mesh.position.clone().add(tangent));
    mesh.rotateY(Math.PI);
    mesh.rotateZ(leanAngle || 0);
  }

  function updateRemotePeer(peer) {
    if (!racing || !trackData) return;
    if (!remoteMeshes[peer.id]) {
      const m = window.UKVehicle.createVehicleMesh(peer.vehicle || 'car', 0x10b981);
      scene.add(m);
      remoteMeshes[peer.id] = { mesh: m, t: peer.t, lane: peer.lane };
    }
    remoteMeshes[peer.id].t = peer.t;
    remoteMeshes[peer.id].lane = peer.lane;
    placeOnSpline(remoteMeshes[peer.id].mesh, peer.t, peer.lane, 0);
  }

  function startRace() {
    engineAudio.init();
    document.getElementById('lobby-screen').classList.add('hidden');
    document.getElementById('waiting-room').classList.add('hidden');
    document.getElementById('finish-modal').classList.add('hidden');
    document.getElementById('hud-layer').classList.remove('hidden');

    trackData = window.UKTerrain.buildStage(scene, selectedStage);

    playerState.t = 0.008;
    playerState.lane = -2.2;
    playerState.speed = 0;
    playerState.steerAngle = 0;
    playerState.nitro = 100;
    topSpeed = 0;
    raceFinished = false;
    raceStarted = false;
    racing = true;

    playerMesh = window.UKVehicle.createVehicleMesh(selectedVehicle, 0x00e5ff);
    scene.add(playerMesh);
    placeOnSpline(playerMesh, playerState.t, playerState.lane, 0);

    aiRacers = [];
    if (selectedMode === 'journey') {
      const rivalColors = [0x10b981, 0xfacc15, 0xa855f7, 0x38bdf8];
      for (let i = 0; i < trackData.config.rivals; i++) {
        const rType = i % 2 === 0 ? 'car' : 'bike';
        const rMesh = window.UKVehicle.createVehicleMesh(rType, rivalColors[i % rivalColors.length]);
        scene.add(rMesh);
        const ai = {
          mesh: rMesh,
          t: 0.009 + i * 0.0015,
          lane: i % 2 === 0 ? 2.4 : -2.6,
          targetLane: i % 2 === 0 ? 2.4 : -2.6,
          maxSpeed: (rType === 'bike' ? 236 : 226) + selectedStage * 12 + i * 4,
          speed: 0
        };
        placeOnSpline(rMesh, ai.t, ai.lane, 0);
        aiRacers.push(ai);
      }
    }

    const banner = document.getElementById('countdown-banner');
    banner.classList.remove('hidden');
    let count = 3;
    banner.textContent = count;
    const timer = setInterval(function () {
      count--;
      if (count > 0) banner.textContent = count;
      else if (count === 0) {
        banner.textContent = 'GO!';
        raceStarted = true;
      } else {
        banner.classList.add('hidden');
        clearInterval(timer);
      }
    }, 800);
  }

  document.getElementById('start-solo-btn').addEventListener('click', startRace);
  document.getElementById('retry-btn').addEventListener('click', startRace);
  document.getElementById('next-stage-btn').addEventListener('click', function () {
    selectedStage = (selectedStage + 1) % window.UKTerrain.STAGES.length;
    startRace();
  });

  document.getElementById('exit-race-btn').addEventListener('click', function () {
    racing = false;
    engineAudio.update(0, false, false, false);
    window.UKMultiplayer.leaveLobby();
    document.getElementById('hud-layer').classList.add('hidden');
    document.getElementById('finish-modal').classList.add('hidden');
    document.getElementById('lobby-screen').classList.remove('hidden');
  });

  document.getElementById('cam-toggle-btn').addEventListener('click', function (e) {
    camMode = (camMode + 1) % 4;
    e.target.textContent = CAM_LABELS[camMode];
  });

  document.getElementById('sound-toggle-btn').addEventListener('click', function (e) {
    sfxEnabled = !sfxEnabled;
    engineAudio.setEnabled(sfxEnabled);
    e.target.textContent = sfxEnabled ? 'SFX' : 'MUTE';
  });

  const miniCanvas = document.getElementById('minimap-canvas');
  const mCtx = miniCanvas ? miniCanvas.getContext('2d') : null;
  function drawMinimap() {
    if (!mCtx || !trackData) return;
    mCtx.clearRect(0, 0, 90, 90);
    mCtx.strokeStyle = 'rgba(255,255,255,0.32)';
    mCtx.lineWidth = 3;
    mCtx.beginPath();
    for (let i = 0; i <= 30; i++) {
      const p = trackData.curve.getPointAt(i / 30);
      const mx = 45 + p.x * 0.22;
      const my = 82 + (p.z / 2300) * 74;
      if (i === 0) mCtx.moveTo(mx, my);
      else mCtx.lineTo(mx, my);
    }
    mCtx.stroke();

    const pp = trackData.curve.getPointAt(Math.min(0.99, playerState.t));
    mCtx.fillStyle = '#00e5ff';
    mCtx.beginPath();
    mCtx.arc(45 + pp.x * 0.22, 82 + (pp.z / 2300) * 74, 4, 0, Math.PI * 2);
    mCtx.fill();
  }

  let lastFrame = performance.now();
  function animate(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    if (racing && trackData && playerMesh) {
      const isBike = selectedVehicle === 'bike';
      const maxBaseSpeed = isBike ? 260 : 246;
      const accelRate = isBike ? 80 : 68;

      if (raceStarted && !raceFinished) {
        const usingNitro = input.nitro && playerState.nitro > 2 && input.gas;
        if (usingNitro) playerState.nitro = Math.max(0, playerState.nitro - 26 * dt);
        else playerState.nitro = Math.min(100, playerState.nitro + 10 * dt);

        if (playerMesh.userData && playerMesh.userData.flames) {
          playerMesh.userData.flames.forEach(function (f) {
            f.material.opacity = usingNitro ? 0.92 : 0.0;
            f.scale.y = usingNitro ? 0.85 + Math.random() * 0.45 : 0.1;
          });
        }

        const targetTop = usingNitro ? maxBaseSpeed * 1.25 : maxBaseSpeed;
        if (input.gas) playerState.speed += accelRate * (usingNitro ? 1.48 : 1) * dt;
        else if (input.brake) playerState.speed -= 135 * dt;
        else playerState.speed -= 26 * dt;

        playerState.speed = Math.max(0, Math.min(targetTop, playerState.speed));
        if (playerState.speed > topSpeed) topSpeed = playerState.speed;

        if (playerMesh.userData && playerMesh.userData.wheels) {
          playerMesh.userData.wheels.forEach(function (w) {
            w.rotation.x -= playerState.speed * 0.08 * dt;
          });
        }

        const steerInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        playerState.steerAngle += (steerInput - playerState.steerAngle) * 10 * dt;
        const speedTurnFactor = Math.min(1, playerState.speed / 42);
        playerState.lane += playerState.steerAngle * (isBike ? 14 : 12) * speedTurnFactor * dt;

        const maxLane = trackData.roadHalfWidth - 1.3;
        if (Math.abs(playerState.lane) > maxLane) {
          playerState.lane = Math.sign(playerState.lane) * maxLane;
          playerState.speed *= 0.96;
        }

        const trackLenMeters = 2300;
        playerState.t += (((playerState.speed * 1000) / 3600) * dt) / trackLenMeters;

        const lean = isBike ? -playerState.steerAngle * 0.45 : -playerState.steerAngle * 0.08;
        placeOnSpline(playerMesh, playerState.t, playerState.lane, lean);

        let rank = 1;
        for (let i = 0; i < aiRacers.length; i++) {
          const ai = aiRacers[i];
          ai.speed += (ai.maxSpeed - ai.speed) * 0.85 * dt;
          ai.t += (((ai.speed * 1000) / 3600) * dt) / trackLenMeters;
          if (Math.random() < 0.015) ai.targetLane = (Math.random() - 0.5) * (trackData.roadHalfWidth * 1.3);
          ai.lane += (ai.targetLane - ai.lane) * 2.2 * dt;
          placeOnSpline(ai.mesh, ai.t, ai.lane, 0);
          if (ai.t > playerState.t) rank++;
        }

        const peerKeys = Object.keys(remoteMeshes);
        peerKeys.forEach(function (k) {
          if (remoteMeshes[k].t > playerState.t) rank++;
        });

        const totalRacers = selectedMode === 'journey' ? aiRacers.length + 1 : peerKeys.length + 1;
        const spdInt = Math.round(playerState.speed);
        document.getElementById('hud-speed').textContent = spdInt;
        document.getElementById('hud-gear').textContent = spdInt === 0 ? 'N' : Math.min(6, Math.ceil(spdInt / 44));
        document.getElementById('nitro-fill').style.width = playerState.nitro + '%';
        document.getElementById('hud-pos').textContent = rank + '/' + totalRacers;
        document.getElementById('hud-progress').textContent = Math.min(100, Math.round((playerState.t / 0.985) * 100)) + '%';

        drawMinimap();
        engineAudio.update(playerState.speed, isBike, usingNitro, true);

        if (selectedMode === 'multiplayer') {
          window.UKMultiplayer.broadcastPos({
            t: playerState.t,
            lane: playerState.lane,
            vehicle: selectedVehicle
          });
        }

        if (playerState.t >= 0.985) {
          raceFinished = true;
          engineAudio.update(0, isBike, false, false);
          document.getElementById('finish-title').textContent =
            rank === 1 ? 'P1 · HIMALAYAN KING' : 'P' + rank + ' · CIRCUIT FINISHED';
          document.getElementById('finish-stats').textContent =
            'Top Speed: ' + Math.round(topSpeed) + ' KM/H · Stage Cleared';
          document.getElementById('finish-modal').classList.remove('hidden');
        }
      }

      // 4 Distinct Camera Angles (Chase, Wide Drone, Bonnet, Bumper)
      const pt = trackData.curve.getPointAt(Math.min(0.995, playerState.t));
      const tangent = trackData.curve.getTangentAt(Math.min(0.995, playerState.t)).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
      const carPos = pt.clone().addScaledVector(right, playerState.lane);

      playerMesh.visible = camMode !== 3;

      if (camMode === 0) {
        // Standard Close Chase
        const pullback = 6.4 + (playerState.speed / 260) * 1.5;
        const desiredCam = carPos.clone().addScaledVector(tangent, -pullback).add(new THREE.Vector3(0, 2.6, 0));
        camera.position.lerp(desiredCam, 0.18);
        camera.lookAt(carPos.clone().addScaledVector(tangent, 16).add(new THREE.Vector3(0, 1.1, 0)));
      } else if (camMode === 1) {
        // High Wide Action Drone View
        const desiredCam = carPos.clone().addScaledVector(tangent, -11.5).add(new THREE.Vector3(0, 5.4, 0));
        camera.position.lerp(desiredCam, 0.15);
        camera.lookAt(carPos.clone().addScaledVector(tangent, 18).add(new THREE.Vector3(0, 0.8, 0)));
      } else if (camMode === 2) {
        // Bonnet / Hood View (shows front hood + road)
        const hoodCam = carPos.clone().addScaledVector(tangent, -0.2).add(new THREE.Vector3(0, 1.55, 0));
        camera.position.copy(hoodCam);
        camera.lookAt(carPos.clone().addScaledVector(tangent, 28).add(new THREE.Vector3(0, 1.3, 0)));
      } else {
        // Low Road-Level Bumper View
        const bumperCam = carPos.clone().addScaledVector(tangent, 1.8).add(new THREE.Vector3(0, 0.95, 0));
        camera.position.copy(bumperCam);
        camera.lookAt(carPos.clone().addScaledVector(tangent, 32).add(new THREE.Vector3(0, 0.95, 0)));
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
