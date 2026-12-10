window.UKMultiplayer = (function () {
  // Optional Cloudflare Worker WSS URL (leave empty to use same-browser / local preview lobby)
  const CF_WORKER_WSS = '';

  let socket = null;
  let channel = null;
  let roomId = '';
  let isHost = false;
  let playerId = 'P-' + Math.floor(1000 + Math.random() * 9000);
  let playerName = 'NAMAH';
  let roster = {};
  let onLobbyChange = null;
  let onRaceStartSignal = null;
  let onPeerPosition = null;

  function syncRosterUI() {
    if (onLobbyChange) onLobbyChange(Object.values(roster), isHost, roomId);
  }

  function handleMessage(msg) {
    if (!msg || msg.room !== roomId) return;
    if (msg.type === 'JOIN' || msg.type === 'HEARTBEAT') {
      roster[msg.id] = {
        id: msg.id,
        name: msg.name,
        vehicle: msg.vehicle,
        isHost: msg.isHost
      };
      syncRosterUI();
      if (isHost && msg.type === 'JOIN') {
        sendPacket({ type: 'ROSTER_SYNC', roster: roster });
      }
    } else if (msg.type === 'ROSTER_SYNC') {
      roster = Object.assign({}, roster, msg.roster);
      syncRosterUI();
    } else if (msg.type === 'START_RACE') {
      if (onRaceStartSignal) onRaceStartSignal(msg.stage || 0);
    } else if (msg.type === 'POS' && msg.id !== playerId) {
      if (onPeerPosition) onPeerPosition(msg);
    } else if (msg.type === 'LEAVE') {
      delete roster[msg.id];
      syncRosterUI();
    }
  }

  function sendPacket(obj) {
    obj.room = roomId;
    if (channel) channel.postMessage(obj);
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(obj));
    }
  }

  function enterLobby(opts) {
    isHost = !!opts.isHost;
    playerName = (opts.name || 'NAMAH').trim().toUpperCase() || 'NAMAH';
    roomId = isHost
      ? Math.random().toString(36).substring(2, 6).toUpperCase()
      : (opts.code || '').trim().toUpperCase();

    onLobbyChange = opts.onLobbyChange;
    onRaceStartSignal = opts.onRaceStartSignal;
    onPeerPosition = opts.onPeerPosition;

    roster = {};
    roster[playerId] = {
      id: playerId,
      name: playerName,
      vehicle: opts.vehicle || 'car',
      isHost: isHost
    };

    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('uk_gp_room_' + roomId);
      channel.onmessage = function (ev) { handleMessage(ev.data); };
    }

    if (CF_WORKER_WSS) {
      try {
        socket = new WebSocket(CF_WORKER_WSS + '?room=' + roomId + '&id=' + playerId);
        socket.onopen = function () {
          sendPacket({ type: 'JOIN', id: playerId, name: playerName, vehicle: opts.vehicle, isHost: isHost });
        };
        socket.onmessage = function (ev) { handleMessage(JSON.parse(ev.data)); };
      } catch (e) {}
    }

    sendPacket({ type: 'JOIN', id: playerId, name: playerName, vehicle: opts.vehicle, isHost: isHost });
    syncRosterUI();
    return { roomId: roomId, isHost: isHost };
  }

  function hostTriggerStart(stageIndex) {
    if (!isHost) return;
    sendPacket({ type: 'START_RACE', stage: stageIndex });
    if (onRaceStartSignal) onRaceStartSignal(stageIndex);
  }

  function broadcastPos(state) {
    sendPacket({
      type: 'POS',
      id: playerId,
      name: playerName,
      t: state.t,
      lane: state.lane,
      vehicle: state.vehicle
    });
  }

  function leaveLobby() {
    sendPacket({ type: 'LEAVE', id: playerId });
    if (channel) { channel.close(); channel = null; }
    if (socket) { socket.close(); socket = null; }
    roster = {};
  }

  return {
    enterLobby: enterLobby,
    hostTriggerStart: hostTriggerStart,
    broadcastPos: broadcastPos,
    leaveLobby: leaveLobby,
    getRosterCount: function () { return Object.keys(roster).length; }
  };
})();
