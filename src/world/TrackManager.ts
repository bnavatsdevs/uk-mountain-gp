import * as THREE from "three";
import { TrackSpline } from "./TrackSpline";

export interface TrackBuildOptions {
  readonly width?: number;
  readonly segments?: number;
  readonly shoulderWidth?: number;
}

export class TrackManager {
  readonly group = new THREE.Group();
  readonly road: THREE.Mesh;
  readonly spline: TrackSpline;
  readonly width: number;

  constructor(spline: TrackSpline, options: TrackBuildOptions = {}) {
    this.spline = spline;
    this.width = options.width ?? 12;
    const segments = options.segments ?? 900;
    const shoulder = options.shoulderWidth ?? 2.2;
    this.road = new THREE.Mesh(
      this.createRibbon(segments, this.width, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x303a3d, roughness: 0.94, metalness: 0.04 })
    );
    this.road.receiveShadow = true;
    this.road.castShadow = true;
    this.group.add(this.road);
    const edgeMaterial = new THREE.MeshStandardMaterial({ color: 0x9da9a6, roughness: 0.82, metalness: 0.18 });
    const leftShoulder = new THREE.Mesh(this.createRibbon(segments, this.width + shoulder * 2, -0.015), new THREE.MeshStandardMaterial({ color: 0x7a817c, roughness: 1 }));
    leftShoulder.receiveShadow = true;
    leftShoulder.position.y = -0.025;
    this.group.add(leftShoulder);
    this.createRoadMarkings(segments);
    this.createGuardrails(segments, edgeMaterial);
  }

  private createRibbon(segments: number, width: number, lift: number): THREE.BufferGeometry {
    const vertices: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      const frame = this.spline.frameAt(t);
      for (const side of [-1, 1]) {
        const point = frame.point.clone().addScaledVector(frame.right, side * width * 0.5);
        point.y += lift;
        vertices.push(point.x, point.y, point.z);
        uvs.push(side === -1 ? 0 : 1, t * this.spline.length / 7);
      }
      if (i < segments) {
        const a = i * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  private createRoadMarkings(segments: number): void {
    const material = new THREE.MeshBasicMaterial({ color: 0xe4e2d4, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      const frame = this.spline.frameAt(t);
      if (i % 18 === 0) {
        points.push(frame.point.clone().addScaledVector(frame.up, 0.045));
      }
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material);
    this.group.add(line);
    for (const side of [-1, 1]) {
      const edgePoints: THREE.Vector3[] = [];
      for (let i = 0; i <= segments; i += 1) {
        const frame = this.spline.frameAt(i / segments);
        edgePoints.push(frame.point.clone().addScaledVector(frame.right, side * (this.width * 0.48)).addScaledVector(frame.up, 0.04));
      }
      this.group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(edgePoints), new THREE.LineBasicMaterial({ color: 0x9db5b4, transparent: true, opacity: 0.55 })));
    }
  }

  private createGuardrails(segments: number, material: THREE.Material): void {
    const postGeometry = new THREE.BoxGeometry(0.12, 0.85, 0.12);
    const railGeometry = new THREE.BoxGeometry(0.12, 0.16, 2.4);
    for (const side of [-1, 1]) {
      const posts = new THREE.InstancedMesh(postGeometry, material, Math.ceil(segments / 12));
      const rails = new THREE.InstancedMesh(railGeometry, material, Math.ceil(segments / 30));
      const dummy = new THREE.Object3D();
      let index = 0;
      for (let i = 0; i <= segments; i += 12) {
        const frame = this.spline.frameAt(i / segments);
        dummy.position.copy(frame.point).addScaledVector(frame.right, side * (this.width * 0.5 + 0.55));
        dummy.position.y += 0.45;
        dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), frame.tangent);
        dummy.updateMatrix();
        posts.setMatrixAt(index++, dummy.matrix);
      }
      posts.count = index;
      index = 0;
      for (let i = 0; i <= segments; i += 30) {
        const frame = this.spline.frameAt(i / segments);
        dummy.position.copy(frame.point).addScaledVector(frame.right, side * (this.width * 0.5 + 0.55));
        dummy.position.y += 0.78;
        dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), frame.tangent);
        dummy.updateMatrix();
        rails.setMatrixAt(index++, dummy.matrix);
      }
      rails.count = index;
      posts.castShadow = rails.castShadow = true;
      this.group.add(posts, rails);
    }
  }

  dispose(): void {
    this.group.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.InstancedMesh) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => material.dispose());
      }
    });
  }
}
