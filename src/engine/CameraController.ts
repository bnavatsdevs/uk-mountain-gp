import * as THREE from "three";
import type { Vehicle } from "../vehicles/Vehicle";

export type CameraMode = "CHASE" | "WIDE" | "BONNET" | "BUMPER";

export class CameraController {
  readonly camera: THREE.PerspectiveCamera;
  mode: CameraMode = "CHASE";
  private readonly lookTarget = new THREE.Vector3();
  private readonly desiredPosition = new THREE.Vector3();
  private readonly offset = new THREE.Vector3();
  private readonly baseFov = 66;

  constructor(camera: THREE.PerspectiveCamera) { this.camera = camera; }

  setMode(mode: CameraMode): void { this.mode = mode; }

  cycleMode(): CameraMode {
    const modes: CameraMode[] = ["CHASE", "WIDE", "BONNET", "BUMPER"];
    this.mode = modes[(modes.indexOf(this.mode) + 1) % modes.length];
    return this.mode;
  }

  update(vehicle: Vehicle, dt: number): void {
    const step = THREE.MathUtils.clamp(dt, 0, 0.05);
    const speed = vehicle.speed;
    const forward = vehicle.forward.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), vehicle.root.rotation.y).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(forward, up).normalize();
    let target: THREE.Vector3;
    let fov = this.baseFov;
    switch (this.mode) {
      case "WIDE":
        target = vehicle.root.position.clone().addScaledVector(forward, -15).add(new THREE.Vector3(0, 10, 0));
        this.lookTarget.copy(vehicle.root.position).addScaledVector(forward, 7);
        fov = 78;
        break;
      case "BONNET":
        target = vehicle.root.position.clone().add(new THREE.Vector3(0, 1.42, 0)).addScaledVector(forward, 0.72);
        this.lookTarget.copy(target).addScaledVector(forward, 26);
        fov = 70;
        break;
      case "BUMPER":
        target = vehicle.root.position.clone().add(new THREE.Vector3(0, 0.48, 0)).addScaledVector(forward, 1.15);
        this.lookTarget.copy(target).addScaledVector(forward, 30);
        fov = 72;
        break;
      default:
        target = vehicle.root.position.clone().addScaledVector(forward, -7.2 - Math.min(speed * 0.055, 5)).add(new THREE.Vector3(0, 3.1 + Math.min(speed * 0.012, 1.2), 0));
        target.addScaledVector(right, -vehicle.telemetry.steering * 0.65);
        this.lookTarget.copy(vehicle.root.position).addScaledVector(forward, 8).add(new THREE.Vector3(0, 1.15, 0));
        fov = this.baseFov + Math.min(speed * 0.12, 13);
    }
    this.desiredPosition.copy(target);
    this.camera.position.lerp(this.desiredPosition, 1 - Math.exp(-5.5 * step));
    this.camera.lookAt(this.lookTarget);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, fov, 4, step);
    this.camera.updateProjectionMatrix();
  }
}
