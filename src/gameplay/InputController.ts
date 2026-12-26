import type { DrivingInput } from "../vehicles/CarPhysics";

export class InputController {
  private readonly keys = new Set<string>();
  private steeringTouch = 0;
  private throttleTouch = 0;
  private brakeTouch = 0;
  private nitroTouch = 0;
  private handbrakeTouch = false;
  private disposed = false;
  private readonly keyDown = (event: KeyboardEvent): void => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    this.keys.add(key);
  };
  private readonly keyUp = (event: KeyboardEvent): void => { this.keys.delete(event.key.toLowerCase()); };
  private readonly blur = (): void => { this.keys.clear(); this.resetTouch(); };

  constructor(private readonly target: Window = window) {
    target.addEventListener("keydown", this.keyDown);
    target.addEventListener("keyup", this.keyUp);
    target.addEventListener("blur", this.blur);
  }

  setTouchControls(input: Partial<DrivingInput>): void {
    if (input.steering !== undefined) this.steeringTouch = input.steering;
    if (input.throttle !== undefined) this.throttleTouch = input.throttle;
    if (input.brake !== undefined) this.brakeTouch = input.brake;
    if (input.nitro !== undefined) this.nitroTouch = input.nitro;
    if (input.handbrake !== undefined) this.handbrakeTouch = input.handbrake;
  }

  read(): DrivingInput {
    const gamepad = navigator.getGamepads?.()[0];
    const axis = gamepad?.axes[0] ?? 0;
    const button = (index: number): number => {
      const item = gamepad?.buttons[index];
      return item ? (item.value || (item.pressed ? 1 : 0)) : 0;
    };
    const left = this.keys.has("arrowleft") || this.keys.has("a");
    const right = this.keys.has("arrowright") || this.keys.has("d");
    const throttle = Math.max(this.throttleTouch, this.keys.has("arrowup") || this.keys.has("w") ? 1 : 0, button(7));
    const brake = Math.max(this.brakeTouch, this.keys.has("arrowdown") || this.keys.has("s") ? 1 : 0, button(6));
    return {
      throttle: Math.min(1, Math.max(throttle, button(0))),
      brake: Math.min(1, brake),
      steering: Math.max(-1, Math.min(1, this.steeringTouch || (right ? 1 : 0) - (left ? 1 : 0) || axis)),
      handbrake: this.handbrakeTouch || this.keys.has(" ") || button(1) > 0.5,
      nitro: Math.max(this.nitroTouch, this.keys.has("shift") ? 1 : 0, button(3))
    };
  }

  private resetTouch(): void {
    this.steeringTouch = this.throttleTouch = this.brakeTouch = this.nitroTouch = 0;
    this.handbrakeTouch = false;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.target.removeEventListener("keydown", this.keyDown);
    this.target.removeEventListener("keyup", this.keyUp);
    this.target.removeEventListener("blur", this.blur);
    this.keys.clear(); this.resetTouch();
  }
}
