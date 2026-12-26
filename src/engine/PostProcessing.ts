import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { QualityManager, type QualitySnapshot } from "../app/QualityManager";
import { HeatHazePass } from "../graphics/passes/HeatHazePass";
import { GodRayPass } from "../graphics/passes/GodRayPass";
import { MotionBlurPass } from "../graphics/passes/MotionBlurPass";
export class PostProcessing {
 readonly composer:EffectComposer;readonly heatHaze:HeatHazePass;readonly godRays:GodRayPass;readonly motionBlur:MotionBlurPass;
 private readonly scenePass:RenderPass;private enabled=false;private readonly unsubscribe:()=>void;
 constructor(renderer:THREE.WebGLRenderer,quality:QualityManager){
  this.composer=new EffectComposer(renderer);this.scenePass=new RenderPass(new THREE.Scene(),new THREE.Camera());
  this.heatHaze=new HeatHazePass();this.godRays=new GodRayPass();this.motionBlur=new MotionBlurPass();
  this.composer.addPass(this.scenePass);this.composer.addPass(this.heatHaze);this.composer.addPass(this.godRays);this.composer.addPass(this.motionBlur);
  this.unsubscribe=quality.subscribe(s=>this.applyQuality(s));
 }
 private applyQuality(s:QualitySnapshot):void{
  this.enabled=s.tier==="HIGH" && s.profile.postProcessing;this.heatHaze.enabled=s.tier==="HIGH";this.godRays.enabled=s.tier==="HIGH";this.motionBlur.enabled=s.tier==="HIGH";
  this.composer.setPixelRatio(Math.min(window.devicePixelRatio||1,s.profile.pixelRatio));
 }
 render(scene:THREE.Scene,camera:THREE.Camera,time:number,speed=0):void{
  this.scenePass.scene=scene;this.scenePass.camera=camera;this.heatHaze.update(time,1);this.motionBlur.setVelocity(speed);if(this.enabled)this.composer.render();
 }
 get isEnabled():boolean{return this.enabled;}
 dispose():void{this.unsubscribe();this.composer.dispose();}
}
