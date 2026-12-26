import * as THREE from "three";

export interface Checkpoint { readonly id: number; readonly position: THREE.Vector3; readonly radius: number; }
export interface CheckpointProgress { readonly current: number; readonly total: number; readonly completed: boolean; readonly fraction: number; }

export class CheckpointSystem {
  private index = 0;
  private armed = true;
  private readonly checkpoints: Checkpoint[];

  constructor(points: readonly THREE.Vector3[], radius = 12) {
    this.checkpoints = points.map((position, id) => ({ id, position: position.clone(), radius }));
  }

  update(position: THREE.Vector3): CheckpointProgress {
    const next = this.checkpoints[this.index];
    if (next && this.armed && position.distanceToSquared(next.position) <= next.radius * next.radius) { this.index += 1; this.armed = false; }
    else if (next && !this.armed && position.distanceToSquared(next.position) > next.radius * next.radius * 2.25) this.armed = true;
    return this.getProgress();
  }

  getProgress(): CheckpointProgress {
    const total = this.checkpoints.length;
    return { current: this.index, total, completed: this.index >= total, fraction: total ? this.index / total : 1 };
  }

  reset(): void { this.index = 0; this.armed = true; }
}
