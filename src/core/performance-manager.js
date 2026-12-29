/**
 * Adaptive Performance Manager
 * Tuned for integrated GPUs (e.g. Radeon Graphics on Ryzen 7 5700U).
 */
export class PerformanceManager {
  constructor() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.particleScale = 1.0;
    this._frames = 0;
    this._elapsed = 0;
    this.fps = 60;
  }

  sample(dt) {
    this._frames += 1;
    this._elapsed += dt;
    if (this._elapsed >= 1.5) {
      this.fps = Math.round(this._frames / this._elapsed);
      this._frames = 0;
      this._elapsed = 0;
      if (this.fps < 36) {
        this.dpr = Math.max(1.0, this.dpr - 0.15);
        this.particleScale = Math.max(0.5, this.particleScale - 0.15);
      } else if (this.fps > 54 && this.dpr < Math.min(window.devicePixelRatio || 1, 1.75)) {
        this.dpr = Math.min(Math.min(window.devicePixelRatio || 1, 1.75), this.dpr + 0.1);
        this.particleScale = Math.min(1.0, this.particleScale + 0.1);
      }
    }
  }
}
