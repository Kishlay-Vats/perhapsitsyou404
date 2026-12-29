const SCENE_PALETTES = [
  ['#ffd452', '#f048e0', '#a855f7', '#c8f92e', '#d8c8ff'], // 01 Entrance
  ['#93c5fd', '#ffd452', '#f9a8d4', '#e9d5ff', '#fef08a'], // 02 World Builder
  ['#67e8f9', '#f9a8d4', '#ffd452', '#c4b5fd', '#e0f2fe'], // 03 Exploration
  ['#f048e0', '#c8f92e', '#fbbf24', '#c084fc', '#fde047'], // 04 Mischief
  ['#fef3c7', '#ffd452', '#e9d5ff', '#fde68a', '#f5d0fe'], // 05 Appreciation
  ['#fef08a', '#f472b6', '#c084fc', '#ffd452', '#ffffff'], // 06 Birthday Finale
];

/**
 * Lightweight Canvas2D FX Particle Overlay
 * Renders ambient floating moonlit motes, lantern embers, and interactive spark bursts.
 */
export class SparkOverlay {
  constructor(canvas, camera, perf) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camera = camera;
    this.perf = perf;
    this.width = 1;
    this.height = 1;
    this.motes = [];
    this.bursts = [];
    this.crystals = [];
    this.confetti = [];
    this.microGrains = [];
    this.palette = ['#ffd452', '#f048e0', '#a855f7', '#c8f92e', '#d8c8ff'];
    this.ptrX = -999;
    this.ptrY = -999;
    this.ptrVx = 0;
    this.ptrVy = 0;
    this.ptrActive = false;
    // Refined ambient density (64 curated motes — less distracting, smoother on mobile)
    this._initMotes(64);
    this.resize();
  }

  setPointer(x, y) {
    if (this.ptrActive) {
      this.ptrVx = Math.max(-60, Math.min(60, x - this.ptrX));
      this.ptrVy = Math.max(-60, Math.min(60, y - this.ptrY));
    }
    this.ptrX = x;
    this.ptrY = y;
    this.ptrActive = true;
  }

  setSceneMood(sceneIndex) {
    const pal = SCENE_PALETTES[sceneIndex] || SCENE_PALETTES[0];
    this.palette = pal;
    this.motes.forEach((m, i) => { m.color = pal[i % pal.length]; });
    this.crystals = [];
    this.confetti = []; // stop Replay confetti; allow brief transition sweep bursts to fade naturally
  }

  _initMotes(count) {
    this.motes = [];
    for (let i = 0; i < count; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random(),
        ox: 0,
        oy: 0,
        ovx: 0,
        ovy: 0,
        z: 0.25 + Math.random() * 0.85,
        vx: (Math.random() - 0.5) * 0.012,
        vy: -0.008 - Math.random() * 0.018,
        r: 1.0 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2,
        color: this.palette[i % this.palette.length],
        alpha: 0.25 + Math.random() * 0.55,
      });
    }
  }

  resize() {
    const dpr = this.perf ? this.perf.dpr : Math.min(window.devicePixelRatio || 1, 1.75);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  spawnBurst(clientX, clientY, count = 14, colors = null) {
    const pal = colors || ['#fff6d6', '#ffd452', '#f3e8ff', '#f5d0fe'];
    const n = Math.min(count, 16);
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.28;
      const spd = 46 + Math.random() * 125;
      const maxLife = 0.7 + Math.random() * 0.45;
      this.bursts.push({
        x: clientX,
        y: clientY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 18,
        life: maxLife,
        maxLife,
        r: 3.4 + Math.random() * 3.8,
        color: pal[i % pal.length],
        rot: Math.random() * Math.PI,
        gravity: 16,
      });
    }
  }

  spawnFirework(nx, ny, count = 48) {
    const cx = nx * this.width;
    const cy = ny * this.height;
    const pal = ['#ffd452', '#f048e0', '#c8f92e', '#a855f7', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 280;
      this.bursts.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.9 + Math.random() * 0.7,
        maxLife: 1.6,
        r: 1.8 + Math.random() * 3.4,
        color: pal[Math.floor(Math.random() * pal.length)],
        gravity: 95,
      });
    }
  }

  /**
   * IGLOO-style 3D depth-projected crystal activation vortex.
   * Distinct geometry, palette, ring count, and orbit behavior per object type.
   */
  spawnCrystalActivation(clientX, clientY, style = 'sanctuary') {
    if (this.camera && this.camera.reducedMotion) return;
    const presets = {
      portal:    { sides: 6, rings: 3, shards: 36, maxR: 215, dur: 1.85, spin: 2.4, pal: ['#ffffff', '#f048e0', '#a855f7', '#ffd452'], tilt: 1.0 },
      skyship:   { sides: 8, rings: 3, shards: 28, maxR: 185, dur: 1.75, spin: 1.8, pal: ['#ffffff', '#67e8f9', '#ffd452', '#e0f2fe'], tilt: 0.50 },
      castle:    { sides: 6, rings: 3, shards: 34, maxR: 210, dur: 1.90, spin: 1.2, pal: ['#ffffff', '#ffd452', '#c4b5fd', '#93c5fd'], tilt: 0.88 },
      bridge:    { sides: 5, rings: 3, shards: 30, maxR: 195, dur: 1.70, spin: 2.5, pal: ['#ffffff', '#ffd452', '#f472b6', '#c084fc'], tilt: 0.62 },
      mischief:  { sides: 4, rings: 3, shards: 38, maxR: 220, dur: 1.80, spin: 3.6, pal: ['#ffffff', '#f048e0', '#c8f92e', '#fde047'], tilt: 0.94 },
      sanctuary: { sides: 8, rings: 3, shards: 26, maxR: 190, dur: 2.15, spin: 0.7, pal: ['#ffffff', '#ffd452', '#fde68a', '#e9d5ff'], tilt: 0.90 },
      finale:    { sides: 6, rings: 3, shards: 46, maxR: 245, dur: 2.10, spin: 2.0, pal: ['#ffffff', '#ffd452', '#f472b6', '#c084fc'], tilt: 0.96 },
      panda:     { sides: 6, rings: 4, shards: 48, maxR: 255, dur: 2.20, spin: 2.1, pal: ['#ffffff', '#ffd452', '#f048e0', '#c8f92e'], tilt: 0.92 },
    };
    const p = presets[style] || presets.sanctuary;
    const shards = [];
    for (let i = 0; i < p.shards; i++) {
      const ang = (Math.PI * 2 * i) / p.shards + (Math.random() - 0.5) * 0.32;
      shards.push({
        ang,
        orbitR: 16 + Math.random() * 34,
        speedR: 95 + Math.random() * 165,
        spin: (Math.random() - 0.5) * p.spin * 2.4,
        z: 1.0, // 1.0 = touch plane -> 0.12 = zooming straight toward camera!
        vz: 0.58 + Math.random() * 0.52,
        size: 5.2 + Math.random() * 6.8,
        color: p.pal[i % p.pal.length],
        rot: Math.random() * Math.PI,
      });
    }
    this.crystals.push({
      x: clientX,
      y: clientY,
      life: p.dur,
      maxLife: p.dur,
      sides: p.sides,
      rings: p.rings,
      maxR: p.maxR,
      spin: p.spin,
      tilt: p.tilt,
      pal: p.pal,
      shards,
    });
  }

  /**
   * Exact match to demo.mp4 (Lost Empires) fine pinpoint grain shimmer:
   * ultra-small circular matte-to-warm sand/gold/lavender grains drifting on a soft breeze.
   * Zero rings, zero portals, zero large diamond stars.
   */
  spawnMicroShimmer(count = 140) {
    if (this.camera && this.camera.reducedMotion) return;
    const pal = ['#ffffff', '#f1f5f9', '#e9d5ff', '#c4b5fd', '#ffd452'];
    for (let i = 0; i < count; i++) {
      const maxLife = 0.85 + Math.random() * 0.55;
      this.microGrains.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: 14 + Math.random() * 44,
        vy: -20 + Math.random() * 28,
        r: 0.70 + Math.random() * 1.25,
        life: maxLife,
        maxLife,
        alpha: 0.38 + Math.random() * 0.52,
        phase: Math.random() * Math.PI * 2,
        color: pal[i % pal.length],
      });
    }
  }

  spawnConfetti(count = 85) {
    if (this.camera && this.camera.reducedMotion) return;
    const pal = ['#ffd452', '#f472b6', '#c084fc', '#c8f92e', '#67e8f9', '#fff7dc'];
    for (let i = 0; i < count; i++) {
      this.confetti.push({
        x: Math.random() * this.width,
        y: -20 - Math.random() * this.height * 0.45,
        vx: (Math.random() - 0.5) * 95,
        vy: 110 + Math.random() * 140,
        w: 6 + Math.random() * 7,
        h: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
        life: 3.6 + Math.random() * 2.2,
        maxLife: 5.8,
        color: pal[i % pal.length],
        sway: Math.random() * Math.PI * 2,
      });
    }
  }

  update(dt, time) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    if (this.camera && this.camera.reducedMotion) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const cx = this.camera ? this.camera.x : 0;
    const cy = this.camera ? this.camera.y : 0;
    // Continuous idle motes disabled so stationary pages stay crystal clear
    // (particles run strictly during page transitions via TransitionController.run())
    this.ptrVx *= Math.exp(-8 * dt);
    this.ptrVy *= Math.exp(-8 * dt);
    void cx; void cy;

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.bursts.splice(i, 1);
        continue;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= Math.exp(-2.8 * dt);
      b.vy += (b.gravity || 140) * dt;
      const t = b.life / b.maxLife;
      const ease = Math.sin(t * Math.PI);
      const rad = b.r * (0.65 + 0.65 * ease);

      // Whisper-soft outer glow
      const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, rad * 2.4);
      grad.addColorStop(0, b.color + 'cc');
      grad.addColorStop(0.45, b.color + '44');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = Math.max(0, ease * 0.85);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(b.x, b.y, rad * 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Refined tapered 4-point diamond star (zero flat polka-dots)
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot || 0);
      ctx.globalAlpha = Math.max(0, ease * 0.95);
      ctx.fillStyle = '#fffdf7';
      const inner = rad * 0.26;
      ctx.beginPath();
      ctx.moveTo(0, -rad * 1.45);
      ctx.quadraticCurveTo(inner, -inner, rad * 1.45, 0);
      ctx.quadraticCurveTo(inner, inner, 0, rad * 1.45);
      ctx.quadraticCurveTo(-inner, inner, -rad * 1.45, 0);
      ctx.quadraticCurveTo(-inner, -inner, 0, -rad * 1.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // ---- IGLOO-style depth-projected crystal activation vortices ----
    for (let i = this.crystals.length - 1; i >= 0; i--) {
      const c = this.crystals[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.crystals.splice(i, 1);
        continue;
      }
      const prog = 1 - c.life / c.maxLife;
      const env = Math.sin(prog * Math.PI);
      const easeOut = 1 - Math.pow(1 - prog, 3);

      // Soft bright inner core halo — unmistakably vivid on mobile displays
      const coreR = Math.max(18, c.maxR * 0.72 * easeOut);
      const cg = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, coreR);
      cg.addColorStop(0, '#ffffffdd');
      cg.addColorStop(0.24, c.pal[1] + '99');
      cg.addColorStop(0.55, c.pal[2] + '33');
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = Math.min(1, env * 1.1);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(c.x, c.y, coreR, 0, Math.PI * 2);
      ctx.fill();

      // Layered counter-rotating faceted crystal energy rings (thick luminous strokes)
      for (let rIdx = 0; rIdx < c.rings; rIdx++) {
        const delay = rIdx * 0.10;
        const rp = Math.max(0, Math.min(1, (prog - delay) / (1 - delay)));
        if (rp <= 0) continue;
        const rad = c.maxR * (0.24 + 0.76 * (1 - Math.pow(1 - rp, 2.5))) * (0.64 + rIdx * 0.24);
        const dir = rIdx % 2 === 0 ? 1 : -1;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(1, c.tilt);
        ctx.rotate(dir * rp * c.spin * 1.5);
        ctx.globalAlpha = Math.min(1, Math.sin(rp * Math.PI) * 1.15);
        ctx.beginPath();
        for (let s = 0; s <= c.sides; s++) {
          const a = (Math.PI * 2 * s) / c.sides;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        // Fast double-pass glow (zero slow CPU shadowBlur!) — crisp on real phones
        ctx.strokeStyle = c.pal[rIdx % c.pal.length];
        ctx.lineWidth = rIdx === 0 ? 11.0 : 7.0;
        ctx.globalAlpha = Math.min(1, Math.sin(rp * Math.PI) * 0.34);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = rIdx === 0 ? 2.6 : 1.6;
        ctx.globalAlpha = Math.min(1, Math.sin(rp * Math.PI) * 0.96);
        ctx.stroke();
        ctx.restore();
      }

      // Orbiting & camera-approaching luminous crystal shards
      for (let k = 0; k < c.shards.length; k++) {
        const sh = c.shards[k];
        sh.ang += sh.spin * dt;
        sh.orbitR += sh.speedR * dt;
        sh.z = Math.max(0.16, sh.z - sh.vz * dt);
        const persp = 1.0 / (0.35 + sh.z * 0.75);
        const sx = c.x + Math.cos(sh.ang) * sh.orbitR * persp;
        const sy = c.y + Math.sin(sh.ang) * sh.orbitR * c.tilt * persp;
        const sz = sh.size * (0.75 + persp * 0.55);

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(sh.rot + prog * 2.4);
        ctx.globalAlpha = env * Math.min(1, 1.1 - sh.z * 0.45);
        ctx.fillStyle = sh.color;
        ctx.beginPath();
        ctx.moveTo(0, -sz * 1.45);
        ctx.lineTo(sz * 0.55, 0);
        ctx.lineTo(0, sz * 1.45);
        ctx.lineTo(-sz * 0.55, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // ---- Tumbling celebratory confetti & glowing ribbons ----
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const cf = this.confetti[i];
      cf.life -= dt;
      if (cf.life <= 0 || cf.y > this.height + 30) {
        this.confetti.splice(i, 1);
        continue;
      }
      cf.sway += dt * 3.2;
      cf.x += (cf.vx + Math.sin(cf.sway) * 32) * dt;
      cf.y += cf.vy * dt;
      cf.rot += cf.vrot * dt;
      const alpha = Math.min(1, cf.life / 0.85);
      ctx.save();
      ctx.translate(cf.x, cf.y);
      ctx.rotate(cf.rot);
      ctx.globalAlpha = alpha * 0.92;
      ctx.fillStyle = cf.color;
      ctx.fillRect(-cf.w * 0.5, -cf.h * 0.5, cf.w, cf.h);
      ctx.restore();
    }

    // ---- Exact demo.mp4 pinpoint micro-grains (soft circular sand/gold wind-stream) ----
    for (let i = this.microGrains.length - 1; i >= 0; i--) {
      const g = this.microGrains[i];
      g.life -= dt;
      if (g.life <= 0) {
        this.microGrains.splice(i, 1);
        continue;
      }
      const p = 1 - g.life / g.maxLife;
      const fade = p < 0.16 ? p / 0.16 : Math.pow(Math.max(0, 1 - (p - 0.16) / 0.84), 1.45);
      g.x += (g.vx + Math.sin(time * 2.4 + g.phase) * 14) * dt;
      g.y += (g.vy + Math.cos(time * 2.0 + g.phase) * 10) * dt;

      ctx.globalAlpha = g.alpha * fade;
      ctx.fillStyle = g.color;
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
