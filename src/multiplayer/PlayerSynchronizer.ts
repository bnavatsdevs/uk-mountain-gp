import { SnapshotInterpolator } from "./Interpolation";
import type { PlayerMotion } from "./Protocol";
import { RoomManager } from "./RoomManager";
export class PlayerSynchronizer {
 private interpolators=new Map<string,SnapshotInterpolator>();private unsubscribe:()=>void;
 constructor(private readonly rooms:RoomManager,onRemoteState:(id:string,state:PlayerMotion)=>void){
  this.unsubscribe=rooms.client.onMessage(message=>{if(message.type!=="PLAYER_STATE")return;let buffer=this.interpolators.get(message.playerId);if(!buffer){buffer=new SnapshotInterpolator();this.interpolators.set(message.playerId,buffer);}buffer.push({time:message.serverTime,state:message.state});const sampled=buffer.sample(Date.now());if(sampled)onRemoteState(message.playerId,sampled);});
 }
 publish(state:PlayerMotion):void{this.rooms.sendPlayerState(state);}
 sample(now=Date.now()):Map<string,PlayerMotion>{const out=new Map<string,PlayerMotion>();for(const [id,buffer] of this.interpolators){const state=buffer.sample(now);if(state)out.set(id,state);}return out;}
 remove(id:string):void{this.interpolators.delete(id);}
 dispose():void{this.unsubscribe();this.interpolators.clear();}
}
