export type QualityTier = "HIGH" | "BALANCED" | "PERFORMANCE";

export interface QualityProfile {
  readonly pixelRatio: number;
  readonly antialias: boolean;
  readonly shadows: boolean;
  readonly shadowMapSize: number;
  readonly environmentResolution: number;
  readonly reflectionUpdateFrames: number;
  readonly particleBudget: number;
  readonly postProcessing: boolean;
  readonly volumetrics: boolean;
  readonly targetFrameRate: number;
}

export const GAME_CONFIG = Object.freeze({
  title: "UTTARAKHAND GP",
  version: "1.0.0",
  renderer: Object.freeze({
    requiredContext: "webgl2" as const,
    powerPreference: "high-performance" as const,
    maxPixelRatio: 1.75,
    clearColor: 0x071116,
    toneMappingExposure: 1.0
  }),
  multiplayer: Object.freeze({ minPlayers: 2, maxPlayers: 10 }),
  quality: Object.freeze({
    HIGH: Object.freeze({
      pixelRatio: 1.75, antialias: true, shadows: true, shadowMapSize: 2048,
      environmentResolution: 256, reflectionUpdateFrames: 2, particleBudget: 1800,
      postProcessing: true, volumetrics: true, targetFrameRate: 60
    }),
    BALANCED: Object.freeze({
      pixelRatio: 1.25, antialias: false, shadows: true, shadowMapSize: 1024,
      environmentResolution: 128, reflectionUpdateFrames: 6, particleBudget: 800,
      postProcessing: true, volumetrics: false, targetFrameRate: 45
    }),
    PERFORMANCE: Object.freeze({
      pixelRatio: 1, antialias: false, shadows: false, shadowMapSize: 512,
      environmentResolution: 64, reflectionUpdateFrames: 12, particleBudget: 250,
      postProcessing: false, volumetrics: false, targetFrameRate: 30
    })
  } satisfies Record<QualityTier, QualityProfile>)
});

export const QUALITY_TIERS: readonly QualityTier[] = ["HIGH", "BALANCED", "PERFORMANCE"];
