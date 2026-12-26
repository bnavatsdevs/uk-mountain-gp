import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { godRayShader } from "../shaders/god-rays";
export class GodRayPass extends ShaderPass { constructor(){super(godRayShader);} setSunPosition(x:number,y:number):void{this.uniforms.uLightPosition.value.set?.(x,y);if(!this.uniforms.uLightPosition.value.set)this.uniforms.uLightPosition.value={x,y};} }
