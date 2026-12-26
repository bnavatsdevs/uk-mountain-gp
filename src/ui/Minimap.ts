export interface MapPoint { x: number; z: number; }
export class Minimap {
  private root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private player: MapPoint={x:0,z:0};
  private route: MapPoint[];
  constructor(route: MapPoint[]=[{x:0,z:0},{x:-3,z:-45},{x:4,z:-95},{x:-2,z:-150},{x:0,z:-210}],parent:HTMLElement=document.body) {
    this.route=route;this.root=document.createElement("aside");this.root.className="ugp-minimap";this.root.innerHTML=`<style>.ugp-minimap{position:fixed;z-index:7;right:18px;bottom:18px;width:164px;padding:8px;background:rgba(5,14,20,.72);border:1px solid rgba(0,229,255,.25);border-radius:12px;backdrop-filter:blur(12px)}.ugp-minimap canvas{display:block;width:100%;height:120px}.ugp-minimap span{display:block;color:#9ab8bf;font:700 9px system-ui;letter-spacing:.16em;padding:2px 4px 4px}@media(max-width:700px){.ugp-minimap{right:8px;bottom:8px;width:112px;padding:5px}.ugp-minimap canvas{height:82px}}@media(orientation:portrait) and (max-width:700px){.ugp-minimap{opacity:.7}}</style><span>STAGE MAP</span><canvas width="280" height="210" aria-label="Track minimap"></canvas>`;
    parent.append(this.root);this.canvas=this.root.querySelector("canvas")!;const ctx=this.canvas.getContext("2d");if(!ctx)throw new Error("2D canvas unavailable");this.ctx=ctx;this.draw();
  }
  update(position:MapPoint):void{this.player=position;this.draw();}
  private draw():void{const c=this.ctx,w=this.canvas.width,h=this.canvas.height;c.clearRect(0,0,w,h);c.fillStyle="#08171c";c.fillRect(0,0,w,h);const xs=this.route.map(p=>p.x),zs=this.route.map(p=>p.z),minX=Math.min(...xs,-8),maxX=Math.max(...xs,8),minZ=Math.min(...zs,-220),maxZ=Math.max(...zs,8);const point=(p:MapPoint)=>({x:18+(p.x-minX)/(maxX-minX)*(w-36),y:16+(p.z-minZ)/(maxZ-minZ)*(h-32)});c.strokeStyle="#31545b";c.lineWidth=13;c.lineCap="round";c.lineJoin="round";c.beginPath();this.route.forEach((p,i)=>{const q=point(p);i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y)});c.stroke();c.strokeStyle="#00e5ff";c.lineWidth=2;c.stroke();const p=point(this.player);c.fillStyle="#10b981";c.beginPath();c.arc(p.x,p.y,7,0,Math.PI*2);c.fill();c.strokeStyle="#d7ffff";c.lineWidth=2;c.stroke();}
  dispose():void{this.root.remove();}
}
