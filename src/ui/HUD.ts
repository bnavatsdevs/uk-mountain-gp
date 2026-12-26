export interface RaceTelemetry {
  speedKph: number;
  gear: number;
  rpm: number;
  lap: number;
  totalLaps: number;
  lapTimeMs: number;
  bestLapMs: number | null;
  nitro: number;
  position: number;
  totalRacers: number;
  stage: string;
}
const formatTime = (ms: number): string => {
  if (!Number.isFinite(ms) || ms <= 0) return "--:--.---";
  const minutes = Math.floor(ms / 60000), seconds = Math.floor(ms / 1000) % 60, millis = Math.floor(ms % 1000);
  return `${String(minutes).padStart(2,"0")}:${String(seconds).padStart(2,"0")}.${String(millis).padStart(3,"0")}`;
};
export class HUD {
  private root: HTMLElement;
  private speed: HTMLElement;
  private gear: HTMLElement;
  private rpm: HTMLElement;
  private lap: HTMLElement;
  private timer: HTMLElement;
  private best: HTMLElement;
  private nitro: HTMLElement;
  private position: HTMLElement;
  constructor(parent: HTMLElement = document.body) {
    this.root = document.createElement("section");
    this.root.className = "ugp-hud";
    this.root.setAttribute("aria-label","Race telemetry");
    this.root.innerHTML = `<style>
      .ugp-hud{position:fixed;z-index:8;left:18px;top:18px;display:grid;grid-template-columns:auto auto;gap:8px 18px;padding:13px 16px;min-width:190px;color:#eafcff;background:rgba(5,14,20,.72);border:1px solid rgba(0,229,255,.25);border-radius:13px;backdrop-filter:blur(15px);font:600 11px/1.25 system-ui,sans-serif;letter-spacing:.1em;box-shadow:0 12px 36px #0005}.ugp-hud .value{font-variant-numeric:tabular-nums;color:#00e5ff;font-size:20px;letter-spacing:0}.ugp-hud .muted{color:#86a3a9;font-size:9px}.ugp-hud .green{color:#10b981}.ugp-hud .speed{grid-row:span 2}.ugp-hud .speed .value{font-size:42px;line-height:1}.ugp-hud .wide{grid-column:1/-1}.ugp-hud .bar{height:4px;background:#19343a;border-radius:5px;overflow:hidden;margin-top:5px}.ugp-hud .bar i{display:block;height:100%;width:100%;background:#10b981;transform-origin:left;transform:scaleX(1)}@media(max-width:700px){.ugp-hud{left:8px;top:8px;min-width:148px;padding:9px 11px;gap:6px 12px}.ugp-hud .speed .value{font-size:34px}.ugp-hud .value{font-size:16px}}@media(orientation:portrait) and (max-width:700px){.ugp-hud{transform:scale(.88);transform-origin:top left}}
    </style><div class="speed"><div class="muted">SPEED · KM/H</div><div class="value" data-speed>000</div><div class="muted" data-gear>GEAR 1</div></div><div><div class="muted">POSITION</div><div class="value" data-position>1 / 1</div></div><div><div class="muted">LAP</div><div class="value" data-lap>1 / 3</div></div><div class="wide"><div class="muted">CURRENT LAP <span data-timer>--:--.---</span></div><div class="muted">BEST <span class="green" data-best>--:--.---</span></div></div><div class="wide"><div class="muted">NITRO</div><div class="bar"><i data-nitro></i></div></div><div class="wide muted" data-rpm>RPM 0000</div>`;
    parent.append(this.root);
    const get = (selector: string) => this.root.querySelector<HTMLElement>(selector)!;
    this.speed=get("[data-speed]");this.gear=get("[data-gear]");this.rpm=get("[data-rpm]");this.lap=get("[data-lap]");this.timer=get("[data-timer]");this.best=get("[data-best]");this.nitro=get("[data-nitro]");this.position=get("[data-position]");
  }
  update(t: RaceTelemetry): void {
    this.speed.textContent=String(Math.max(0,Math.round(t.speedKph))).padStart(3,"0");
    this.gear.textContent=`GEAR ${Math.max(1,Math.floor(t.gear))}`;
    this.rpm.textContent=`RPM ${String(Math.max(0,Math.round(t.rpm))).padStart(4,"0")}`;
    this.lap.textContent=`${t.lap} / ${t.totalLaps}`;
    this.timer.textContent=formatTime(t.lapTimeMs);
    this.best.textContent=formatTime(t.bestLapMs ?? 0);
    this.position.textContent=`${t.position} / ${t.totalRacers}`;
    this.nitro.style.transform=`scaleX(${Math.max(0,Math.min(100,t.nitro))/100})`;
  }
  dispose():void{this.root.remove();}
}
