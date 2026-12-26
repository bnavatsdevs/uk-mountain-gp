import type { PlayerMotion } from "./Protocol";
export interface Snapshot { readonly time:number; readonly state:PlayerMotion; }
export class SnapshotInterpolator {
 private snapshots:Snapshot[]=[]; private readonly delayMs:number; private readonly maxSnapshots:number;
 constructor(delayMs=100,maxSnapshots=20){this.delayMs=delayMs;this.maxSnapshots=maxSnapshots;}
 push(snapshot:Snapshot):void{
  if(!Number.isFinite(snapshot.time))return;
  const at=this.snapshots.findIndex(s=>s.time>snapshot.time);
  if(at<0)this.snapshots.push(snapshot);else this.snapshots.splice(at,0,snapshot);
  if(this.snapshots.length>this.maxSnapshots)this.snapshots.splice(0,this.snapshots.length-this.maxSnapshots);
 }
 sample(now:number):PlayerMotion|null{
  if(!this.snapshots.length)return null;const target=now-this.delayMs;
  while(this.snapshots.length>2&&this.snapshots[1].time<=target)this.snapshots.shift();
  const a=this.snapshots[0],b=this.snapshots[1];if(!b)return a.state;
  const t=Math.max(0,Math.min(1,(target-a.time)/Math.max(1,b.time-a.time)));
  return {...a.state,x:lerp(a.state.x,b.state.x,t),y:lerp(a.state.y,b.state.y,t),z:lerp(a.state.z,b.state.z,t),
   rotationY:a.state.rotationY+angleDelta(a.state.rotationY,b.state.rotationY)*t,
   lane:lerp(a.state.lane,b.state.lane,t),speed:lerp(a.state.speed,b.state.speed,t),drift:t<.5?a.state.drift:b.state.drift,vehicle:t<.5?a.state.vehicle:b.state.vehicle};
 }
 reset():void{this.snapshots=[];}
}
function lerp(a:number,b:number,t:number):number{return a+(b-a)*t;}
function angleDelta(a:number,b:number):number{return ((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;}
