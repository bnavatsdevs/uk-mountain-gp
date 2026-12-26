import { RaceRoom } from "./RaceRoom.js";
import { validRoomCode } from "./protocol.js";
import { upsertProfile, saveLapRecord, getStageLeaderboard, saveRaceHistory, getPlayerHistory, validPlayerId, validStageId, validDisplayName } from "./database.js";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin"
};
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}
function makeCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", bytes = crypto.getRandomValues(new Uint8Array(4));
  return [...bytes].map(b => chars[b % chars.length]).join("");
}
async function body(request) {
  try { return await request.json(); } catch { return null; }
}
function hasDb(env) { return Boolean(env.DB && typeof env.DB.prepare === "function"); }

export { RaceRoom };
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (url.pathname === "/health") return json({ ok: true, service: "uttarakhand-gp-multiplayer", database: hasDb(env), maxPlayers: 10 });

    if (url.pathname === "/api/rooms" && request.method === "POST") return json({ roomCode: makeCode() });

    if (url.pathname === "/api/profile" && request.method === "POST") {
      if (!hasDb(env)) return json({ error: "Database is not configured." }, 503);
      const data = await body(request);
      if (!data || !validPlayerId(data.playerId) || !validDisplayName(data.displayName)) return json({ error: "Valid playerId and displayName are required." }, 400);
      try { return json({ profile: await upsertProfile(env.DB, data) }, 201); }
      catch { return json({ error: "Could not save player profile." }, 500); }
    }

    if (url.pathname === "/api/lap" && request.method === "POST") {
      if (!hasDb(env)) return json({ error: "Database is not configured." }, 503);
      const data = await body(request);
      if (!data || !validPlayerId(data.playerId) || !validStageId(data.stageId) || !Number.isInteger(data.lapTimeMs) || data.lapTimeMs < 1000 || data.lapTimeMs > 3600000) return json({ error: "Valid playerId, stageId and lapTimeMs are required." }, 400);
      try {
        const profile = await env.DB.prepare("SELECT player_id FROM profiles WHERE player_id=?").bind(data.playerId).first();
        if (!profile) return json({ error: "Create a player profile before submitting a lap." }, 409);
        return json({ lap: await saveLapRecord(env.DB, data) }, 201);
      } catch { return json({ error: "Could not save lap record." }, 500); }
    }

    if (url.pathname === "/api/leaderboard" && request.method === "GET") {
      if (!hasDb(env)) return json({ error: "Database is not configured." }, 503);
      const stageId = url.searchParams.get("stage") || "";
      if (!validStageId(stageId)) return json({ error: "A valid stage query parameter is required." }, 400);
      try { return json({ stageId, entries: await getStageLeaderboard(env.DB, stageId, Number(url.searchParams.get("limit") || 50)) }); }
      catch { return json({ error: "Could not load leaderboard." }, 500); }
    }

    if (url.pathname === "/api/history" && request.method === "GET") {
      if (!hasDb(env)) return json({ error: "Database is not configured." }, 503);
      const playerId = url.searchParams.get("playerId") || "";
      if (!validPlayerId(playerId)) return json({ error: "A valid playerId query parameter is required." }, 400);
      try { return json({ playerId, races: await getPlayerHistory(env.DB, playerId, Number(url.searchParams.get("limit") || 30)) }); }
      catch { return json({ error: "Could not load race history." }, 500); }
    }

    if (url.pathname === "/api/history" && request.method === "POST") {
      if (!hasDb(env)) return json({ error: "Database is not configured." }, 503);
      const data = await body(request);
      if (!data || typeof data.raceId !== "string" || !/^[a-zA-Z0-9_-]{8,64}$/.test(data.raceId) ||
        !validPlayerId(data.playerId) || !validStageId(data.stageId) || !Number.isInteger(data.position) ||
        data.position < 1 || data.position > 10 || !Number.isInteger(data.totalTimeMs) || data.totalTimeMs < 1000) return json({ error: "Invalid completed race history payload." }, 400);
      try {
        const profile = await env.DB.prepare("SELECT player_id FROM profiles WHERE player_id=?").bind(data.playerId).first();
        if (!profile) return json({ error: "Create a player profile before saving race history." }, 409);
        return json({ history: await saveRaceHistory(env.DB, data) }, 201);
      } catch { return json({ error: "Could not save race history." }, 500); }
    }

    const room = url.searchParams.get("room")?.toUpperCase();
    if (request.headers.get("Upgrade") === "websocket" && validRoomCode(room)) {
      const id = env.RACE_ROOM.idFromName(room);
      return env.RACE_ROOM.get(id).fetch(request);
    }
    return json({ error: "Not found" }, 404);
  }
};
