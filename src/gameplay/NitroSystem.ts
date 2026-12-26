import * as THREE from "three";

export interface NitroSnapshot { readonly charge: number; readonly active: boolean; readonly boost: number; }

export class NitroSystem {
  private charge = 1;
  private active = false;
  private readonly capacity = 1;
  private readonly drainRate = 0.34;
  private readonly rechargeRate = 0.105;

  update(requested: number, dt: number, speed: number): NitroSnapshot {
    const step = THREE.MathUtils.clamp(dt, 0, 0.05);
    this.active = requested > 0.1 && this.charge > 0.015 && speed > 4;
    if (this.active) this.charge = Math.max(0, this.charge - this.drainRate * step * requested);
    else this.charge = Math.min(this.capacity, this.charge + this.rechargeRate * step);
    return { charge: this.charge, active: this.active, boost: this.active ? requested * (0.45 + this.charge * 0.2) : 0 };
  }

  refill(): void { this.charge = this.capacity; this.active = false; }
  getSnapshot(): NitroSnapshot { return { charge: this.charge, active: this.active, boost: this.active ? 0.65 : 0 }; }
}
