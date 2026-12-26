import * as THREE from "three";
import { AssetManager } from "../engine/AssetManager";
import { Vehicle, type VehicleKind } from "./Vehicle";
import { CarPhysics } from "./CarPhysics";
import { BikePhysics } from "./BikePhysics";

export interface VehicleBundle {
  readonly vehicle: Vehicle;
  readonly physics: CarPhysics | BikePhysics;
  readonly kind: VehicleKind;
}

export class VehicleFactory {
  constructor(private readonly assets: AssetManager) {}

  async create(kind: VehicleKind, color?: THREE.ColorRepresentation): Promise<VehicleBundle> {
    const vehicle = new Vehicle(kind, kind === "car" ? 1280 : 205, kind === "car" ? 2.65 : 1.35);
    if (color !== undefined) vehicle.visual.userData.paintColor = color;
    await this.assets.attachVehicle(vehicle, kind);
    return {
      vehicle,
      physics: kind === "car" ? new CarPhysics() : new BikePhysics(),
      kind
    };
  }
}
