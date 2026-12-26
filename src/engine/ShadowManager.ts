import * as THREE from "three";
import { CSM } from "three/addons/csm/CSM.js";

export class ShadowManager {
  private readonly csm: CSM;
  private readonly materials = new Set<THREE.Material>();

  constructor(camera: THREE.PerspectiveCamera, scene: THREE.Scene, mapSize = 2048) {
    this.csm = new CSM({
      maxFar: 1800,
      cascades: 3,
      mode: "practical",
      shadowMapSize: mapSize,
      lightDirection: new THREE.Vector3(-1, -2.4, -0.7).normalize(),
      camera,
      parent: scene,
      shadowBias: -0.00012
    });
  }

  register(material: THREE.Material | THREE.Material[]): void {
    const list = Array.isArray(material) ? material : [material];
    for (const item of list) {
      if (this.materials.has(item)) continue;
      this.materials.add(item);
      this.csm.setupMaterial(item);
    }
  }

  update(): void { this.csm.update(); }
  dispose(): void {
    this.csm.remove();
    this.materials.clear();
  }
}
