export const MULTIPLAYER_TYPES = ["JOIN","WELCOME","ROSTER","PLAYER_STATE","START_RACE","RACE_STARTED","ERROR","PLAYER_LEFT","PING","PONG"] as const;
export type MultiplayerMessageType = typeof MULTIPLAYER_TYPES[number];
export interface PlayerMotion { x:number;y:number;z:number;rotationY:number;lane:number;speed:number;drift:boolean;vehicle:string; }
export interface LobbyPlayer { id:string;name:string;vehicle:string;isHost:boolean; }
export type ServerMessage =
 | {type:"WELCOME";playerId:string;roomCode:string;hostId:string|null}
 | {type:"ROSTER";players:LobbyPlayer[];hostId:string|null;maxPlayers:number}
 | {type:"PLAYER_STATE";playerId:string;sequence:number;serverTime:number;state:PlayerMotion}
 | {type:"RACE_STARTED";raceStartTimestamp:number;hostId:string}
 | {type:"PLAYER_LEFT";playerId:string;hostId:string|null}
 | {type:"ERROR";message:string}
 | {type:"PONG";at:number};
export function isRoomCode(value:string):boolean{return /^[A-Z0-9]{4}$/.test(value.toUpperCase());}
export function isPlayerMotion(value:unknown):value is PlayerMotion {
 if(!value||typeof value!=="object")return false;const p=value as Record<string,unknown>;
 return ["x","y","z","rotationY","lane","speed"].every(k=>typeof p[k]==="number"&&Number.isFinite(p[k]))&&typeof p.drift==="boolean"&&typeof p.vehicle==="string";
}
