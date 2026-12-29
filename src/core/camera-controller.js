/**
 * Shared Cinematic Camera & Parallax Controller
 * Smooth damped inertia + directed focus push-ins / pans / tilts for S01 & S02.
 */
export class CameraController {
  constructor() {
    this.targetX = 0;
    this.targetY = 0;
    this.x = 0;
    this.y = 0;
    this.targetZoom = 1.0;
    this.zoom = 1.0;
    this.focusX = 0;
    this.focusY = 0;
    this.focusZoom = 1.0;
    this.impulseX = 0;
    this.impulseY = 0;
    this._focusTimer = null;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this._bindEvents();
  }

  _bindEvents() {
    this._onPointerMove = (e) => {
      if (this.reducedMotion) return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      this.targetX = Math.max(-1, Math.min(1, (e.clientX / w - 0.5) * 2));
      this.targetY = Math.max(-1, Math.min(1, (e.clientY / h - 0.5) * 2));
    };

    this._onPointerLeave = () => {
      this.targetX = 0;
      this.targetY = 0;
    };

    this._onDeviceOrientation = (e) => {
      if (this.reducedMotion || e.gamma == null || e.beta == null) return;
      this.targetX = Math.max(-1, Math.min(1, e.gamma / 28));
      this.targetY = Math.max(-1, Math.min(1, (e.beta - 40) / 28));
    };

    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    document.addEventListener('pointerleave', this._onPointerLeave);
    window.addEventListener('deviceorientation', this._onDeviceOrientation, { passive: true });
  }

  /**
   * Direct the camera smoothly toward a normalized focus point (u, v in 0..1)
   * with gentle push-in zoom, then return smoothly to the establishing frame.
   */
  focusTo(u = 0.5, v = 0.5, zoom = 1.08, holdMs = 1700) {
    if (this.reducedMotion) return;
    const isPortrait = (window.innerWidth / (window.innerHeight || 1)) < 0.90;
    const amp = isPortrait ? 0.42 : 1.0;
    const zAmp = isPortrait ? (zoom - 1.0) * 0.45 + 1.0 : zoom;

    this.focusX = (u - 0.5) * 1.45 * amp;
    this.focusY = (v - 0.5) * 1.15 * amp;
    this.focusZoom = zAmp;

    if (this._focusTimer) clearTimeout(this._focusTimer);
    if (holdMs > 0) {
      this._focusTimer = setTimeout(() => this.resetFocus(), holdMs);
    }
  }

  resetFocus() {
    this.focusX = 0;
    this.focusY = 0;
    this.focusZoom = 1.0;
  }

  nudge(ix = 0, iy = 0, zoomDelta = 0) {
    if (this.reducedMotion) return;
    this.impulseX += ix;
    this.impulseY += iy;
    this.zoom = Math.min(1.16, Math.max(0.95, this.zoom + zoomDelta));
  }

  setZoom(z) {
    this.targetZoom = z;
  }

  update(dt) {
    const safeDt = Math.min(dt, 0.1);
    const smooth = this.reducedMotion ? 1.0 : 1.0 - Math.exp(-4.4 * safeDt);
    this.impulseX *= Math.exp(-6.2 * safeDt);
    this.impulseY *= Math.exp(-6.2 * safeDt);

    const tx = this.reducedMotion ? 0 : (this.targetX * 0.65 + this.focusX + this.impulseX);
    const ty = this.reducedMotion ? 0 : (this.targetY * 0.55 + this.focusY + this.impulseY);
    const tz = this.reducedMotion ? 1.0 : Math.max(this.targetZoom, this.focusZoom);

    this.x += (tx - this.x) * smooth;
    this.y += (ty - this.y) * smooth;
    this.zoom += (tz - this.zoom) * (1.0 - Math.exp(-3.1 * safeDt));
  }

  dispose() {
    if (this._focusTimer) clearTimeout(this._focusTimer);
    window.removeEventListener('pointermove', this._onPointerMove);
    document.removeEventListener('pointerleave', this._onPointerLeave);
    window.removeEventListener('deviceorientation', this._onDeviceOrientation);
  }
}
