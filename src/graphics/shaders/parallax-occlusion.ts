import * as THREE from "three";
export const parallaxOcclusionShader = {
 uniforms:{map:{value:null as THREE.Texture|null},heightMap:{value:null as THREE.Texture|null},heightScale:{value:0.035},steps:{value:24}},
 vertexShader:`varying vec2 vUv; varying vec3 vViewDir; void main(){vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vViewDir=normalize(-mv.xyz); gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform sampler2D map; uniform sampler2D heightMap; uniform float heightScale; uniform int steps; varying vec2 vUv; varying vec3 vViewDir; void main(){vec2 dir=normalize(vViewDir.xy+vec2(0.0001))*heightScale; float layer=1.0/float(steps); float depth=0.0; vec2 uv=vUv; float h=texture2D(heightMap,uv).r; for(int i=0;i<32;i++){if(i>=steps||depth>=h)break; uv-=dir*layer; depth+=layer; h=texture2D(heightMap,uv).r;} gl_FragColor=texture2D(map,uv);}`
} as const;
export function createParallaxMaterial(color:THREE.Texture,height:THREE.Texture):THREE.ShaderMaterial{return new THREE.ShaderMaterial({uniforms:{map:{value:color},heightMap:{value:height},heightScale:{value:0.035},steps:{value:24}},vertexShader:parallaxOcclusionShader.vertexShader,fragmentShader:parallaxOcclusionShader.fragmentShader});}
