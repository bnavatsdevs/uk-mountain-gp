import * as THREE from "three";

export class SceneManager {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;

  constructor(aspect = window.innerWidth / Math.max(1, window.innerHeight)) {
    this.scene.background = new THREE.Color(0x9dbbc7);
    this.scene.fog = new THREE.FogExp2(0xa9c2c8, 0.00022);
    this.camera = new THREE.PerspectiveCamera(66, aspect, 0.1, 7000);
    this.camera.position.set(0, 7, 18);
    this.camera.lookAt(0, 1, -18);
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  add(object: THREE.Object3D): void { this.scene.add(object); }
  remove(object: THREE.Object3D): void { this.scene.remove(object); }
}
