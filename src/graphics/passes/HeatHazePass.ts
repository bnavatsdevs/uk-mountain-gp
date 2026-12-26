import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { heatHazeShader } from "../shaders/heat-haze";
export class HeatHazePass extends ShaderPass { constructor(){super(heatHazeShader);} update(time:number,intensity=1):void{this.uniforms.uTime.value=time;this.uniforms.uStrength.value=0.0015*Math.max(0,Math.min(2,intensity));} }
