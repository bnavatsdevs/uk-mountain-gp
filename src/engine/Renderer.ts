import * as THREE from "three";
import { GAME_CONFIG } from "../app/GameConfig";
import { QualityManager, type QualitySnapshot } from "../app/QualityManager";

export class GameRenderer {
  readonly renderer: THREE.WebGLRenderer;
  private readonly unsubscribe: () => void;
  private resizeObserver?: ResizeObserver;

  constructor(readonly canvas: HTMLCanvasElement, private readonly quality: QualityManager) {
    const profile = quality.getSnapshot().profile;
    const context = canvas.getContext("webgl2", {
      alpha: false, antialias: profile.antialias, depth: true, stencil: false,
      powerPreference: GAME_CONFIG.renderer.powerPreference, premultipliedAlpha: false,
      preserveDrawingBuffer: false
    });
    if (!context) throw new Error("WebGL2 is required to render UTTARAKHAND GP.");
    this.renderer = new THREE.WebGLRenderer({ canvas, context, antialias: profile.antialias });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = GAME_CONFIG.renderer.toneMappingExposure;
    this.renderer.shadowMap.enabled = profile.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0x9dbbc7, 1);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.pixelRatio));
    this.unsubscribe = quality.subscribe((snapshot) => this.applyQuality(snapshot));
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    window.addEventListener("resize", this.resize);
    this.resize();
  }

  private applyQuality(snapshot: QualitySnapshot): void {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, snapshot.profile.pixelRatio));
    this.renderer.shadowMap.enabled = snapshot.profile.shadows;
    this.resize();
  }

  resize = (): void => {
    const width = Math.max(1, this.canvas.clientWidth);
    const height = Math.max(1, this.canvas.clientHeight);
    this.renderer.setSize(width, height, false);
  };

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    this.renderer.render(scene, camera);
  }

  dispose(): void {
    this.unsubscribe();
    this.resizeObserver?.disconnect();
    window.removeEventListener("resize", this.resize);
    this.renderer.dispose();
  }
}
