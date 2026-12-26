import * as THREE from "three";
import "./../styles.css";
import { GAME_CONFIG } from "./app/GameConfig";
import { QualityManager } from "./app/QualityManager";
import { RoomManager } from "./multiplayer/RoomManager";
import { Lobby } from "./ui/Lobby";
import { HUD } from "./ui/HUD";
import { Minimap } from "./ui/Minimap";
import { TouchControls, type TouchInput } from "./ui/TouchControls";
import { CameraSelector, type CameraView } from "./ui/CameraSelector";
import { EngineAudio } from "./audio/EngineAudio";

const canvas = document.querySelector<HTMLCanvasElement>("#game-canvas");
const bootPanel = document.querySelector<HTMLElement>("#boot-panel");
const bootStatus = document.querySelector<HTMLElement>("#boot-status");
const qualityReadout = document.querySelector<HTMLElement>("#quality-readout");
if (!canvas || !bootPanel || !bootStatus || !qualityReadout) throw new Error("UTTARAKHAND GP: required application elements are missing.");

const gameCanvas = canvas;
const quality = new QualityManager();
const engineAudio = new EngineAudio();
const multiplayerRooms = new RoomManager();
const lobby = new Lobby(multiplayerRooms);
const mainMenu=document.createElement('section');mainMenu.className='ugp-start-menu';
mainMenu.innerHTML='<div class="start-panel"><small>HIMALAYAN MOTORSPORTS · INDIA</small><h1>UTTARAKHAND <em>GP</em></h1><p>CHASE THE RIDGELINE</p><div class="stage-options"><button class="active" data-stage="0">01 · DEHRADUN—MUSSOORIE</button><button data-stage="1">02 · RISHIKESH—DEVPRAYAG</button><button data-stage="2">03 · DHANAULTI—TEHRI</button></div><div class="start-actions"><button data-solo>PLAY SOLO</button><button data-multi>MULTIPLAYER · 2–10</button><button data-vehicle>VEHICLE: CAR</button></div></div>';
document.body.append(mainMenu);
const menuCss=document.createElement('style');menuCss.textContent='.ugp-start-menu{position:fixed;inset:0;z-index:15;display:grid;place-items:center;padding:16px;background:linear-gradient(180deg,rgba(6,20,26,.22),rgba(3,12,18,.55));font-family:Inter,system-ui,sans-serif}.start-panel{width:min(620px,94vw);padding:clamp(18px,4vw,32px);border:1px solid #00e5ff55;border-radius:18px;background:rgba(5,17,23,.88);backdrop-filter:blur(18px);box-shadow:0 24px 80px #0009}.start-panel small{color:#10b981;font-size:9px;font-weight:800;letter-spacing:.25em}.start-panel h1{margin:12px 0 0;font:900 clamp(38px,8vw,68px)/.9 "Barlow Condensed",sans-serif;color:#f4fbfc}.start-panel em{color:#00e5ff;font-style:normal}.start-panel p{color:#a8c1c8;font-size:10px;letter-spacing:.25em}.stage-options{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:22px}.stage-options button,.start-actions button{padding:12px 9px;border:1px solid #ffffff30;border-radius:9px;background:#ffffff0b;color:#eaf8fa;font-size:10px;font-weight:800}.stage-options button.active{border-color:#00e5ff;background:#00e5ff18}.start-actions{display:flex;gap:8px;margin-top:12px}.start-actions button{flex:1;border-color:#00e5ff66}.start-actions [data-solo]{background:linear-gradient(110deg,#00e5ff,#10b981);color:#031418;border:0}@media(max-width:620px){.stage-options{grid-template-columns:1fr}.stage-options button{text-align:left}.start-actions{flex-direction:column}}';document.head.append(menuCss);
let selectedStage=0,vehicleMode=0;mainMenu.querySelectorAll('[data-stage]').forEach((button)=>button.addEventListener('click',()=>{selectedStage=Number((button as HTMLButtonElement).dataset.stage);scene.background=new THREE.Color([0x8fc7df,0x9dd7dc,0xb5d9e8][selectedStage]);mainMenu.querySelectorAll('[data-stage]').forEach((item)=>item.classList.toggle('active',item===button));}));
mainMenu.querySelector('[data-solo]')!.addEventListener('click',()=>mainMenu.remove());
mainMenu.querySelector('[data-multi]')!.addEventListener('click',()=>lobby.open());
mainMenu.querySelector('[data-vehicle]')!.addEventListener('click',(event)=>{vehicleMode=1-vehicleMode;const button=event.currentTarget as HTMLButtonElement;button.textContent=vehicleMode?'VEHICLE: BIKE':'VEHICLE: CAR';vehicle.scale.setScalar(vehicleMode ? 0.78 : 1);});
const inviteRoom = new URLSearchParams(window.location.search).get("room");
if (inviteRoom && /^[A-Z0-9]{4}$/i.test(inviteRoom)) multiplayerRooms.joinRoom(inviteRoom);
let renderer: THREE.WebGLRenderer;

try {
  const context = gameCanvas.getContext("webgl2", { alpha:false, antialias:quality.getSnapshot().profile.antialias, depth:true, stencil:false, powerPreference:GAME_CONFIG.renderer.powerPreference, premultipliedAlpha:false, preserveDrawingBuffer:false });
  if (!context) throw new Error("WebGL2 is unavailable on this device.");
  renderer = new THREE.WebGLRenderer({ canvas:gameCanvas, context, antialias:quality.getSnapshot().profile.antialias });
} catch (error) {
  bootStatus.textContent = error instanceof Error ? error.message : "WEBGL2 INITIALIZATION FAILED";
  throw error;
}

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = GAME_CONFIG.renderer.toneMappingExposure;
renderer.shadowMap.enabled = quality.getSnapshot().profile.shadows;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fc7df);
scene.fog = new THREE.FogExp2(0xb8d7c7, 0.00042);
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 5000);
camera.position.set(0, 8, 19);
camera.lookAt(0, 0, 0);

const hemiLight = new THREE.HemisphereLight(0xe8f7ff, 0x52724b, 2.6);
scene.add(hemiLight);
const sun = new THREE.DirectionalLight(0xfff1d8, 3.8);
sun.position.set(-35, 70, 25);
sun.castShadow = quality.getSnapshot().profile.shadows;
sun.shadow.mapSize.setScalar(quality.getSnapshot().profile.shadowMapSize);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 220;
sun.shadow.camera.left = -65;
sun.shadow.camera.right = 65;
sun.shadow.camera.top = 65;
sun.shadow.camera.bottom = -65;
scene.add(sun);

const roadMaterial = new THREE.MeshStandardMaterial({ color:0x424b4d, roughness:0.88, metalness:0.08 });
const road = new THREE.Mesh(new THREE.PlaneGeometry(18, 420), roadMaterial);
road.rotation.x = -Math.PI / 2;
road.position.set(0, -0.12, -115);
road.receiveShadow = true;
scene.add(road);
const laneMaterial=new THREE.MeshStandardMaterial({color:0xf5f5e9,roughness:.72});
for(const x of [-5.7,5.7]){const line=new THREE.Mesh(new THREE.BoxGeometry(.16,.025,420),laneMaterial);line.position.set(x,-.095,-115);scene.add(line);}
const centerLine=new THREE.Mesh(new THREE.BoxGeometry(.12,.026,420),new THREE.MeshStandardMaterial({color:0xf2d45b,roughness:.8}));centerLine.position.set(0,-.094,-115);scene.add(centerLine);
const curbLight=new THREE.MeshStandardMaterial({color:0xf2f2e9,roughness:.9}),curbDark=new THREE.MeshStandardMaterial({color:0x182126,roughness:.9});
for(const side of [-1,1])for(let i=0;i<42;i++){const block=new THREE.Mesh(new THREE.BoxGeometry(.85,.55,3.2),i%2?curbDark:curbLight);block.position.set(side*9.7,.08,-i*9-8);scene.add(block);}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color:0x547b4e, roughness:1 }));
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.28;
ground.receiveShadow = true;
scene.add(ground);

const mountainMaterial = new THREE.MeshStandardMaterial({ color:0x527f83, roughness:0.96 });
for (let i=0;i<12;i+=1) {
  const mountain = new THREE.Mesh(new THREE.IcosahedronGeometry(1,2), mountainMaterial);
  const side = i%2===0 ? -1 : 1;
  mountain.position.set(side*(35+(i%3)*13),12+(i%4)*5,-35-i*27);
  mountain.scale.set(18+(i%4)*5,20+(i%5)*7,13+(i%3)*6);
  mountain.rotation.y=i*0.63;
  mountain.receiveShadow=true;
  scene.add(mountain);
}

const paint = new THREE.MeshPhysicalMaterial({ color:0x00aebf, metalness:0.82, roughness:0.23, clearcoat:1, clearcoatRoughness:0.12 });
const vehicle = new THREE.Group();
const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.05,0.62,4.15),paint);
chassis.position.y=0.78;
chassis.castShadow=true;
vehicle.add(chassis);
const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62,0.62,1.9),new THREE.MeshPhysicalMaterial({ color:0x10232a, metalness:0.35, roughness:0.12, transmission:0.12, transparent:true, opacity:0.92 }));
cabin.position.set(0,1.34,-0.15);
cabin.castShadow=true;
vehicle.add(cabin);
const wheelMaterial = new THREE.MeshStandardMaterial({ color:0x101416, roughness:0.84 });
for (const x of [-1.08,1.08]) for (const z of [-1.38,1.38]) {
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.48,0.48,0.28,24),wheelMaterial);
  wheel.rotation.z=Math.PI/2;
  wheel.position.set(x,0.48,z);
  wheel.castShadow=true;
  vehicle.add(wheel);
}
vehicle.position.set(0,0,3);
scene.add(vehicle);

let touchInput: Readonly<TouchInput> = { throttle:0, brake:0, steer:0, nitro:false };
let cameraView: CameraView = "chase";
let speed = 0;
let nitroCharge = 100;
let raceElapsed = 0;
let raceDistance=0;let checkpointIndex=0;let completedLaps=0;let lap=1;const checkpoints=[44,88,132,176,220];
const hud = new HUD();
const minimap = new Minimap();
const touchControls = new TouchControls(input => { touchInput = input; });
const cameraSelector = new CameraSelector(view => { cameraView = view; });

const clock = new THREE.Clock();
let elapsed = 0;
let firstFrame=false;
let resizeObserver: ResizeObserver | undefined;
function resize():void {
  const width=Math.max(1,gameCanvas.clientWidth),height=Math.max(1,gameCanvas.clientHeight);
  const snapshot=quality.getSnapshot();
  renderer.setPixelRatio(snapshot.devicePixelRatio);
  renderer.setSize(width,height,false);
  camera.aspect=width/height;
  camera.updateProjectionMatrix();
}
resizeObserver=new ResizeObserver(resize);
resizeObserver.observe(gameCanvas);
quality.subscribe(snapshot=>{
  qualityReadout.textContent=`QUALITY: ${snapshot.tier}`;
  renderer.shadowMap.enabled=snapshot.profile.shadows;
  sun.castShadow=snapshot.profile.shadows;
  sun.shadow.mapSize.setScalar(snapshot.profile.shadowMapSize);
  resize();
});

function animate():void {
  const delta=Math.min(clock.getDelta(),0.05);
  elapsed+=delta;
  raceElapsed+=delta;
  quality.recordFrame(delta*1000);

  const throttle=touchInput.throttle;
  const brake=touchInput.brake;
  const nitroActive=touchInput.nitro && nitroCharge>0;
  const acceleration=throttle*(nitroActive?38:22);
  speed=THREE.MathUtils.clamp(speed+(acceleration-brake*52-7)*delta,0,nitroActive?240:190);
  nitroCharge=THREE.MathUtils.clamp(nitroCharge+(nitroActive?-24:8)*delta,0,100);
  vehicle.position.x=THREE.MathUtils.clamp(vehicle.position.x+touchInput.steer*delta*(2.4+speed*0.018),-6.5,6.5);
  vehicle.position.y=Math.sin(elapsed*1.8)*0.025;
  vehicle.rotation.z=THREE.MathUtils.lerp(vehicle.rotation.z,-touchInput.steer*0.09,Math.min(1,delta*8));
  raceDistance+=speed*delta/3.6;
  const distance=raceDistance;
  if(checkpointIndex<checkpoints.length && raceDistance>=completedLaps*220+checkpoints[checkpointIndex]){checkpointIndex+=1;if(checkpointIndex===checkpoints.length){checkpointIndex=0;completedLaps+=1;lap=Math.min(3,completedLaps+1);if(completedLaps>=3)speed=0;}}
  const cameraTargets:Record<CameraView,{position:THREE.Vector3;look:THREE.Vector3}> = {
    chase:{position:new THREE.Vector3(vehicle.position.x,7.5,vehicle.position.z+13),look:new THREE.Vector3(vehicle.position.x,0.9,vehicle.position.z-8)},
    hood:{position:new THREE.Vector3(vehicle.position.x,2.15,vehicle.position.z-1.15),look:new THREE.Vector3(vehicle.position.x,1.8,vehicle.position.z-28)},
    cockpit:{position:new THREE.Vector3(vehicle.position.x,1.75,vehicle.position.z+0.1),look:new THREE.Vector3(vehicle.position.x,1.65,vehicle.position.z-24)},
    cinematic:{position:new THREE.Vector3(vehicle.position.x+9,5.5,vehicle.position.z+8),look:new THREE.Vector3(vehicle.position.x,0.8,vehicle.position.z-5)}
  };
  const target=cameraTargets[cameraView];
  camera.position.lerp(target.position,Math.min(1,delta*4));
  camera.lookAt(target.look);
  minimap.update({x:vehicle.position.x,z:-distance});
  const rpm=900+speed*34+(nitroActive?900:0);
  engineAudio.update({speed,rpm,gear:Math.max(1,Math.min(6,Math.floor(speed/32)+1)),steering:touchInput.steer,throttle,brake,nitro:nitroActive?1:0,driftAngle:Math.abs(touchInput.steer)*Math.min(speed/120,0.7),leanAngle:0});
  hud.update({speedKph:speed,gear:Math.max(1,Math.min(6,Math.floor(speed/32)+1)),rpm,lap:Math.min(3,lap),totalLaps:3,lapTimeMs:(raceElapsed*1000)%90000,bestLapMs:null,nitro:nitroCharge,position:1,totalRacers:1,stage:"UTTARAKHAND"});
  renderer.render(scene,camera);
  if(!firstFrame){firstFrame=true;bootPanel?.classList.add("ready");}
  requestAnimationFrame(animate);
}

const onKeyDown=(event:KeyboardEvent):void=>{
  if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(event.key))event.preventDefault();
  if(event.repeat)return;
  if(event.key==="ArrowUp"||event.key.toLowerCase()==="w")touchInput={...touchInput,throttle:1};
  if(event.key==="ArrowDown"||event.key.toLowerCase()==="s")touchInput={...touchInput,brake:1};
  if(event.key==="ArrowLeft"||event.key.toLowerCase()==="a")touchInput={...touchInput,steer:-1};
  if(event.key==="ArrowRight"||event.key.toLowerCase()==="d")touchInput={...touchInput,steer:1};
  if(event.code==="Space")touchInput={...touchInput,nitro:true};
};
const onKeyUp=(event:KeyboardEvent):void=>{
  if(event.key==="ArrowUp"||event.key.toLowerCase()==="w")touchInput={...touchInput,throttle:0};
  if(event.key==="ArrowDown"||event.key.toLowerCase()==="s")touchInput={...touchInput,brake:0};
  if(event.key==="ArrowLeft"||event.key.toLowerCase()==="a"||event.key==="ArrowRight"||event.key.toLowerCase()==="d")touchInput={...touchInput,steer:0};
  if(event.code==="Space")touchInput={...touchInput,nitro:false};
};
window.addEventListener("keydown",onKeyDown,{passive:false});
window.addEventListener("keyup",onKeyUp);
window.addEventListener("contextmenu",event=>event.preventDefault());
window.addEventListener("orientationchange",resize);
bootStatus.textContent="WEBGL2 ONLINE · INITIALIZING HIMALAYAN WORLD";
resize();
animate();


window.addEventListener("beforeunload",()=>{
  resizeObserver?.disconnect();
  lobby.dispose();
  multiplayerRooms.dispose();
  hud.dispose();
  minimap.dispose();
  touchControls.dispose();
  cameraSelector.dispose();
  window.removeEventListener("keydown",onKeyDown);
  window.removeEventListener("keyup",onKeyUp);
  engineAudio.dispose();
  renderer.dispose();
});
