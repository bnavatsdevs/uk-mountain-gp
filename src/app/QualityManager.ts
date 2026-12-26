import { GAME_CONFIG, type QualityProfile, type QualityTier } from "./GameConfig";

export interface QualitySnapshot {
  readonly tier: QualityTier;
  readonly profile: QualityProfile;
  readonly averageFrameTime: number;
  readonly devicePixelRatio: number;
}

export class QualityManager {
  private tier: QualityTier;
  private frameSamples: number[] = [];
  private lastEvaluation = 0;
  private readonly listeners = new Set<(snapshot: QualitySnapshot) => void>();
  private readonly maxSamples = 90;

  constructor(initialTier?: QualityTier) {
    this.tier = initialTier ?? this.detectInitialTier();
  }

  private detectInitialTier(): QualityTier {
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
    const cores = navigator.hardwareConcurrency ?? 4;
    const mobile = matchMedia("(pointer: coarse)").matches;
    if (memory >= 8 && cores >= 8 && !mobile) return "BALANCED";
    if (memory <= 3 || cores <= 4 || mobile) return "PERFORMANCE";
    return "BALANCED";
  }

  getSnapshot(): QualitySnapshot {
    const profile = GAME_CONFIG.quality[this.tier];
    return {
      tier: this.tier,
      profile,
      averageFrameTime: this.averageFrameTime(),
      devicePixelRatio: Math.min(window.devicePixelRatio || 1, profile.pixelRatio)
    };
  }

  subscribe(listener: (snapshot: QualitySnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => this.listeners.delete(listener);
  }

  setTier(tier: QualityTier): void {
    if (tier === this.tier) return;
    this.tier = tier;
    this.emit();
  }

  recordFrame(frameTimeMs: number, now = performance.now()): void {
    if (!Number.isFinite(frameTimeMs) || frameTimeMs <= 0) return;
    this.frameSamples.push(frameTimeMs);
    if (this.frameSamples.length > this.maxSamples) this.frameSamples.shift();
    if (now - this.lastEvaluation < 2500 || this.frameSamples.length < 45) return;
    this.lastEvaluation = now;
    const average = this.averageFrameTime();
    if (average > 30 && this.tier !== "PERFORMANCE") {
      this.setTier(this.tier === "HIGH" ? "BALANCED" : "PERFORMANCE");
      this.frameSamples = [];
    } else if (average < 17 && this.tier === "PERFORMANCE") {
      this.setTier("BALANCED");
      this.frameSamples = [];
    } else if (average < 20 && this.tier === "BALANCED" && this.frameSamples.length >= this.maxSamples) {
      this.setTier("HIGH");
      this.frameSamples = [];
    }
  }

  private averageFrameTime(): number {
    if (this.frameSamples.length === 0) return 0;
    return this.frameSamples.reduce((sum, value) => sum + value, 0) / this.frameSamples.length;
  }

  private emit(): void {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) listener(snapshot);
  }
}
