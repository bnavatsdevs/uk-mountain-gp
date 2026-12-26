import * as THREE from "three";
import { CheckpointSystem } from "./CheckpointSystem";
import { NitroSystem } from "./NitroSystem";
import { RaceState, type RaceSnapshot } from "./RaceState";
import type { Vehicle } from "../vehicles/Vehicle";

export interface RaceUpdate {
  readonly race: RaceSnapshot;
  readonly checkpoint: ReturnType<CheckpointSystem["getProgress"]>;
  readonly nitro: ReturnType<NitroSystem["getSnapshot"]>;
}

export class RaceManager {
  readonly state = new RaceState();
  readonly nitro = new NitroSystem();
  readonly checkpoints: CheckpointSystem;
  private readonly startPosition: THREE.Vector3;

  constructor(checkpointPositions: readonly THREE.Vector3[], startPosition = new THREE.Vector3()) {
    this.checkpoints = new CheckpointSystem(checkpointPositions);
    this.startPosition = startPosition.clone();
  }

  start(): void { this.state.startCountdown(); }
  update(vehicle: Vehicle, nitroInput: number, dt: number): RaceUpdate {
    const race = this.state.update(dt);
    const checkpoint = this.checkpoints.update(vehicle.root.position);
    const nitro = this.nitro.update(nitroInput, dt, vehicle.speed);
    if (checkpoint.completed && race.phase === "RACING") this.state.finish();
    return { race: this.state.snapshot(), checkpoint, nitro };
  }

  reset(vehicle?: Vehicle): void {
    this.state.reset(); this.nitro.refill(); this.checkpoints.reset();
    if (vehicle) vehicle.setPosition(this.startPosition);
  }
}
