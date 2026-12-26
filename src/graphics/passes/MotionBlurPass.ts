import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { motionBlurShader } from "../shaders/motion-blur";
export class MotionBlurPass extends ShaderPass { constructor(){super(motionBlurShader);} setVelocity(speed:number):void{this.uniforms.uVelocity.value=Math.max(0,Math.min(2,speed));this.enabled=speed>0.15;} }
