import * as THREE from "three";

export interface TrackPoint { readonly x: number; readonly y: number; readonly z: number; }

export class TrackSpline {
  readonly curve: THREE.CatmullRomCurve3;
  readonly length: number;

  constructor(points: readonly TrackPoint[], closed = false) {
    if (points.length < 4) throw new Error("A mountain track requires at least four control points.");
    this.curve = new THREE.CatmullRomCurve3(
      points.map((point) => new THREE.Vector3(point.x, point.y, point.z)),
      closed,
      "catmullrom",
      0.42
    );
    this.curve.arcLengthDivisions = Math.max(400, points.length * 100);
    this.curve.updateArcLengths();
    this.length = this.curve.getLength();
  }

  pointAt(progress: number): THREE.Vector3 { return this.curve.getPointAt(THREE.MathUtils.clamp(progress, 0, 1)); }
  tangentAt(progress: number): THREE.Vector3 { return this.curve.getTangentAt(THREE.MathUtils.clamp(progress, 0, 1)).normalize(); }
  frameAt(progress: number): { point: THREE.Vector3; tangent: THREE.Vector3; right: THREE.Vector3; up: THREE.Vector3 } {
    const tangent = this.tangentAt(progress);
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
    if (right.lengthSq() < 0.001) right.set(1, 0, 0);
    up.crossVectors(right, tangent).normalize();
    return { point: this.pointAt(progress), tangent, right, up };
  }
}
