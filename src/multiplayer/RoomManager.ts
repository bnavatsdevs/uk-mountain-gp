import {NetworkClient} from "./NetworkClient";
import type {LobbyPlayer,PlayerMotion,ServerMessage} from "./Protocol";
import {isRoomCode} from "./Protocol";
export interface RoomState{roomCode:string|null;players:LobbyPlayer[];hostId:string|null;playerId:string|null;raceStartTimestamp:number|null;error:string|null;connected:boolean;}
type Listener=(state:Readonly<RoomState>)=>void;
export class RoomManager{
 readonly client:NetworkClient;private state:RoomState={roomCode:null,players:[],hostId:null,playerId:null,raceStartTimestamp:null,error:null,connected:false};private listeners=new Set<Listener>();private unsubscribe:()=>void;private pendingVehicle="car";
 constructor(client=new NetworkClient()){this.client=client;this.unsubscribe=client.onMessage(m=>this.handle(m));}
 async createRoom(name="Racer",vehicle="car"):Promise<string>{const base=(import.meta.env.VITE_MULTIPLAYER_WS_URL??"").trim();if(!base)throw new Error("Set VITE_MULTIPLAYER_WS_URL to your deployed Worker URL.");const http=base.replace(/^wss:/,"https:").replace(/^ws:/,"http:").replace(/\/$/,"");const response=await fetch(`${http}/api/rooms`,{method:"POST"});if(!response.ok)throw new Error("Could not create a room.");const data=await response.json() as {roomCode:string};this.joinRoom(data.roomCode,name,vehicle);return data.roomCode;}
 joinRoom(code:string,name="Racer",vehicle="car"):void{const normalized=code.toUpperCase();if(!isRoomCode(normalized))throw new Error("Room code must contain four letters or numbers.");localStorage.setItem("ugp-player-name",name.slice(0,20));this.pendingVehicle=vehicle;this.state={roomCode:normalized,players:[],hostId:null,playerId:null,raceStartTimestamp:null,error:null,connected:false};this.emit();this.client.connect(normalized);}
 private handle(m:ServerMessage):void{switch(m.type){case "WELCOME":this.state.playerId=m.playerId;this.state.hostId=m.hostId;this.state.connected=true;this.client.send({type:"JOIN",name:localStorage.getItem("ugp-player-name")||"Racer",vehicle:this.pendingVehicle});break;case "ROSTER":this.state.players=m.players;this.state.hostId=m.hostId;this.state.connected=true;break;case "RACE_STARTED":this.state.raceStartTimestamp=m.raceStartTimestamp;break;case "ERROR":this.state.error=m.message;break;case "PLAYER_LEFT":this.state.hostId=m.hostId;break;default:break;}this.emit();}
 startRace():void{if(!this.isHost)throw new Error("Only the host can start the race.");this.client.send({type:"START_RACE"});}
 sendPlayerState(state:PlayerMotion):void{this.client.send({type:"PLAYER_STATE",state});}
 subscribe(fn:Listener):()=>void{this.listeners.add(fn);fn(this.state);return()=>this.listeners.delete(fn);}
 private emit():void{this.listeners.forEach(fn=>fn(this.state));}
 get snapshot():Readonly<RoomState>{return this.state;}get isHost():boolean{return Boolean(this.state.playerId&&this.state.playerId===this.state.hostId);}
 leave():void{this.client.close();this.state={roomCode:null,players:[],hostId:null,playerId:null,raceStartTimestamp:null,error:null,connected:false};this.emit();}
 dispose():void{this.leave();this.unsubscribe();this.listeners.clear();}
}
