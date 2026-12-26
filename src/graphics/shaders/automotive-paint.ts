import * as THREE from "three";

export interface AutomotivePaintOptions {
  color?: THREE.ColorRepresentation;
  metalness?: number;
  roughness?: number;
  clearcoat?: number;
  flakeIntensity?: number;
}

export function createAutomotivePaint(options: AutomotivePaintOptions = {}): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({
    color: options.color ?? 0x00c6d5,
    metalness: options.metalness ?? 0.88,
    roughness: options.roughness ?? 0.2,
    clearcoat: options.clearcoat ?? 1,
    clearcoatRoughness: 0.09,
    envMapIntensity: 1.35
  });
  const flakeIntensity = options.flakeIntensity ?? 0.22;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFlakeIntensity = { value: flakeIntensity };
    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      "#include <common>\nvarying vec3 vPaintView; varying vec3 vPaintNormal;"
    ).replace(
      "#include <worldpos_vertex>",
      "#include <worldpos_vertex>\nvPaintView = normalize(cameraPosition - worldPosition.xyz); vPaintNormal = normalize(mat3(modelMatrix) * objectNormal);"
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      "#include <common>\nuniform float uFlakeIntensity; varying vec3 vPaintView; varying vec3 vPaintNormal;\nfloat paintHash(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }"
    ).replace(
      "#include <color_fragment>",
      "#include <color_fragment>\nfloat facing = pow(1.0 - abs(dot(normalize(vPaintNormal),normalize(vPaintView))), 2.0); vec3 cell=floor(vPaintNormal*180.0 + gl_FragCoord.xyz*0.03); float flake=step(0.91,paintHash(cell)); diffuseColor.rgb *= 1.0 + flake*uFlakeIntensity*(0.25+facing); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(0.72,0.94,1.18), facing*0.22);"
    );
  };
  material.customProgramCacheKey = () => "automotive-paint-flake-angle-v1";
  return material;
}
