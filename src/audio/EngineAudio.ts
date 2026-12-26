import type { VehicleTelemetry } from "../vehicles/Vehicle";

export interface AudioTelemetry extends VehicleTelemetry { tireSlip?: number; wind?: number; }

export class EngineAudio {
  private context?: AudioContext;
  private master?: GainNode;
  private engineGain?: GainNode;
  private engineOscillators: OscillatorNode[] = [];
  private engineFilters: BiquadFilterNode[] = [];
  private turboOsc?: OscillatorNode;
  private turboGain?: GainNode;
  private windNoise?: AudioBufferSourceNode;
  private windGain?: GainNode;
  private screechOsc?: OscillatorNode;
  private screechGain?: GainNode;
  private lastGear = 1;
  private unlocked = false;
  private readonly unlockHandler = (): void => { void this.unlock(); };

  constructor() {
    window.addEventListener("pointerdown", this.unlockHandler, { once: true, passive: true });
    window.addEventListener("keydown", this.unlockHandler, { once: true });
  }

  async unlock(): Promise<void> {
    if (this.unlocked) {
      if (this.context?.state === "suspended") await this.context.resume();
      return;
    }
    const AudioContextClass = window.AudioContext;
    if (!AudioContextClass) return;
    try {
      this.context = new AudioContextClass({ latencyHint: "interactive" });
      await this.context.resume();
      this.master = this.context.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.context.destination);
      this.createEngine();
      this.createTurbo();
      this.createWind();
      this.createTireScreech();
      this.unlocked = true;
    } catch {
      this.dispose();
    }
  }

  private createEngine(): void {
    if (!this.context || !this.master) return;
    this.engineGain = this.context.createGain();
    this.engineGain.gain.value = 0.0001;
    this.engineGain.connect(this.master);
    const harmonics = [1, 2.01, 3.98, 5.97];
    harmonics.forEach((ratio, index) => {
      const oscillator = this.context!.createOscillator();
      const filter = this.context!.createBiquadFilter();
      filter.type = "lowpass"; filter.frequency.value = 420 + index * 240;
      oscillator.type = index === 0 ? "sawtooth" : "triangle";
      oscillator.frequency.value = 34 * ratio;
      const gain = this.context!.createGain();
      gain.gain.value = [0.58, 0.23, 0.12, 0.055][index];
      oscillator.connect(filter); filter.connect(gain); gain.connect(this.engineGain!);
      oscillator.start();
      this.engineOscillators.push(oscillator); this.engineFilters.push(filter);
    });
  }

  private createTurbo(): void {
    if (!this.context || !this.master) return;
    this.turboOsc = this.context.createOscillator();
    this.turboOsc.type = "sine";
    this.turboOsc.frequency.value = 900;
    this.turboGain = this.context.createGain();
    this.turboGain.gain.value = 0.0001;
    this.turboOsc.connect(this.turboGain); this.turboGain.connect(this.master); this.turboOsc.start();
  }

  private createWind(): void {
    if (!this.context || !this.master) return;
    const length = this.context.sampleRate * 2;
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * 0.45;
    this.windNoise = this.context.createBufferSource();
    this.windNoise.buffer = buffer; this.windNoise.loop = true;
    const filter = this.context.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 500;
    this.windGain = this.context.createGain(); this.windGain.gain.value = 0.0001;
    this.windNoise.connect(filter); filter.connect(this.windGain); this.windGain.connect(this.master);
    this.windNoise.start();
  }

  private createTireScreech(): void {
    if (!this.context || !this.master) return;
    this.screechOsc = this.context.createOscillator();
    this.screechOsc.type = "sawtooth"; this.screechOsc.frequency.value = 1250;
    const filter = this.context.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = 1900; filter.Q.value = 1.2;
    this.screechGain = this.context.createGain(); this.screechGain.gain.value = 0.0001;
    this.screechOsc.connect(filter); filter.connect(this.screechGain); this.screechGain.connect(this.master);
    this.screechOsc.start();
  }

  update(data: AudioTelemetry): void {
    if (!this.unlocked || !this.context || !this.engineGain) return;
    const now = this.context.currentTime;
    const rpm = Math.max(700, data.rpm);
    const base = rpm / 60 * 2;
    this.engineOscillators.forEach((oscillator, index) => {
      oscillator.frequency.setTargetAtTime(base * [1, 2.01, 3.98, 5.97][index], now, 0.045);
      this.engineFilters[index].frequency.setTargetAtTime(360 + rpm * 0.48 + index * 180, now, 0.08);
    });
    this.engineGain.gain.setTargetAtTime(0.08 + Math.min(data.throttle, 1) * 0.23, now, 0.06);
    this.turboOsc?.frequency.setTargetAtTime(650 + rpm * 1.15, now, 0.08);
    this.turboGain?.gain.setTargetAtTime(data.nitro > 0.04 ? 0.12 * data.nitro : 0.0001, now, 0.12);
    this.windGain?.gain.setTargetAtTime(0.015 + Math.min(data.speed / 90, 1) * 0.11, now, 0.2);
    this.screechGain?.gain.setTargetAtTime(Math.min(data.tireSlip ?? Math.abs(data.driftAngle), 1) * 0.15, now, 0.04);
    if (data.gear !== this.lastGear) {
      this.playShiftPop();
      this.lastGear = data.gear;
    }
  }

  private playShiftPop(): void {
    if (!this.context || !this.master) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(115, now);
    oscillator.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    oscillator.connect(gain); gain.connect(this.master);
    oscillator.start(now); oscillator.stop(now + 0.12);
  }

  playBackfire(intensity = 1): void {
    if (!this.context || !this.master || this.context.state !== "running") return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = "sawtooth";
    oscillator.frequency.setValueAtTime(170, now);
    oscillator.frequency.exponentialRampToValueAtTime(36, now + 0.16);
    gain.gain.setValueAtTime(0.18 * Math.max(0, Math.min(intensity, 1)), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    oscillator.connect(gain); gain.connect(this.master);
    oscillator.start(now); oscillator.stop(now + 0.19);
  }

  setMuted(muted: boolean): void {
    if (this.master && this.context) this.master.gain.setTargetAtTime(muted ? 0 : 0.32, this.context.currentTime, 0.04);
  }

  dispose(): void {
    window.removeEventListener("pointerdown", this.unlockHandler);
    window.removeEventListener("keydown", this.unlockHandler);
    this.engineOscillators.forEach((node) => { try { node.stop(); } catch { /* already stopped */ } });
    try { this.turboOsc?.stop(); this.windNoise?.stop(); this.screechOsc?.stop(); } catch { /* already stopped */ }
    void this.context?.close();
    this.unlocked = false;
  }
}
