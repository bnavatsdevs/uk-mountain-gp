import { RaceRoom } from "./RaceRoom.js";
import { validRoomCode } from "./protocol.js";
const CORS={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Vary":"Origin"};
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{...CORS,"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});}
function makeCode(){const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",bytes=crypto.getRandomValues(new Uint8Array(4));return [...bytes].map(b=>chars[b%chars.length]).join("");}
export {RaceRoom};
export default {async fetch(request,env){const url=new URL(request.url);if(request.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});if(url.pathname==="/health")return json({ok:true,service:"uttarakhand-gp-multiplayer",maxPlayers:10});if(url.pathname==="/api/rooms"&&request.method==="POST")return json({roomCode:makeCode()});const room=url.searchParams.get("room")?.toUpperCase();if(request.headers.get("Upgrade")==="websocket"&&validRoomCode(room)){const id=env.RACE_ROOM.idFromName(room);return env.RACE_ROOM.get(id).fetch(request);}return json({error:"Not found"},404);}};
