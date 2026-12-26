import * as THREE from "three";

export interface SuspensionConfig {
  restLength?: number;
  stiffness?: number;
  damping?: number;
  maxTravel?: number;
}

export class Suspension {
  readonly restLength: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly maxTravel: number;
  compression = 0;
  velocity = 0;

  constructor(config: SuspensionConfig = {}) {
    this.restLength = config.restLength ?? 0.34;
    this.stiffness = config.stiffness ?? 38;
    this.damping = config.damping ?? 8.5;
    this.maxTravel = config.maxTravel ?? 0.22;
  }

  update(load: number, dt: number): number {
    const step = THREE.MathUtils.clamp(dt, 0, 0.05);
    const target = THREE.MathUtils.clamp(load / this.stiffness, -this.maxTravel, this.maxTravel);
    const acceleration = (target - this.compression) * this.stiffness - this.velocity * this.damping;
    this.velocity += acceleration * step;
    this.compression = THREE.MathUtils.clamp(this.compression + this.velocity * step, -this.maxTravel, this.maxTravel);
    return this.restLength - this.compression;
  }

  reset(): void { this.compression = 0; this.velocity = 0; }
}
