import type {ServerMessage} from "./Protocol";
type Listener=(message:ServerMessage)=>void;
export interface NetworkClientOptions{url?:string;reconnect?:boolean;maxReconnectDelayMs?:number;}
export class NetworkClient{
 private socket:WebSocket|null=null;private listeners=new Set<Listener>();private reconnectTimer=0;private attempts=0;private manuallyClosed=false;private roomCode="";
 private readonly baseUrl:string;private readonly reconnect:boolean;private readonly maxDelay:number;
 constructor(options:NetworkClientOptions={}){this.baseUrl=(options.url??import.meta.env.VITE_MULTIPLAYER_WS_URL??"").trim();this.reconnect=options.reconnect??true;this.maxDelay=options.maxReconnectDelayMs??15000;}
 connect(code:string):void{if(!this.baseUrl)throw new Error("Multiplayer server URL is not configured (VITE_MULTIPLAYER_WS_URL).");this.roomCode=code.toUpperCase();this.manuallyClosed=false;this.open();}
 private open():void{const url=new URL(this.baseUrl);url.protocol=url.protocol==="https:"?"wss:":url.protocol==="http:"?"ws:":url.protocol;url.searchParams.set("room",this.roomCode);const socket=new WebSocket(url);this.socket=socket;socket.addEventListener("open",()=>{this.attempts=0;});socket.addEventListener("message",e=>{try{const data=JSON.parse(String(e.data)) as ServerMessage;this.listeners.forEach(fn=>fn(data));}catch{/* malformed packet */}});socket.addEventListener("close",()=>{if(this.socket===socket)this.socket=null;if(!this.manuallyClosed&&this.reconnect)this.scheduleReconnect();});socket.addEventListener("error",()=>socket.close());}
 private scheduleReconnect():void{window.clearTimeout(this.reconnectTimer);const delay=Math.min(this.maxDelay,500*Math.pow(2,this.attempts++));this.reconnectTimer=window.setTimeout(()=>this.open(),delay);}
 send(payload:unknown):void{if(this.socket?.readyState===WebSocket.OPEN)this.socket.send(JSON.stringify(payload));}
 onMessage(fn:Listener):()=>void{this.listeners.add(fn);return()=>this.listeners.delete(fn);}
 close():void{this.manuallyClosed=true;window.clearTimeout(this.reconnectTimer);this.socket?.close(1000,"Leaving room");this.socket=null;}
 get connected():boolean{return this.socket?.readyState===WebSocket.OPEN;}
}
