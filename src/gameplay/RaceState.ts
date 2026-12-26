export type RacePhase = "GRID" | "COUNTDOWN" | "RACING" | "FINISHED" | "PAUSED";

export interface RaceSnapshot {
  readonly phase: RacePhase; readonly elapsed: number; readonly countdown: number;
  readonly position: number; readonly lap: number; readonly finishedAt: number | null;
}

export class RaceState {
  private phase: RacePhase = "GRID";
  private elapsed = 0;
  private countdown = 3;
  private position = 1;
  private lap = 1;
  private finishedAt: number | null = null;

  startCountdown(): void { if (this.phase === "GRID") this.phase = "COUNTDOWN"; }
  pause(): void { if (this.phase === "RACING" || this.phase === "COUNTDOWN") this.phase = "PAUSED"; }
  resume(): void { if (this.phase === "PAUSED") this.phase = this.countdown > 0 ? "COUNTDOWN" : "RACING"; }
  finish(now = Date.now()): void { if (this.phase === "RACING") { this.phase = "FINISHED"; this.finishedAt = now; } }

  update(dt: number): RaceSnapshot {
    if (this.phase === "COUNTDOWN") {
      this.countdown = Math.max(0, this.countdown - Math.max(0, dt));
      if (this.countdown === 0) this.phase = "RACING";
    } else if (this.phase === "RACING") this.elapsed += Math.max(0, dt);
    return this.snapshot();
  }

  setPosition(position: number): void { this.position = Math.max(1, Math.floor(position)); }
  setLap(lap: number): void { this.lap = Math.max(1, Math.floor(lap)); }
  snapshot(): RaceSnapshot {
    return { phase: this.phase, elapsed: this.elapsed, countdown: this.countdown, position: this.position, lap: this.lap, finishedAt: this.finishedAt };
  }
  reset(): void { this.phase = "GRID"; this.elapsed = 0; this.countdown = 3; this.position = 1; this.lap = 1; this.finishedAt = null; }
}
