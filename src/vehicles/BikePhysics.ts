import * as THREE from "three";
import { Vehicle } from "./Vehicle";
import type { DrivingInput } from "./CarPhysics";

export interface BikePhysicsConfig { mass?: number; engineForce?: number; maxSpeed?: number; maxLeanRadians?: number; }

export class BikePhysics {
  private readonly mass: number;
  private readonly engineForce: number;
  private readonly maxSpeed: number;
  private readonly maxLean: number;
  private yaw = 0;
  private lean = 0;

  constructor(config: BikePhysicsConfig = {}) {
    this.mass = config.mass ?? 205;
    this.engineForce = config.engineForce ?? 3100;
    this.maxSpeed = config.maxSpeed ?? 68;
    this.maxLean = config.maxLeanRadians ?? 0.72;
  }

  update(vehicle: Vehicle, input: DrivingInput, dt: number): void {
    const step = THREE.MathUtils.clamp(dt, 0, 0.05);
    const throttle = THREE.MathUtils.clamp(input.throttle, 0, 1);
    const brake = THREE.MathUtils.clamp(input.brake, 0, 1);
    const speed = vehicle.velocity.length();
    const forward = new THREE.Vector3(Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const longitudinal = forward.dot(vehicle.velocity);
    const force = throttle * this.engineForce * (1 + input.nitro * 0.45);
    const drag = 0.018 * longitudinal * Math.abs(longitudinal) + 5.5 * Math.sign(longitudinal);
    const nextSpeed = THREE.MathUtils.clamp(longitudinal + ((force - brake * 5200 - drag) / this.mass) * step, -5, this.maxSpeed);
    const steering = THREE.MathUtils.clamp(input.steering, -1, 1);
    const steerAuthority = THREE.MathUtils.clamp(Math.abs(nextSpeed) / 12, 0.08, 1.1);
    const yawRate = steering * steerAuthority * (0.65 + Math.abs(nextSpeed) * 0.022);
    this.yaw += yawRate * step;
    const targetLean = THREE.MathUtils.clamp(-yawRate * Math.abs(nextSpeed) / 22, -this.maxLean, this.maxLean);
    this.lean = THREE.MathUtils.damp(this.lean, targetLean, 7.5, step);
    const heading = new THREE.Vector3(Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    vehicle.velocity.copy(heading.multiplyScalar(nextSpeed));
    vehicle.root.position.addScaledVector(vehicle.velocity, step);
    vehicle.root.rotation.y = this.yaw;
    vehicle.visual.rotation.z = this.lean;
    vehicle.telemetry.speed = speed;
    vehicle.telemetry.rpm = 1100 + Math.abs(nextSpeed) * 135 + throttle * 1300;
    vehicle.telemetry.gear = THREE.MathUtils.clamp(Math.floor(Math.abs(nextSpeed) / 10) + 1, 1, 6);
    vehicle.telemetry.throttle = throttle; vehicle.telemetry.brake = brake;
    vehicle.telemetry.steering = steering; vehicle.telemetry.nitro = input.nitro;
    vehicle.telemetry.leanAngle = this.lean;
    vehicle.suspensionFront.update(brake * 9 + Math.abs(this.lean) * 5, step);
    vehicle.suspensionRear.update(throttle * 7, step);
  }

  reset(): void { this.yaw = 0; this.lean = 0; }
}
