import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { createAutomotivePaint } from "../graphics/shaders/automotive-paint";
import { Vehicle } from "../vehicles/Vehicle";

export interface AssetManagerOptions {
  dracoPath?: string; basisPath?: string; onProgress?: (ratio: number) => void;
}

export class AssetManager {
  private readonly loading = new THREE.LoadingManager();
  private readonly gltf: GLTFLoader;
  private readonly draco: DRACOLoader;
  private readonly ktx2: KTX2Loader;
  private readonly cache = new Map<string, THREE.Group>();

  constructor(renderer: THREE.WebGLRenderer, options: AssetManagerOptions = {}) {
    this.draco = new DRACOLoader(this.loading).setDecoderPath(options.dracoPath ?? "/draco/");
    this.ktx2 = new KTX2Loader(this.loading).setTranscoderPath(options.basisPath ?? "/basis/").detectSupport(renderer);
    this.gltf = new GLTFLoader(this.loading).setDRACOLoader(this.draco).setKTX2Loader(this.ktx2);
    if (options.onProgress) this.loading.onProgress = (_url, loaded, total) => options.onProgress?.(total ? loaded / total : 0);
  }

  async loadVehicle(kind: "car" | "bike", path = "/assets/" + kind + ".glb"): Promise<THREE.Group> {
    const cached = this.cache.get(path);
    if (cached) return cached.clone(true);
    try {
      const asset: GLTF = await this.gltf.loadAsync(path);
      const model = asset.scene;
      model.traverse((node) => {
        if (node instanceof THREE.Mesh) {
          node.castShadow = true; node.receiveShadow = true;
          node.frustumCulled = true;
        }
      });
      this.normalizeModel(model, kind);
      this.cache.set(path, model);
      return model.clone(true);
    } catch {
      return this.createProceduralFallback(kind);
    }
  }

  async attachVehicle(vehicle: Vehicle, kind: "car" | "bike"): Promise<void> {
    const model = await this.loadVehicle(kind);
    vehicle.visual.clear();
    vehicle.visual.add(model);
  }

  private normalizeModel(model: THREE.Group, kind: "car" | "bike"): void {
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const targetLength = kind === "car" ? 4.25 : 2.25;
    const scale = targetLength / Math.max(size.x, size.z, 0.001);
    model.scale.setScalar(scale);
    const scaled = new THREE.Box3().setFromObject(model);
    model.position.y -= scaled.min.y;
    model.position.x -= (scaled.min.x + scaled.max.x) * 0.5;
    model.position.z -= (scaled.min.z + scaled.max.z) * 0.5;
  }

  private createProceduralFallback(kind: "car" | "bike"): THREE.Group {
    return kind === "car" ? this.createCarFallback() : this.createBikeFallback();
  }

  private createCarFallback(): THREE.Group {
    const group = new THREE.Group();
    const paint = createAutomotivePaint({ color: 0x00b9c8 });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x0b2028, metalness: 0.35, roughness: 0.12, transmission: 0.18, transparent: true, opacity: 0.94 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x101719, roughness: 0.74 });
    const metal = new THREE.MeshStandardMaterial({ color: 0x9aaeb0, metalness: 0.82, roughness: 0.24 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.58, 4.05), paint);
    body.position.y = 0.68; body.castShadow = true; group.add(body);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.18, 1.18), paint);
    hood.position.set(0, 0.97, -1.28); group.add(hood);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.72, 1.8), glass);
    cabin.position.set(0, 1.27, -0.15); cabin.castShadow = true; group.add(cabin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 1.28), paint);
    roof.position.set(0, 1.66, -0.18); group.add(roof);
    for (const x of [-0.99, 0.99]) for (const z of [-1.35, 1.35]) {
      const wheel = new THREE.Group();
      const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.28, 32), dark);
      tyre.rotation.z = Math.PI / 2; wheel.add(tyre);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.3, 24), metal);
      rim.rotation.z = Math.PI / 2; wheel.add(rim);
      wheel.position.set(x, 0.43, z); group.add(wheel);
    }
    for (const x of [-0.62, 0.62]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.06), new THREE.MeshBasicMaterial({ color: 0xd9f5ff }));
      lamp.position.set(x, 0.78, -2.04); group.add(lamp);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.06), new THREE.MeshBasicMaterial({ color: 0xff243b }));
      tail.position.set(x, 0.76, 2.04); group.add(tail);
    }
    return group;
  }

  private createBikeFallback(): THREE.Group {
    const group = new THREE.Group();
    const paint = createAutomotivePaint({ color: 0x00c5d5, metalness: 0.76 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x111719, roughness: 0.8 });
    const metal = new THREE.MeshStandardMaterial({ color: 0xa8b6b7, metalness: 0.88, roughness: 0.22 });
    for (const z of [-0.82, 0.82]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.075, 12, 28), dark);
      wheel.position.set(0, 0.42, z); group.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 16), metal);
      hub.rotation.z = Math.PI / 2; hub.position.set(0, 0.42, z); group.add(hub);
    }
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.35, 10), metal);
    frame.rotation.x = Math.PI / 2; frame.position.set(0, 0.75, 0); group.add(frame);
    const tank = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 16), paint);
    tank.scale.set(0.78, 0.72, 1.1); tank.position.set(0, 1.05, -0.22); group.add(tank);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.72), dark);
    seat.position.set(0, 1.02, 0.38); group.add(seat);
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.92, 10), metal);
    fork.position.set(0, 0.82, -0.7); fork.rotation.x = -0.18; group.add(fork);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.78, 10), metal);
    handle.rotation.z = Math.PI / 2; handle.position.set(0, 1.35, -0.82); group.add(handle);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.85, 12), metal);
    exhaust.rotation.x = Math.PI / 2; exhaust.position.set(0.22, 0.55, 0.6); group.add(exhaust);
    return group;
  }

  dispose(): void {
    this.cache.forEach((model) => model.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        node.geometry.dispose();
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        materials.forEach((material) => material.dispose());
      }
    }));
    this.cache.clear(); this.draco.dispose(); this.ktx2.dispose();
  }
}
