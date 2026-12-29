import { PerformanceManager } from './performance-manager.js';
import { CameraController } from './camera-controller.js';
import { SoundEngine } from '../audio/sound-engine.js';
import { Scene01Entrance } from '../scenes/scene-01-entrance.js';

/**
 * ExperienceController
 * Owns the WebGL2 canvas, unified camera, audio, scene lifecycle,
 * particle-portal transitions, keyboard/touch controls & adaptive DPR loop.
 */
export class ExperienceController {
  constructor() {
    this.canvas = document.getElementById('realm-canvas');
    this.uiContainer = document.getElementById('scene-ui');
    this.badgeEl = document.getElementById('scene-badge');
    this.pipsEl = document.getElementById('progress-pips');
    this.backBtn = document.getElementById('btn-back');
    this.audioBtn = document.getElementById('btn-audio');
    this.loaderEl = document.getElementById('loader');
    this.transitionRing = document.getElementById('transition-ring');
    this.fallbackNotice = document.getElementById('fallback-notice');

    this.perf = new PerformanceManager();
    this.camera = new CameraController(this.perf);
    this.audio = new SoundEngine();

    this.gl = this.canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      powerPreference: 'default',
      preserveDrawingBuffer: false,
    });

    this.scenes = [new Scene01Entrance(this)];
    this.currentIndex = 0;
    this.visited = new Set([0]);
    this.transitioning = false;
    this.warp = 0;
    this.startTime = performance.now();
    this.lastFrame = performance.now();
    this._raf = null;

    this._onResize = this._onResize.bind(this);
    this._onKeyDown = this._onKeyDown.bind(this);
    this._tick = this._tick.bind(this);
  }

  registerAdditionalScenes(extraScenes) {
    this.scenes.push(...extraScenes);
  }

  async start() {
    if (!this.gl) {
      this.fallbackNotice.hidden = false;
    }

    this._resizeCanvas();
    window.addEventListener('resize', this._onResize);
    window.addEventListener('keydown', this._onKeyDown);

    this.backBtn?.addEventListener('click', () => {
      if (this.currentIndex > 0) this.goToScene(this.currentIndex - 1);
    });

    this.audioBtn?.addEventListener('click', async () => {
      await this.audio.toggle();
      this.syncAudioButton();
    });

    // Build all scenes (Scene 01 awaits texture load; procedural scenes init instantly)
    await Promise.all(this.scenes.map((s) => s.init()));

    this._buildPips();
    this._mountScene(0);

    // Hide loader smoothly after first paint
    requestAnimationFrame(() => {
      this._renderFrame(performance.now());
      setTimeout(() => this.loaderEl?.classList.add('hidden'), 180);
    });

    this.lastFrame = performance.now();
    this._raf = requestAnimationFrame(this._tick);
  }

  syncAudioButton() {
    this.audioBtn?.setAttribute('aria-pressed', this.audio.enabled ? 'true' : 'false');
  }

  _buildPips() {
    if (!this.pipsEl) return;
    this.pipsEl.innerHTML = '';
    this.scenes.forEach((scene, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'progress-pip';
      btn.setAttribute('aria-label', `Scene ${idx + 1}: ${scene.name}`);
      btn.title = `${idx + 1}. ${scene.name}`;
      btn.addEventListener('click', () => this.goToScene(idx));
      this.pipsEl.appendChild(btn);
    });
    this._updateHud();
  }

  _updateHud() {
    const scene = this.scenes[this.currentIndex];
    if (this.badgeEl) {
      if (this.currentIndex === 0) {
        this.badgeEl.classList.remove('visible');
        this.badgeEl.textContent = '';
      } else {
        this.badgeEl.textContent = `0${this.currentIndex + 1} · ${scene.name}`;
        this.badgeEl.classList.add('visible');
      }
    }
    if (this.backBtn) {
      this.backBtn.hidden = this.currentIndex === 0;
    }
    const pips = this.pipsEl?.querySelectorAll('.progress-pip') || [];
    pips.forEach((pip, idx) => {
      pip.classList.toggle('active', idx === this.currentIndex);
      pip.classList.toggle('visited', this.visited.has(idx) && idx !== this.currentIndex);
    });
  }

  _mountScene(idx) {
    this.uiContainer.innerHTML = '';
    this.currentIndex = idx;
    this.visited.add(idx);
    this.camera.resetZoom();
    this.scenes[idx].mount(this.uiContainer);
    this._updateHud();
  }

  async goToScene(targetIdx) {
    if (this.transitioning) return;
    if (targetIdx < 0 || targetIdx >= this.scenes.length || targetIdx === this.currentIndex) return;

    this.transitioning = true;
    this.audio.playPortal();
    this.transitionRing?.classList.add('active');

    const durOut = this.perf.reducedMotion ? 160 : 520;
    const t0 = performance.now();
    await new Promise((resolve) => {
      const step = (now) => {
        const p = Math.min(1, (now - t0) / durOut);
        this.warp = p * p * (3 - 2 * p);
        if (p < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });

    this.scenes[this.currentIndex].unmount();
    this._mountScene(targetIdx);

    const durIn = this.perf.reducedMotion ? 160 : 540;
    const t1 = performance.now();
    this.transitionRing?.classList.remove('active');
    await new Promise((resolve) => {
      const step = (now) => {
        const p = Math.min(1, (now - t1) / durIn);
        this.warp = 1 - p * p * (3 - 2 * p);
        if (p < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });

    this.warp = 0;
    this.transitioning = false;
  }

  _onKeyDown(e) {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') {
      if (this.currentIndex < this.scenes.length - 1) this.goToScene(this.currentIndex + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      if (this.currentIndex > 0) this.goToScene(this.currentIndex - 1);
    } else if (e.key === 'm' || e.key === 'M') {
      this.audio.toggle().then(() => this.syncAudioButton());
    } else if (e.key === 'Enter' && this.currentIndex === 0 && document.activeElement === document.body) {
      this.goToScene(1);
    }
  }

  _resizeCanvas() {
    const dpr = this.perf.dpr;
    const w = Math.max(1, Math.floor(window.innerWidth * dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      if (this.gl) this.gl.viewport(0, 0, w, h);
    }
  }

  _onResize() {
    this.perf.dpr = this.perf.getTargetDpr();
    this._resizeCanvas();
  }

  _renderFrame(now) {
    const time = (now - this.startTime) * 0.001;
    const scene = this.scenes[this.currentIndex];
    if (scene) {
      scene.render(time, this.warp);
    }
  }

  _tick(now) {
    const dtMs = now - this.lastFrame;
    this.lastFrame = now;
    const dt = Math.min(0.05, Math.max(0.001, dtMs * 0.001));

    if (this.perf.recordFrame(dtMs)) {
      this._resizeCanvas();
    }

    this.camera.update(dt);
    const scene = this.scenes[this.currentIndex];
    scene?.update(dt);
    this._renderFrame(now);

    this._raf = requestAnimationFrame(this._tick);
  }
}
