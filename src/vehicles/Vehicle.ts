import * as THREE from "three";
import { Suspension } from "./Suspension";

export type VehicleKind = "car" | "bike";
export interface VehicleTelemetry {
  speed: number; rpm: number; gear: number; steering: number; throttle: number;
  brake: number; nitro: number; driftAngle: number; leanAngle: number;
}

export class Vehicle {
  readonly root = new THREE.Group();
  readonly visual = new THREE.Group();
  readonly velocity = new THREE.Vector3();
  readonly forward = new THREE.Vector3(0, 0, -1);
  readonly suspensionFront = new Suspension();
  readonly suspensionRear = new Suspension();
  readonly telemetry: VehicleTelemetry = {
    speed: 0, rpm: 900, gear: 1, steering: 0, throttle: 0, brake: 0, nitro: 0, driftAngle: 0, leanAngle: 0
  };
  mass: number;
  wheelBase: number;
  kind: VehicleKind;
  private readonly initialPosition = new THREE.Vector3();

  constructor(kind: VehicleKind, mass: number, wheelBase: number) {
    this.kind = kind; this.mass = mass; this.wheelBase = wheelBase;
    this.root.add(this.visual);
    this.root.position.y = 0.2;
    this.initialPosition.copy(this.root.position);
  }

  setPosition(position: THREE.Vector3): void { this.root.position.copy(position); }
  reset(): void {
    this.root.position.copy(this.initialPosition);
    this.root.rotation.set(0, 0, 0);
    this.velocity.set(0, 0, 0);
    Object.assign(this.telemetry, { speed: 0, rpm: 900, gear: 1, steering: 0, throttle: 0, brake: 0, nitro: 0, driftAngle: 0, leanAngle: 0 });
    this.suspensionFront.reset(); this.suspensionRear.reset();
  }
  get speed(): number { return this.velocity.length(); }
}
