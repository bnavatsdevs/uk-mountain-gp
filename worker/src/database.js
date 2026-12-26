const NAME_RE = /^[\\p{L}\\p{N} _.-]{1,24}$/u;
const STAGE_RE = /^[a-z0-9_-]{1,48}$/i;
const PLAYER_RE = /^[a-zA-Z0-9_-]{8,64}$/;

export function validPlayerId(value) { return typeof value === "string" && PLAYER_RE.test(value); }
export function validStageId(value) { return typeof value === "string" && STAGE_RE.test(value); }
export function validDisplayName(value) { return typeof value === "string" && NAME_RE.test(value.trim()); }

export async function upsertProfile(db, input) {
  const playerId = input.playerId;
  const displayName = input.displayName.trim();
  const avatarUrl = typeof input.avatarUrl === "string" && /^https:\/\//i.test(input.avatarUrl) ? input.avatarUrl.slice(0, 512) : null;
  const countryCode = typeof input.countryCode === "string" && /^[A-Z]{2}$/i.test(input.countryCode) ? input.countryCode.toUpperCase() : "IN";
  await db.prepare(`INSERT INTO profiles (player_id, display_name, avatar_url, country_code)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(player_id) DO UPDATE SET display_name=excluded.display_name,
    avatar_url=COALESCE(excluded.avatar_url, profiles.avatar_url),
    country_code=excluded.country_code, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')`)
    .bind(playerId, displayName, avatarUrl, countryCode).run();
  return db.prepare("SELECT player_id AS playerId, display_name AS displayName, avatar_url AS avatarUrl, country_code AS countryCode, created_at AS createdAt FROM profiles WHERE player_id = ?")
    .bind(playerId).first();
}

export async function saveLapRecord(db, input) {
  const result = await db.prepare("INSERT INTO lap_records (player_id, stage_id, lap_time_ms, vehicle_id, verified) VALUES (?, ?, ?, ?, ?)")
    .bind(input.playerId, input.stageId, input.lapTimeMs, input.vehicleId || "default", input.verified ? 1 : 0).run();
  return { id: result.meta?.last_row_id ?? null, playerId: input.playerId, stageId: input.stageId, lapTimeMs: input.lapTimeMs };
}

export async function getStageLeaderboard(db, stageId, limit = 50) {
  const safeLimit = Math.max(1, Math.min(100, Math.trunc(limit)));
  return db.prepare(`SELECT l.player_id AS playerId, p.display_name AS displayName,
    p.country_code AS countryCode, MIN(l.lap_time_ms) AS bestLapMs,
    COUNT(l.id) AS laps, MIN(l.recorded_at) AS firstRecordedAt
    FROM lap_records l JOIN profiles p ON p.player_id=l.player_id
    WHERE l.stage_id=? GROUP BY l.player_id
    ORDER BY bestLapMs ASC, firstRecordedAt ASC LIMIT ?`)
    .bind(stageId, safeLimit).all().then(result => result.results ?? []);
}

export async function saveRaceHistory(db, input) {
  const result = await db.prepare(`INSERT INTO race_history (race_id, player_id, stage_id, position, total_time_ms, best_lap_ms)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(race_id, player_id) DO UPDATE SET position=excluded.position,
    total_time_ms=excluded.total_time_ms, best_lap_ms=excluded.best_lap_ms`)
    .bind(input.raceId, input.playerId, input.stageId, input.position, input.totalTimeMs, input.bestLapMs ?? null).run();
  return { saved: result.success === true };
}

export async function getPlayerHistory(db, playerId, limit = 30) {
  const safeLimit = Math.max(1, Math.min(100, Math.trunc(limit)));
  return db.prepare(`SELECT race_id AS raceId, stage_id AS stageId, position,
    total_time_ms AS totalTimeMs, best_lap_ms AS bestLapMs, completed_at AS completedAt
    FROM race_history WHERE player_id=? ORDER BY completed_at DESC LIMIT ?`)
    .bind(playerId, safeLimit).all().then(result => result.results ?? []);
}
