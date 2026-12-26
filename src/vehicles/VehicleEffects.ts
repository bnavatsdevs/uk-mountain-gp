import * as THREE from "three";
import type { Vehicle } from "./Vehicle";
export interface EffectState { nitro:number; brake:number; drift:number; speed:number; }
export class VehicleEffects {
 readonly group=new THREE.Group();
 private readonly flame:THREE.Mesh;
 private readonly brakes:THREE.Mesh[]=[];
 private readonly smoke:THREE.Points;
 private readonly positions:Float32Array;
 private readonly life:Float32Array;
 constructor(private readonly vehicle:Vehicle,count=90){
  const fg=new THREE.ConeGeometry(0.13,0.75,12); fg.rotateX(-Math.PI/2);
  this.flame=new THREE.Mesh(fg,new THREE.MeshBasicMaterial({color:0x38e8ff,transparent:true,opacity:0.9}));
  this.flame.position.set(0.42,0.45,2.2); this.flame.visible=false; this.group.add(this.flame);
  for(const x of [-0.62,0.62]){const l=new THREE.Mesh(new THREE.BoxGeometry(0.32,0.12,0.05),new THREE.MeshBasicMaterial({color:0xff1f37}));l.position.set(x,0.74,2.08);l.visible=false;this.brakes.push(l);this.group.add(l);}
  this.positions=new Float32Array(count*3);this.life=new Float32Array(count);
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(this.positions,3));
  this.smoke=new THREE.Points(g,new THREE.PointsMaterial({color:0x9aa3a3,size:0.42,transparent:true,opacity:0.48,depthWrite:false}));
  this.group.add(this.smoke);this.vehicle.root.add(this.group);
 }
 update(state:EffectState,dt:number):void{
  const step=THREE.MathUtils.clamp(dt,0,0.05);this.flame.visible=state.nitro>0.05;
  this.flame.scale.setScalar(0.5+state.nitro*(0.8+Math.random()*0.5));
  const fm=this.flame.material as THREE.MeshBasicMaterial;fm.opacity=0.35+state.nitro*0.65;
  this.brakes.forEach(l=>l.visible=state.brake>0.08);
  const attr=this.smoke.geometry.getAttribute("position") as THREE.BufferAttribute;
  const world=new THREE.Vector3();
  for(let i=0;i<this.life.length;i++){
   this.life[i]-=step;
   if(this.life[i]<=0&&state.drift>0.12&&Math.random()<state.drift*0.65){
    world.set(i%2?-0.72:0.72,0.18,0.7).applyMatrix4(this.vehicle.root.matrixWorld);
    this.positions[i*3]=world.x;this.positions[i*3+1]=world.y;this.positions[i*3+2]=world.z;this.life[i]=0.45+Math.random()*0.7;
   }
   if(this.life[i]>0)this.positions[i*3+1]+=step*0.7;
  }
  attr.needsUpdate=true;
 }
 dispose():void{
  this.vehicle.root.remove(this.group);
  this.group.traverse(n=>{if(n instanceof THREE.Mesh||n instanceof THREE.Points){n.geometry.dispose();const ms=Array.isArray(n.material)?n.material:[n.material];ms.forEach(m=>m.dispose());}});
 }
}