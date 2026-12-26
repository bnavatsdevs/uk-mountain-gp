import * as THREE from "three";
import { AtmosphericEnvironment } from "../engine/Environment";
import { createLighting } from "../engine/Lighting";
import { SceneManager } from "../engine/SceneManager";
import { ShadowManager } from "../engine/ShadowManager";
import { TrackManager } from "./TrackManager";
import { TrackSpline } from "./TrackSpline";
import { UttarakhandEnvironment } from "./UttarakhandEnvironment";
import { DEHRADUN_MUSSOORIE } from "./stages/DehradunMussoorie";
import { RISHIKESH_DEVPRAYAG } from "./stages/RishikeshDevprayag";
import { DHANAULTI_TEHRI } from "./stages/DhanaultiTehri";

export type UttarakhandStageId = "dehradun-mussoorie" | "rishikesh-devprayag" | "dhanaulti-tehri";

export interface StageDefinition {
  readonly id: UttarakhandStageId;
  readonly name: string;
  readonly subtitle: string;
  readonly elevation: string;
  readonly points: typeof DEHRADUN_MUSSOORIE;
  readonly environmentSeed: number;
}

export const UTTARAKHAND_STAGES: readonly StageDefinition[] = [
  { id: "dehradun-mussoorie", name: "DEHRADUN → MUSSOORIE", subtitle: "THE QUEEN OF HILLS", elevation: "450–2,005 M", points: DEHRADUN_MUSSOORIE, environmentSeed: 11 },
  { id: "rishikesh-devprayag", name: "RISHIKESH → DEVPRAYAG", subtitle: "THE EMERALD CONFLUENCE", elevation: "340–830 M", points: RISHIKESH_DEVPRAYAG, environmentSeed: 29 },
  { id: "dhanaulti-tehri", name: "DHANAULTI → TEHRI RIDGE", subtitle: "THE HIGH HIMALAYAN RUN", elevation: "1,400–2,286 M", points: DHANAULTI_TEHRI, environmentSeed: 47 }
];

export interface BuiltWorld {
  readonly track: TrackManager;
  readonly roadside: UttarakhandEnvironment;
  readonly atmosphere: AtmosphericEnvironment;
  readonly shadows: ShadowManager;
  readonly stage: StageDefinition;
  update(delta: number): void;
  dispose(): void;
}

export class WorldBuilder {
  constructor(private readonly manager: SceneManager) {}

  build(stageId: UttarakhandStageId = "dehradun-mussoorie"): BuiltWorld {
    const stage = UTTARAKHAND_STAGES.find((item) => item.id === stageId) ?? UTTARAKHAND_STAGES[0];
    const spline = new TrackSpline(stage.points);
    const track = new TrackManager(spline, { width: 12, segments: 900 });
    const roadside = new UttarakhandEnvironment(spline, { seed: stage.environmentSeed, treeCount: 620 });
    const atmosphere = new AtmosphericEnvironment({ seed: stage.environmentSeed, cloudCount: 24 });
    const lighting = createLighting(this.manager.scene);
    atmosphere.attachToCamera(this.manager.camera);
    const terrain = this.createTerrain(spline, stage.environmentSeed);
    this.manager.add(track.group);
    this.manager.add(roadside.group);
    this.manager.add(terrain);
    const shadows = new ShadowManager(this.manager.camera, this.manager.scene);
    track.group.traverse((object) => {
      if (object instanceof THREE.Mesh) shadows.register(object.material);
    });
    roadside.group.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.InstancedMesh) shadows.register(object.material);
    });
    return {
      track, roadside, atmosphere, shadows, stage,
      update: (delta: number) => { atmosphere.update(delta); shadows.update(); },
      dispose: () => {
        this.manager.remove(track.group);
        this.manager.remove(roadside.group);
        this.manager.remove(terrain);
        this.manager.camera.remove(atmosphere.group);
        track.dispose();
        atmosphere.dispose();
        shadows.dispose();
        terrain.geometry.dispose();
        (terrain.material as THREE.Material).dispose();
        this.manager.remove(lighting.sun);
        this.manager.remove(lighting.sun.target);
        this.manager.remove(lighting.fill);
        this.manager.remove(lighting.ambient);
      }
    };
  }

  private createTerrain(track: TrackSpline, seed: number): THREE.Mesh {
    const size = 2400;
    const segments = 180;
    const geometry = new THREE.PlaneGeometry(size, size, segments, segments);
    const positions = geometry.getAttribute("position");
    let state = seed;
    const noise = (): number => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
    for (let i = 0; i < positions.count; i += 1) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      const ridge = Math.sin(x * 0.012 + seed) * 18 + Math.cos(y * 0.009 + seed * 2) * 26;
      const detail = (noise() - 0.5) * 3.5;
      positions.setZ(i, ridge + detail);
    }
    geometry.rotateX(-Math.PI / 2);
    geometry.computeVertexNormals();
    const terrain = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({ color: 0x536f59, roughness: 1, metalness: 0, flatShading: false })
    );
    const midpoint = track.pointAt(0.5);
    terrain.position.set(midpoint.x, -8, midpoint.z);
    terrain.receiveShadow = true;
    terrain.castShadow = true;
    return terrain;
  }
}
