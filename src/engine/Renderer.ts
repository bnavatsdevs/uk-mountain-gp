import * as THREE from "three";
import { GAME_CONFIG } from "../app/GameConfig";
import { QualityManager, type QualitySnapshot } from "../app/QualityManager";
import { PostProcessing } from "./PostProcessing";
export class GameRenderer {
 readonly renderer:THREE.WebGLRenderer; readonly postProcessing:PostProcessing; private readonly unsubscribe:()=>void; private resizeObserver?:ResizeObserver; private frameTime=0;
 constructor(readonly canvas:HTMLCanvasElement,quality:QualityManager){
  const profile=quality.getSnapshot().profile;const context=canvas.getContext("webgl2",{alpha:false,antialias:profile.antialias,depth:true,stencil:false,powerPreference:GAME_CONFIG.renderer.powerPreference,premultipliedAlpha:false,preserveDrawingBuffer:false});
  if(!context)throw new Error("WebGL2 is required to render UTTARAKHAND GP.");
  this.renderer=new THREE.WebGLRenderer({canvas,context,antialias:profile.antialias});this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=GAME_CONFIG.renderer.toneMappingExposure;this.renderer.shadowMap.enabled=profile.shadows;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.setClearColor(0x9dbbc7,1);this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,profile.pixelRatio));
  this.postProcessing=new PostProcessing(this.renderer,quality);this.unsubscribe=quality.subscribe(s=>this.applyQuality(s));this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(canvas);window.addEventListener("resize",this.resize);this.resize();
 }
 private applyQuality(s:QualitySnapshot):void{this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,s.profile.pixelRatio));this.renderer.shadowMap.enabled=s.profile.shadows;this.resize();}
 resize=():void=>{const w=Math.max(1,this.canvas.clientWidth),h=Math.max(1,this.canvas.clientHeight);this.renderer.setSize(w,h,false);this.postProcessing.composer.setSize(w,h);};
 render(scene:THREE.Scene,camera:THREE.Camera,delta=0,speed=0):void{this.frameTime+=delta; if(this.postProcessing.isEnabled)this.postProcessing.render(scene,camera,this.frameTime,speed);else this.renderer.render(scene,camera);}
 dispose():void{this.unsubscribe();this.resizeObserver?.disconnect();window.removeEventListener("resize",this.resize);this.postProcessing.dispose();this.renderer.dispose();}
}
