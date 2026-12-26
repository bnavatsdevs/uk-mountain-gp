import * as THREE from "three";

export interface LightingRig {
  readonly sun: THREE.DirectionalLight;
  readonly fill: THREE.HemisphereLight;
  readonly ambient: THREE.AmbientLight;
}

export function createLighting(scene: THREE.Scene): LightingRig {
  const ambient = new THREE.AmbientLight(0xc5dce0, 0.38);
  const fill = new THREE.HemisphereLight(0xd8efff, 0x34443b, 1.45);
  const sun = new THREE.DirectionalLight(0xffedcf, 3.1);
  sun.position.set(-420, 760, 280);
  sun.castShadow = true;
  sun.target.position.set(0, 0, -100);
  scene.add(ambient, fill, sun, sun.target);
  return { sun, fill, ambient };
}
