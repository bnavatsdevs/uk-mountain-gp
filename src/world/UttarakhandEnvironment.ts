import * as THREE from "three";
import { TrackSpline } from "./TrackSpline";

export interface RoadsideOptions {
  readonly treeCount?: number;
  readonly poleSpacing?: number;
  readonly seed?: number;
}

function randomSource(seed: number): () => number {
  let state = seed >>> 0;
  return () => { state = (state * 1103515245 + 12345) >>> 0; return state / 4294967296; };
}

export class UttarakhandEnvironment {
  readonly group = new THREE.Group();

  constructor(track: TrackSpline, options: RoadsideOptions = {}) {
    const random = randomSource(options.seed ?? 2026);
    this.createForest(track, options.treeCount ?? 560, random);
    this.createParapets(track, random);
    this.createDhabas(track, random);
    this.createElectricPoles(track, options.poleSpacing ?? 0.045);
    this.createGantries(track);
  }

  private createForest(track: TrackSpline, count: number, random: () => number): void {
    const trunkGeometry = new THREE.CylinderGeometry(0.16, 0.25, 4.2, 6);
    const canopyGeometry = new THREE.ConeGeometry(1.45, 6.8, 7, 3);
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x594536, roughness: 1 });
    const canopyMaterial = new THREE.MeshStandardMaterial({ color: 0x164b3e, roughness: 1, flatShading: true });
    const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, count);
    const crowns = new THREE.InstancedMesh(canopyGeometry, canopyMaterial, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i += 1) {
      const progress = random();
      const frame = track.frameAt(progress);
      const side = random() > 0.5 ? 1 : -1;
      const distance = 15 + random() * 115;
      dummy.position.copy(frame.point).addScaledVector(frame.right, side * distance);
      dummy.position.y += 2.1;
      dummy.rotation.y = random() * Math.PI * 2;
      const scale = 0.72 + random() * 0.8;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.y += 4.2 * scale;
      dummy.scale.set(scale, scale * (0.85 + random() * 0.45), scale);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
    }
    trunks.castShadow = crowns.castShadow = true;
    trunks.receiveShadow = crowns.receiveShadow = true;
    this.group.add(trunks, crowns);
  }

  private createParapets(track: TrackSpline, random: () => number): void {
    const material = new THREE.MeshStandardMaterial({ color: 0x85877e, roughness: 1 });
    const geometry = new THREE.BoxGeometry(0.7, 1.05, 3.4);
    const blocks = new THREE.InstancedMesh(geometry, material, 440);
    const dummy = new THREE.Object3D();
    let index = 0;
    for (let i = 0; i < 220; i += 1) {
      const frame = track.frameAt(i / 219);
      for (const side of [-1, 1]) {
        dummy.position.copy(frame.point).addScaledVector(frame.right, side * 7.5);
        dummy.position.y += 0.45;
        dummy.rotation.y = Math.atan2(frame.tangent.x, frame.tangent.z);
        dummy.scale.set(1, 0.82 + random() * 0.3, 1);
        dummy.updateMatrix();
        blocks.setMatrixAt(index++, dummy.matrix);
      }
    }
    blocks.count = index;
    blocks.castShadow = blocks.receiveShadow = true;
    this.group.add(blocks);
  }

  private createDhabas(track: TrackSpline, random: () => number): void {
    const locations = [0.16, 0.38, 0.64, 0.86];
    for (let i = 0; i < locations.length; i += 1) {
      const frame = track.frameAt(locations[i]);
      const side = i % 2 === 0 ? -1 : 1;
      const dhaba = new THREE.Group();
      const wall = new THREE.Mesh(new THREE.BoxGeometry(8, 3.1, 5.5), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xc4b18e : 0xb5a78e, roughness: 1 }));
      wall.position.y = 1.55;
      wall.castShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(5.4, 2.2, 4), new THREE.MeshStandardMaterial({ color: 0x344b48, roughness: 0.92 }));
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 4.05;
      roof.castShadow = true;
      const awning = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.18, 1.8), new THREE.MeshStandardMaterial({ color: 0x0b8b83, roughness: 0.75 }));
      awning.position.set(0, 2.65, 3.25);
      dhaba.add(wall, roof, awning);
      dhaba.position.copy(frame.point).addScaledVector(frame.right, side * (15 + random() * 4));
      dhaba.rotation.y = Math.atan2(frame.tangent.x, frame.tangent.z);
      this.group.add(dhaba);
    }
  }

  private createElectricPoles(track: TrackSpline, spacing: number): void {
    const poleCount = Math.max(8, Math.floor(1 / spacing));
    const poleGeometry = new THREE.CylinderGeometry(0.12, 0.18, 9, 7);
    const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x6c7773, roughness: 0.8, metalness: 0.25 });
    const poles = new THREE.InstancedMesh(poleGeometry, poleMaterial, poleCount * 2);
    const crossbarGeometry = new THREE.BoxGeometry(2.8, 0.12, 0.18);
    const crossbars = new THREE.InstancedMesh(crossbarGeometry, poleMaterial, poleCount * 2);
    const dummy = new THREE.Object3D();
    let index = 0;
    for (let i = 0; i < poleCount; i += 1) {
      const frame = track.frameAt(i / Math.max(1, poleCount - 1));
      const side = i % 2 ? 1 : -1;
      dummy.position.copy(frame.point).addScaledVector(frame.right, side * 11);
      dummy.position.y += 4.5;
      dummy.updateMatrix();
      poles.setMatrixAt(index, dummy.matrix);
      dummy.position.y += 3.8;
      dummy.rotation.y = Math.atan2(frame.tangent.x, frame.tangent.z);
      dummy.updateMatrix();
      crossbars.setMatrixAt(index, dummy.matrix);
      index += 1;
    }
    poles.count = crossbars.count = index;
    poles.castShadow = crossbars.castShadow = true;
    this.group.add(poles, crossbars);
  }

  private createGantries(track: TrackSpline): void {
    for (const progress of [0.035, 0.5, 0.965]) {
      const frame = track.frameAt(progress);
      const gantry = new THREE.Group();
      const metal = new THREE.MeshStandardMaterial({ color: 0x9aa8a5, metalness: 0.72, roughness: 0.34 });
      const post = new THREE.BoxGeometry(0.38, 8.2, 0.38);
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(post, metal);
        leg.position.set(side * 7.6, 4.1, 0);
        leg.castShadow = true;
        gantry.add(leg);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(16, 0.5, 0.55), metal);
      beam.position.y = 8.1;
      beam.castShadow = true;
      gantry.add(beam);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.5, 0.28), new THREE.MeshStandardMaterial({ color: 0x082b31, emissive: 0x003a43, roughness: 0.45 }));
      sign.position.set(0, 7.05, 0.35);
      gantry.add(sign);
      gantry.position.copy(frame.point);
      gantry.rotation.y = Math.atan2(frame.tangent.x, frame.tangent.z);
      this.group.add(gantry);
    }
  }
}
