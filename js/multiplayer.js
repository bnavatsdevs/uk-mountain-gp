window.UKMultiplayer = (function () {
  // Replace with your Cloudflare Worker WSS URL once deployed (e.g. wss://uk-gp-room.yourname.workers.dev)
  const CF_WORKER_WSS = '';

  let socket = null;
  let roomId = '';
  let playerId = 'P-' + Math.floor(1000 + Math.random() * 9000);
  let playerName = 'NAMAH';
  const remotePeers = {};

  function connect(name, code, vehicleType, onPeerUpdate) {
    playerName = (name || 'NAMAH').toUpperCase();
    roomId = (code || Math.random().toString(36).substring(2, 6)).toUpperCase();

    if (!CF_WORKER_WSS) {
      return { roomId: roomId, online: false };
    }

    try {
      socket = new WebSocket(CF_WORKER_WSS + '?room=' + roomId + '&id=' + playerId);
      socket.onmessage = function (ev) {
        const msg = JSON.parse(ev.data);
        if (msg.id && msg.id !== playerId) {
          remotePeers[msg.id] = msg;
          if (onPeerUpdate) onPeerUpdate(remotePeers);
        }
      };
    } catch (e) {}

    return { roomId: roomId, online: true };
  }

  function broadcastState(state) {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    socket.send(
      JSON.stringify({
        id: playerId,
        name: playerName,
        t: state.t,
        lane: state.lane,
        speed: state.speed,
        vehicle: state.vehicle
      })
    );
  }

  function disconnect() {
    if (socket) {
      socket.close();
      socket = null;
    }
  }

  return {
    connect: connect,
    broadcastState: broadcastState,
    disconnect: disconnect,
    getPeers: function () { return remotePeers; }
  };
})();
