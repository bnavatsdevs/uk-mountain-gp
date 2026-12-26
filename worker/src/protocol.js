export const MAX_PLAYERS = 10;
export const MIN_PLAYERS = 2;
export const ROOM_CODE_LENGTH = 4;
export const TYPES = Object.freeze({
  JOIN: "JOIN", WELCOME: "WELCOME", ROSTER: "ROSTER", PLAYER_STATE: "PLAYER_STATE",
  START_RACE: "START_RACE", RACE_STARTED: "RACE_STARTED", ERROR: "ERROR",
  PLAYER_LEFT: "PLAYER_LEFT", PING: "PING", PONG: "PONG"
});
const CODE = /^[A-Z0-9]{4}$/;
export function validRoomCode(value) { return typeof value === "string" && CODE.test(value); }
export function validMessage(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) || typeof value.type !== "string") return false;
  if (value.type === TYPES.JOIN) return typeof value.name === "string" && value.name.trim().length > 0 && value.name.length <= 20;
  if (value.type === TYPES.START_RACE) return true;
  if (value.type === TYPES.PING) return true;
  if (value.type === TYPES.PLAYER_STATE) {
    const p = value.state;
    if (!p || typeof p !== "object") return false;
    return ["x","y","z","rotationY","lane","speed","drift"].every(k => typeof p[k] === "number" && Number.isFinite(p[k])) &&
      typeof p.vehicle === "string" && p.vehicle.length <= 24;
  }
  return false;
}
export function jsonSocket(socket, payload) { socket.send(JSON.stringify(payload)); }
