import * as THREE from "three";

export interface EnvironmentOptions {
  readonly seed?: number;
  readonly cloudCount?: number;
  readonly mountainRadius?: number;
}

function seeded(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export class AtmosphericEnvironment {
  readonly group = new THREE.Group();
  private readonly sky = new THREE.Mesh(
    new THREE.SphereGeometry(4800, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        zenith: { value: new THREE.Color(0x23617c) },
        horizon: { value: new THREE.Color(0xd5e7e5) },
        sunTint: { value: new THREE.Color(0xffe9c4) },
        sunDirection: { value: new THREE.Vector3(-0.42, 0.34, -0.84).normalize() }
      },
      vertexShader: `varying vec3 vWorldDirection;
        void main(){ vec4 world=modelMatrix*vec4(position,1.0); vWorldDirection=normalize(world.xyz-cameraPosition); gl_Position=projectionMatrix*viewMatrix*world; }`,
      fragmentShader: `uniform vec3 zenith; uniform vec3 horizon; uniform vec3 sunTint; uniform vec3 sunDirection; varying vec3 vWorldDirection;
        void main(){ float h=clamp(normalize(vWorldDirection).y*0.5+0.5,0.0,1.0); vec3 sky=mix(horizon,zenith,smoothstep(0.12,0.92,h)); float sun=pow(max(dot(normalize(vWorldDirection),normalize(sunDirection)),0.0),420.0); float glow=pow(max(dot(normalize(vWorldDirection),normalize(sunDirection)),0.0),12.0); gl_FragColor=vec4(sky+sunTint*(sun*2.2+glow*0.16),1.0); }`
    })
  );
  private readonly cloudGroup = new THREE.Group();
  private readonly mountainGroup = new THREE.Group();

  constructor(options: EnvironmentOptions = {}) {
    const random = seeded(options.seed ?? 41);
    this.group.add(this.sky, this.cloudGroup, this.mountainGroup);
    this.createSun();
    this.createClouds(options.cloudCount ?? 22, random);
    this.createHimalayanBackdrop(options.mountainRadius ?? 1900, random);
  }

  attachToCamera(camera: THREE.Camera): void {
    camera.add(this.group);
    this.group.position.set(0, 0, 0);
  }

  private createSun(): void {
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(34, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff1d2, fog: false })
    );
    sun.position.set(-1550, 1050, -3000);
    this.group.add(sun);
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(74, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0xffe6bd, transparent: true, opacity: 0.12, depthWrite: false, fog: false })
    );
    halo.position.copy(sun.position);
    this.group.add(halo);
  }

  private createClouds(count: number, random: () => number): void {
    const material = new THREE.MeshStandardMaterial({ color: 0xf3f7f3, roughness: 1, transparent: true, opacity: 0.76, depthWrite: false, fog: false });
    const puff = new THREE.SphereGeometry(1, 10, 7);
    for (let i = 0; i < count; i += 1) {
      const cloud = new THREE.Group();
      const width = 30 + random() * 65;
      const puffs = 4 + Math.floor(random() * 5);
      for (let j = 0; j < puffs; j += 1) {
        const mesh = new THREE.Mesh(puff, material);
        mesh.position.set((j - puffs / 2) * width * 0.17, random() * 7, random() * 12);
        mesh.scale.set(width * (0.12 + random() * 0.09), 8 + random() * 10, 12 + random() * 10);
        cloud.add(mesh);
      }
      cloud.position.set((random() - 0.5) * 1800, 120 + random() * 260, -350 - random() * 1500);
      this.cloudGroup.add(cloud);
    }
  }

  private createHimalayanBackdrop(radius: number, random: () => number): void {
    const rockMaterial = new THREE.MeshStandardMaterial({ color: 0x536d70, roughness: 1, vertexColors: true, fog: false });
    const snowMaterial = new THREE.MeshStandardMaterial({ color: 0xf3f5f1, roughness: 0.92, flatShading: true, fog: false });
    for (let i = 0; i < 34; i += 1) {
      const angle = (i / 34) * Math.PI * 2;
      const height = 170 + random() * 340;
      const geometry = new THREE.ConeGeometry(110 + random() * 120, height, 7, 5);
      const position = geometry.getAttribute("position");
      const colors: number[] = [];
      const base = new THREE.Color().setHSL(0.49 + random() * 0.035, 0.16, 0.3 + random() * 0.12);
      for (let v = 0; v < position.count; v += 1) {
        const c = base.clone().multiplyScalar(0.82 + random() * 0.32);
        colors.push(c.r, c.g, c.b);
      }
      geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      const peak = new THREE.Mesh(geometry, rockMaterial);
      peak.position.set(Math.cos(angle) * radius, height * 0.5 - 20, -1200 + Math.sin(angle) * radius * 0.55);
      peak.rotation.y = random() * Math.PI;
      this.mountainGroup.add(peak);

      const snowCap = new THREE.Mesh(new THREE.ConeGeometry(78 + random() * 55, height * 0.3, 7, 2), snowMaterial);
      snowCap.position.copy(peak.position);
      snowCap.position.y += height * 0.34;
      snowCap.scale.x = 0.72;
      snowCap.scale.z = 0.72;
      this.mountainGroup.add(snowCap);
    }
  }

  update(delta: number): void {
    this.cloudGroup.position.x = Math.sin(performance.now() * 0.000012) * 18;
    this.cloudGroup.position.y += Math.sin(performance.now() * 0.00018) * delta * 0.05;
  }

  dispose(): void {
    this.group.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => material.dispose());
      }
    });
  }
}
