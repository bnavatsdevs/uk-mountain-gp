import * as THREE from "three";
import { DriftController } from "./DriftController";
import { Vehicle } from "./Vehicle";

export interface DrivingInput { throttle: number; brake: number; steering: number; handbrake: boolean; nitro: number; }
export interface CarPhysicsConfig {
  mass?: number; engineForce?: number; brakeForce?: number; maxSpeed?: number;
  drag?: number; rollingResistance?: number; steeringRate?: number;
}

export class CarPhysics {
  readonly drift = new DriftController();
  private readonly config: Required<CarPhysicsConfig>;
  private yaw = 0;

  constructor(config: CarPhysicsConfig = {}) {
    this.config = {
      mass: config.mass ?? 1280, engineForce: config.engineForce ?? 9800,
      brakeForce: config.brakeForce ?? 15500, maxSpeed: config.maxSpeed ?? 82,
      drag: config.drag ?? 0.0027, rollingResistance: config.rollingResistance ?? 12,
      steeringRate: config.steeringRate ?? 2.2
    };
  }

  update(vehicle: Vehicle, input: DrivingInput, dt: number): void {
    const step = THREE.MathUtils.clamp(dt, 0, 0.05);
    const throttle = THREE.MathUtils.clamp(input.throttle, 0, 1);
    const brake = THREE.MathUtils.clamp(input.brake, 0, 1);
    const steering = THREE.MathUtils.clamp(input.steering, -1, 1);
    const forward = new THREE.Vector3(Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const speed = vehicle.velocity.dot(forward);
    const drift = this.drift.update({ steering, throttle, handbrake: input.handbrake, speed: Math.abs(speed) }, step);
    const engine = throttle * this.config.engineForce * (1 + THREE.MathUtils.clamp(input.nitro, 0, 1) * 0.65);
    const braking = Math.sign(speed || 1) * brake * this.config.brakeForce;
    const resistance = this.config.rollingResistance * Math.sign(speed) + this.config.drag * speed * Math.abs(speed) * this.config.mass;
    const acceleration = (engine - braking - resistance) / this.config.mass;
    const nextSpeed = THREE.MathUtils.clamp(speed + acceleration * step, -12, this.config.maxSpeed * (1 + input.nitro * 0.18));
    this.yaw += steering * this.config.steeringRate * THREE.MathUtils.clamp(Math.abs(nextSpeed) / 10, 0.12, 1.35) * drift.lateralGrip * step;
    const heading = new THREE.Vector3(Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const targetVelocity = heading.multiplyScalar(nextSpeed);
    vehicle.velocity.lerp(targetVelocity, 1 - Math.exp(-5.5 * step));
    vehicle.root.position.addScaledVector(vehicle.velocity, step);
    vehicle.root.rotation.y = this.yaw;
    vehicle.root.rotation.z = -steering * THREE.MathUtils.clamp(Math.abs(nextSpeed) / 50, 0, 0.16) + drift.angle * 0.18;
    vehicle.telemetry.speed = vehicle.speed;
    vehicle.telemetry.throttle = throttle; vehicle.telemetry.brake = brake;
    vehicle.telemetry.steering = steering; vehicle.telemetry.nitro = input.nitro;
    vehicle.telemetry.driftAngle = drift.angle;
    vehicle.telemetry.rpm = 900 + Math.abs(nextSpeed) * 105 + throttle * 1800;
    vehicle.telemetry.gear = THREE.MathUtils.clamp(Math.floor(Math.abs(nextSpeed) / 13) + 1, 1, 6);
    vehicle.suspensionFront.update(brake * 14 + Math.abs(steering) * 3, step);
    vehicle.suspensionRear.update(throttle * 12, step);
  }

  reset(): void { this.yaw = 0; this.drift.reset(); }
}
