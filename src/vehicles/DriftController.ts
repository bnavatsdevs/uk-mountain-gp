import * as THREE from "three";

export interface DriftInput { steering: number; throttle: number; handbrake: boolean; speed: number; }
export interface DriftOutput { yawRate: number; lateralGrip: number; smoke: number; angle: number; }

export class DriftController {
  private angle = 0;
  update(input: DriftInput, dt: number): DriftOutput {
    const step = THREE.MathUtils.clamp(dt, 0, 0.05);
    const speedFactor = THREE.MathUtils.clamp(input.speed / 28, 0, 1);
    const initiating = input.handbrake || (input.throttle > 0.72 && Math.abs(input.steering) > 0.58 && speedFactor > 0.45);
    const target = initiating ? input.steering * (input.handbrake ? 0.72 : 0.48) * speedFactor : 0;
    this.angle = THREE.MathUtils.damp(this.angle, target, initiating ? 3.2 : 5.8, step);
    const intensity = THREE.MathUtils.clamp(Math.abs(this.angle) * 1.65, 0, 1);
    return {
      yawRate: input.steering * (0.25 + speedFactor * 0.95) + this.angle * 1.7,
      lateralGrip: THREE.MathUtils.lerp(1, 0.43, intensity),
      smoke: intensity * THREE.MathUtils.clamp(input.speed / 18, 0, 1),
      angle: this.angle
    };
  }
  reset(): void { this.angle = 0; }
}
