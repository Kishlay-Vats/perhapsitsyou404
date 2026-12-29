/**
 * Real-Time 3D-Projected Fantasy World & Interactive Scenes 02–06
 * MISSWISS: The Moonlit Realm
 *
 * Uses a smooth 3D perspective projection engine (x, y, z -> screen) tuned for
 * silky 60 FPS on integrated graphics, starring our exact Page1 panda identity.
 */

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeOutCubic(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }

class MoonlitStage {
  constructor({ canvas, overlay, camera, sound, sparks, perf, onNavigate }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.overlay = overlay;
    this.camera = camera;
    this.sound = sound;
    this.sparks = sparks;
    this.perf = perf;
    this.onNavigate = onNavigate;
    this.width = 1;
    this.height = 1;
    this.ready = false;
    this.pandaImg = null;
    this.stars = [];
    this.ambientMotes = [];
    this._initStars();
  }

  _initStars() {
    this.stars = [];
    for (let i = 0; i < 140; i++) {
      this.stars.push({
        x: (Math.random() - 0.5) * 2.2,
        y: (Math.random() - 0.5) * 1.4,
        z: 0.25 + Math.random() * 0.9,
        r: 0.7 + Math.random() * 1.9,
        phase: Math.random() * Math.PI * 2,
        color: i % 5 === 0 ? '#ffd452' : i % 3 === 0 ? '#f0a6ff' : '#eae2ff',
      });
    }
    this.ambientMotes = [];
    for (let i = 0; i < 48; i++) {
      this.ambientMotes.push({
        x: (Math.random() - 0.5) * 14,
        y: (Math.random() - 0.5) * 8,
        z: 2 + Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
        r: 1.5 + Math.random() * 3.0,
        color: ['#ffd452', '#f048e0', '#c8f92e', '#a855f7'][i % 4],
      });
    }
  }

  async ensureLoaded() {
    if (this.ready) return;
    await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { this.pandaImg = img; resolve(); };
      img.onerror = () => resolve();
      img.src = './public/assets/character/panda_sprite.png';
    });
    this.ready = true;
    this.resize();
  }

  resize() {
    const dpr = this.perf ? this.perf.dpr : Math.min(window.devicePixelRatio || 1, 1.75);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  project(x, y, z, camX = 0, camY = 0, camZ = -9, fov = 560) {
    const dz = z - camZ;
    if (dz <= 0.4) return null;
    const scale = fov / dz;
    return {
      x: this.width * 0.5 + (x - camX) * scale,
      y: this.height * 0.52 - (y - camY) * scale,
      scale,
      dz,
    };
  }

  drawSkyAndMoon(ctx, time, opts = {}) {
    const {
      top = '#070316',
      mid = '#1d0b42',
      bot = '#2f145c',
      moonX = 0.78,
      moonY = 0.22,
      moonR = Math.min(this.width, this.height) * 0.095,
      moonTint = '#ffffff',
      disco = 0,
    } = opts;

    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, top);
    grad.addColorStop(0.58, mid);
    grad.addColorStop(1, bot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Soft nebula clouds
    const px = this.camera.x * 26;
    const py = this.camera.y * 16;
    const neb = ctx.createRadialGradient(
      this.width * 0.65 - px * 0.4, this.height * 0.35 - py * 0.4, 20,
      this.width * 0.65 - px * 0.4, this.height * 0.35 - py * 0.4, this.width * 0.65
    );
    neb.addColorStop(0, 'rgba(168, 85, 247, 0.24)');
    neb.addColorStop(0.5, 'rgba(240, 72, 224, 0.10)');
    neb.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, this.width, this.height);

    // Twinkling starfield
    ctx.save();
    for (const s of this.stars) {
      const sx = this.width * 0.5 + s.x * this.width * 0.5 - px * s.z * 0.6;
      const sy = this.height * 0.45 + s.y * this.height * 0.5 - py * s.z * 0.5;
      const tw = 0.45 + 0.55 * Math.sin(time * 2.2 + s.phase);
      ctx.globalAlpha = tw * 0.9;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Giant luminous moon
    const mx = this.width * moonX - px * 0.25;
    const my = this.height * moonY - py * 0.25;
    const halo = ctx.createRadialGradient(mx, my, moonR * 0.4, mx, my, moonR * 3.1);
    halo.addColorStop(0, disco > 0.1 ? `hsla(${(time * 160) % 360}, 95%, 70%, 0.45)` : 'rgba(216, 200, 255, 0.42)');
    halo.addColorStop(0.4, 'rgba(168, 85, 247, 0.18)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, moonR * 3.1, 0, Math.PI * 2);
    ctx.fill();

    const mGrad = ctx.createRadialGradient(mx - moonR * 0.25, my - moonR * 0.25, moonR * 0.1, mx, my, moonR);
    mGrad.addColorStop(0, '#fffdf5');
    mGrad.addColorStop(0.65, moonTint);
    mGrad.addColorStop(1, '#9f7aea');
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.arc(mx, my, moonR, 0, Math.PI * 2);
    ctx.fill();

    // Soft atmospheric floor mist
    const mist = ctx.createLinearGradient(0, this.height * 0.62, 0, this.height);
    mist.addColorStop(0, 'rgba(130, 80, 210, 0)');
    mist.addColorStop(1, 'rgba(30, 14, 62, 0.72)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, this.height * 0.62, this.width, this.height * 0.38);
  }

  drawFloatingIsland(ctx, p, wUnits, hUnits, accent = '#f048e0', glow = 0.7, buildProgress = 1) {
    if (!p || buildProgress <= 0.01) return;
    const t = easeOutCubic(buildProgress);
    const w = wUnits * p.scale * t;
    const h = hUnits * p.scale * t;
    const x = p.x;
    const y = p.y;

    ctx.save();
    ctx.globalAlpha = clamp(t * 1.15, 0, 1);

    // Underside glowing crystal cone
    const rockGrad = ctx.createLinearGradient(x, y, x, y + h * 1.7);
    rockGrad.addColorStop(0, '#3a225f');
    rockGrad.addColorStop(0.55, '#1c0f38');
    rockGrad.addColorStop(1, '#0b0519');
    ctx.fillStyle = rockGrad;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y);
    ctx.lineTo(x + w * 0.5, y);
    ctx.lineTo(x + w * 0.22, y + h * 1.15);
    ctx.lineTo(x, y + h * 1.65);
    ctx.lineTo(x - w * 0.24, y + h * 1.05);
    ctx.closePath();
    ctx.fill();

    // Glowing seam rim on rock
    ctx.strokeStyle = accent;
    ctx.globalAlpha = glow * 0.55 * t;
    ctx.lineWidth = Math.max(1.2, p.scale * 0.03);
    ctx.beginPath();
    ctx.moveTo(x - w * 0.48, y + h * 0.06);
    ctx.lineTo(x, y + h * 0.32);
    ctx.lineTo(x + w * 0.48, y + h * 0.06);
    ctx.stroke();

    // Top enchanted surface ellipse
    ctx.globalAlpha = clamp(t * 1.15, 0, 1);
    const topGrad = ctx.createRadialGradient(x, y - h * 0.05, w * 0.06, x, y, w * 0.55);
    topGrad.addColorStop(0, '#9d6bff');
    topGrad.addColorStop(0.6, '#53279c');
    topGrad.addColorStop(1, '#2d125a');
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.52, h * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft glowing edge highlight
    ctx.strokeStyle = 'rgba(255, 212, 82, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }

  drawCrystal(ctx, p, sizeUnits, color = '#f048e0', time = 0, pulse = 1) {
    if (!p) return;
    const s = sizeUnits * p.scale * (0.94 + 0.06 * Math.sin(time * 2.5));
    ctx.save();
    // Halo
    const halo = ctx.createRadialGradient(p.x, p.y - s * 0.5, s * 0.05, p.x, p.y - s * 0.5, s * 1.4);
    halo.addColorStop(0, color + '88');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(p.x, p.y - s * 0.5, s * 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Main shard
    ctx.globalAlpha = 0.95;
    const g = ctx.createLinearGradient(p.x - s * 0.3, p.y - s, p.x + s * 0.3, p.y);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, color);
    g.addColorStop(1, '#2a0f5c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - s * 1.15);
    ctx.lineTo(p.x + s * 0.34, p.y - s * 0.45);
    ctx.lineTo(p.x + s * 0.22, p.y);
    ctx.lineTo(p.x - s * 0.22, p.y);
    ctx.lineTo(p.x - s * 0.34, p.y - s * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawRingPortal(ctx, cx, cy, radius, time, opts = {}) {
    const { color1 = '#f048e0', color2 = '#ffd452', color3 = '#c8f92e', intensity = 1 } = opts;
    ctx.save();
    ctx.translate(cx, cy);

    // Core glow
    const core = ctx.createRadialGradient(0, 0, radius * 0.1, 0, 0, radius * 1.35);
    core.addColorStop(0, `rgba(255, 248, 220, ${0.45 * intensity})`);
    core.addColorStop(0.42, `rgba(168, 85, 247, ${0.38 * intensity})`);
    core.addColorStop(0.75, `rgba(240, 72, 224, ${0.18 * intensity})`);
    core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.35, 0, Math.PI * 2);
    ctx.fill();

    // 3 concentric rotating segmented rings (Igloo / Lost Empires motion language)
    const rings = [
      { r: radius * 1.0, speed: 0.45, color: color1, dash: [radius * 0.7, radius * 0.24], w: 4.5 },
      { r: radius * 0.78, speed: -0.68, color: color2, dash: [radius * 0.45, radius * 0.18], w: 3.5 },
      { r: radius * 0.56, speed: 0.95, color: color3, dash: [radius * 0.22, radius * 0.14], w: 2.5 },
    ];
    for (const rg of rings) {
      ctx.save();
      ctx.rotate(time * rg.speed);
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = rg.w;
      ctx.shadowColor = rg.color;
      ctx.shadowBlur = 18 * intensity;
      ctx.setLineDash(rg.dash);
      ctx.beginPath();
      ctx.arc(0, 0, rg.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  drawPanda(ctx, xFrac, yFrac, heightFrac, time, opts = {}) {
    if (!this.pandaImg) return;
    const {
      bounce = 0,
      tilt = 0,
      flipX = false,
      scale = 1,
      rimColor = '#a855f7',
      bobSpeed = 1.9,
      bobAmp = 9,
    } = opts;

    const bob = Math.sin(time * bobSpeed) * bobAmp - bounce * 38;
    const h = this.height * heightFrac * scale;
    const w = h * (this.pandaImg.width / this.pandaImg.height);
    const px = this.width * xFrac - this.camera.x * 16;
    const py = this.height * yFrac + bob - this.camera.y * 8;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(tilt + Math.sin(time * 1.3) * 0.025);
    if (flipX) ctx.scale(-1, 1);

    // Subtle glowing pedestal aura behind panda
    ctx.shadowColor = rimColor;
    ctx.shadowBlur = 32;
    ctx.drawImage(this.pandaImg, -w * 0.5, -h * 0.85, w, h);
    ctx.restore();
  }

  drawAmbientMotes(ctx, time, camX, camY, camZ) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.ambientMotes) {
      const my = m.y + Math.sin(time * 0.9 + m.phase) * 0.55;
      const p = this.project(m.x, my, m.z, camX, camY, camZ, 520);
      if (!p) continue;
      const r = clamp(m.r * p.scale * 0.018, 1.0, 5.5);
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 2.4 + m.phase);
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function makeSceneOverlay(overlay, { code, title, headline, primaryLabel, onPrimary, secondaryLabel, onSecondary, extra }) {
  overlay.innerHTML = '';
  const badge = document.createElement('div');
  badge.className = 'scene-badge';
  badge.textContent = `${code} · ${title}`;
  overlay.appendChild(badge);

  const h = document.createElement('h1');
  h.className = 'scene-headline';
  h.textContent = headline;
  overlay.appendChild(h);

  const bubble = document.createElement('div');
  bubble.className = 'panda-bubble';
  bubble.setAttribute('role', 'status');
  overlay.appendChild(bubble);

  if (extra) extra(overlay, bubble);

  const row = document.createElement('div');
  row.className = 'scene-cta-row';
  if (secondaryLabel && onSecondary) {
    const s = document.createElement('button');
    s.type = 'button';
    s.className = 'magic-btn secondary';
    s.textContent = secondaryLabel;
    s.addEventListener('click', onSecondary);
    row.appendChild(s);
  }
  if (primaryLabel && onPrimary) {
    const p = document.createElement('button');
    p.type = 'button';
    p.className = 'magic-btn pulse';
    p.textContent = primaryLabel;
    p.addEventListener('click', onPrimary);
    row.appendChild(p);
  }
  overlay.appendChild(row);
  return { bubble, badge, headlineEl: h };
}

function showBubble(bubble, text, xPx, yPx, ms = 2500) {
  bubble.textContent = text;
  bubble.style.left = `${clamp(xPx, 120, window.innerWidth - 120)}px`;
  bubble.style.top = `${clamp(yPx, 90, window.innerHeight - 130)}px`;
  bubble.classList.add('show');
  clearTimeout(bubble._t);
  bubble._t = setTimeout(() => bubble.classList.remove('show'), ms);
}

/* =====================================================================
 * SCENE 02 — THE WORLD BUILDER
 * ===================================================================== */
export class Scene02WorldBuilder {
  constructor(stage) {
    this.stage = stage;
    this.ready = false;
    this.builtCount = 1;
    this.maxNodes = 5;
    this.nodeProgress = [1, 0, 0, 0, 0];
    this.pandaBounce = 0;
  }

  async init() {
    await this.stage.ensureLoaded();
    this.ready = true;
  }

  mount() {
    this.stage.canvas.classList.remove('hidden');
    this.builtCount = 1;
    this.nodeProgress = [1, 0, 0, 0, 0];
    const { bubble } = makeSceneOverlay(this.stage.overlay, {
      code: '02',
      title: 'The World Builder',
      headline: 'The realm is half-built… summon the rest.',
      secondaryLabel: '← Back',
      onSecondary: () => this.stage.onNavigate(0),
      primaryLabel: 'Summon Island ✨',
      onPrimary: (e) => {
        this.stage.sound.unlockFromGesture();
        if (this.builtCount < this.maxNodes) {
          this.builtCount += 1;
          this.pandaBounce = 1.0;
          this.stage.sound.playChime(392 * (1 + this.builtCount * 0.12), 0.55);
          this.stage.sparks.spawnBurst(this.stage.width * (0.28 + this.builtCount * 0.12), this.stage.height * 0.48, 30);
          if (this.builtCount === this.maxNodes) {
            e.target.textContent = 'Explore Realm →';
            showBubble(bubble, 'BOOM! Built like a pro! 😎', this.stage.width * 0.25, this.stage.height * 0.36);
          } else {
            e.target.textContent = `Summon Island (${this.builtCount}/${this.maxNodes}) ✨`;
            showBubble(bubble, 'Nice! One more…', this.stage.width * 0.25, this.stage.height * 0.36, 1600);
          }
        } else {
          this.stage.onNavigate(2);
        }
      },
    });
    this.bubble = bubble;
  }

  unmount() { this.stage.overlay.innerHTML = ''; }
  resize() { this.stage.resize(); }

  render(dt, time) {
    const ctx = this.stage.ctx;
    this.pandaBounce *= Math.exp(-5 * dt);
    const camX = this.stage.camera.x * 0.9;
    const camY = 0.35 + this.stage.camera.y * -0.35;
    const camZ = -5.6;

    this.stage.drawSkyAndMoon(ctx, time, { moonX: 0.78, moonY: 0.2 });

    // Orbital blueprint ring pedestal on horizon
    const ped = this.stage.project(0.5, -1.3, 4.5, camX, camY, camZ);
    if (ped) {
      ctx.save();
      ctx.translate(ped.x, ped.y);
      ctx.scale(1, 0.28);
      ctx.strokeStyle = 'rgba(200, 249, 46, 0.4)';
      ctx.lineWidth = 3;
      ctx.setLineDash([18, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, ped.scale * 4.5, time * 0.25, time * 0.25 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const islands = [
      { x: 1.0, y: -0.9, z: 3.5, w: 3.4, h: 1.2, c: '#f048e0' },
      { x: -1.8, y: 0.2, z: 5.5, w: 2.5, h: 0.95, c: '#c8f92e' },
      { x: 3.2, y: 0.4, z: 5.0, w: 2.6, h: 1.0, c: '#ffd452' },
      { x: 0.4, y: 1.4, z: 7.4, w: 2.9, h: 1.15, c: '#a855f7' },
      { x: 4.1, y: 1.9, z: 8.6, w: 2.3, h: 0.95, c: '#38bdf8' },
    ];

    islands.forEach((isl, i) => {
      const target = i < this.builtCount ? 1 : 0.14;
      this.nodeProgress[i] = lerp(this.nodeProgress[i], target, Math.min(1, dt * 3.5));
      const floatY = isl.y + Math.sin(time * 1.1 + i * 1.4) * 0.14;
      const p = this.stage.project(isl.x, floatY, isl.z, camX, camY, camZ);
      this.stage.drawFloatingIsland(ctx, p, isl.w, isl.h, isl.c, i < this.builtCount ? 0.9 : 0.25, this.nodeProgress[i]);
      if (i < this.builtCount && p) {
        this.stage.drawCrystal(ctx, this.stage.project(isl.x - 0.35, floatY + 0.15, isl.z, camX, camY, camZ), 0.72, isl.c, time + i, 0.95);
        this.stage.drawCrystal(ctx, this.stage.project(isl.x + 0.45, floatY + 0.12, isl.z, camX, camY, camZ), 0.48, '#ffd452', time + i * 2, 0.8);
      }
    });

    // Glowing bridges between built islands
    if (this.builtCount >= 2) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 212, 82, 0.72)';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#f048e0';
      ctx.shadowBlur = 14;
      for (let i = 1; i < this.builtCount; i++) {
        const a = this.stage.project(islands[0].x, islands[0].y, islands[0].z, camX, camY, camZ);
        const b = this.stage.project(islands[i].x, islands[i].y, islands[i].z, camX, camY, camZ);
        if (!a || !b) continue;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo((a.x + b.x) * 0.5, Math.min(a.y, b.y) - 42, b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    this.stage.drawAmbientMotes(ctx, time, camX, camY, camZ);
    this.stage.drawPanda(ctx, 0.21, 0.98, 0.58, time, { bounce: this.pandaBounce, rimColor: '#c8f92e' });
  }
}

/* =====================================================================
 * SCENE 03 — THE EXPLORATION
 * ===================================================================== */
export class Scene03Exploration {
  constructor(stage) {
    this.stage = stage;
    this.ready = false;
    this.found = [false, false, false];
    this.pandaBounce = 0;
  }

  async init() {
    await this.stage.ensureLoaded();
    this.ready = true;
  }

  mount() {
    this.stage.canvas.classList.remove('hidden');
    this.found = [false, false, false];
    const landmarks = [
      { idx: 0, x: -2.4, y: -0.4, z: 3.4, c: '#a855f7', label: 'Crystal Shrine', msg: 'Whoa — glowing since day one! 💎' },
      { idx: 1, x: 0.6, y: 0.5, z: 4.8, c: '#ffd452', label: 'Lantern Arch', msg: 'Warm vibes only! 🏮' },
      { idx: 2, x: 3.2, y: -0.5, z: 3.8, c: '#38bdf8', label: 'Moon Falls', msg: 'Waterfall check: 10/10! 🌊' },
    ];
    this.landmarks = landmarks;
    this.landmarkEls = [];

    const { bubble } = makeSceneOverlay(this.stage.overlay, {
      code: '03',
      title: 'The Exploration',
      headline: 'Discover the 3 glowing landmarks.',
      secondaryLabel: '← Back',
      onSecondary: () => this.stage.onNavigate(1),
      primaryLabel: 'Next: Mischief →',
      onPrimary: () => this.stage.onNavigate(3),
      extra: (ov, bub) => {
        landmarks.forEach((lm, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'hotspot hotspot-portal';
          btn.setAttribute('aria-label', `Discover ${lm.label}`);
          Object.assign(btn.style, {
            left: '50%',
            top: '50%',
            width: '74px',
            height: '74px',
          });
          const tag = document.createElement('span');
          tag.className = 'portal-label';
          tag.textContent = lm.label;
          btn.appendChild(tag);
          btn.addEventListener('click', (e) => {
            this.stage.sound.unlockFromGesture();
            this.found[idx] = true;
            this.pandaBounce = 0.9;
            tag.textContent = '✓ ' + lm.label;
            this.stage.sound.playChime(523.25 + idx * 140, 0.6);
            this.stage.sparks.spawnBurst(e.clientX, e.clientY, 28, ['#c8f92e', '#ffd452', '#f048e0']);
            showBubble(bub, lm.msg, e.clientX, e.clientY - 56, 2200);
          });
          ov.appendChild(btn);
          this.landmarkEls.push(btn);
        });
      },
    });
    this.bubble = bubble;
  }

  unmount() { this.stage.overlay.innerHTML = ''; }
  resize() { this.stage.resize(); }

  render(dt, time) {
    const ctx = this.stage.ctx;
    this.pandaBounce *= Math.exp(-5 * dt);
    const camX = Math.sin(time * 0.25) * 0.55 + this.stage.camera.x * 0.85;
    const camY = 0.3 + Math.cos(time * 0.3) * 0.14 + this.stage.camera.y * -0.3;
    const camZ = -6.0;

    this.stage.drawSkyAndMoon(ctx, time, { moonX: 0.54, moonY: 0.2, moonR: Math.min(this.stage.width, this.stage.height) * 0.11, top: '#05081d', mid: '#18104a', bot: '#31125e' });

    // Distant castle silhouette
    const cw = this.stage.width * 0.18;
    const cx = this.stage.width * 0.54 - camX * 18;
    const cy = this.stage.height * 0.42;
    ctx.fillStyle = '#24104b';
    ctx.fillRect(cx - cw * 0.4, cy, cw * 0.8, cw * 0.6);
    for (let i = -2; i <= 2; i++) {
      const tx = cx + i * cw * 0.19;
      const th = cw * (i === 0 ? 0.58 : Math.abs(i) === 1 ? 0.42 : 0.3);
      ctx.fillRect(tx - cw * 0.05, cy - th + 16, cw * 0.1, th);
      ctx.beginPath();
      ctx.moveTo(tx - cw * 0.07, cy - th + 16);
      ctx.lineTo(tx, cy - th - cw * 0.14);
      ctx.lineTo(tx + cw * 0.07, cy - th + 16);
      ctx.closePath();
      ctx.fillStyle = '#3b1c7a';
      ctx.fill();
      ctx.fillStyle = '#24104b';
    }

    // 3 landmark islands + live-projected interactive hotspots
    (this.landmarks || []).forEach((il, i) => {
      const fy = il.y + Math.sin(time * 1.3 + i * 2) * 0.14;
      const p = this.stage.project(il.x, fy, il.z, camX, camY, camZ);
      this.stage.drawFloatingIsland(ctx, p, 2.5, 0.9, il.c, this.found[i] ? 1.0 : 0.65, 1);
      const cp = this.stage.project(il.x, fy + 0.15, il.z, camX, camY, camZ);
      this.stage.drawCrystal(ctx, cp, 0.85, il.c, time + i, this.found[i] ? 1.2 : 0.78);
      if (this.landmarkEls && this.landmarkEls[i] && cp) {
        this.landmarkEls[i].style.left = `${cp.x}px`;
        this.landmarkEls[i].style.top = `${cp.y - 34}px`;
      }
      if (i === 2 && p) {
        const wfGrad = ctx.createLinearGradient(p.x, p.y, p.x, this.stage.height);
        wfGrad.addColorStop(0, 'rgba(130, 225, 255, 0.78)');
        wfGrad.addColorStop(1, 'rgba(130, 225, 255, 0)');
        ctx.fillStyle = wfGrad;
        ctx.fillRect(p.x - 16, p.y + 8, 32, this.stage.height - p.y);
      }
    });

    this.stage.drawAmbientMotes(ctx, time, camX, camY, camZ);
    this.stage.drawPanda(ctx, 0.16, 0.98, 0.48, time, { bounce: this.pandaBounce, rimColor: '#38bdf8' });
  }
}

/* =====================================================================
 * SCENE 04 — THE MISCHIEF
 * ===================================================================== */
export class Scene04Mischief {
  constructor(stage) {
    this.stage = stage;
    this.ready = false;
    this.chaos = 0;
    this.pandaX = 0.5;
    this.pandaTargetX = 0.5;
    this.pandaFlip = false;
    this.pandaBounce = 0;
    this.quips = [
      'Oops… I touched the button! 😂',
      'Disco moon activated!! 🪩',
      'Stealing the shiny crystal… yoink! ✨',
      'Wait, who gave me admin access? 😎',
    ];
    this.quipIdx = 0;
  }

  async init() {
    await this.stage.ensureLoaded();
    this.ready = true;
  }

  mount() {
    this.stage.canvas.classList.remove('hidden');
    this.chaos = 0;
    this.pandaX = 0.22;
    this.pandaTargetX = 0.22;

    makeSceneOverlay(this.stage.overlay, {
      code: '04',
      title: 'The Mischief',
      headline: 'Do NOT press the chaos button.',
      secondaryLabel: '← Back',
      onSecondary: () => this.stage.onNavigate(2),
      primaryLabel: 'Next: The Portal →',
      onPrimary: () => this.stage.onNavigate(4),
      extra: (ov, bub) => {
        const prankBtn = document.createElement('button');
        prankBtn.type = 'button';
        prankBtn.className = 'magic-btn';
        prankBtn.textContent = 'Don’t Press Me 👀';
        Object.assign(prankBtn.style, {
          position: 'absolute',
          left: '50%',
          top: '30%',
          transform: 'translateX(-50%)',
          pointerEvents: 'auto',
          borderColor: '#c8f92e',
          background: 'linear-gradient(135deg, #f048e0, #ff6b35)',
        });
        prankBtn.addEventListener('click', (e) => {
          this.stage.sound.unlockFromGesture();
          this.stage.sound.playMischiefGlitch();
          this.chaos = 1.0;
          this.pandaBounce = 1.1;
          this.pandaTargetX = 0.18 + Math.random() * 0.14;
          this.pandaFlip = false;
          this.stage.camera.nudge((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.4, 0.04);
          this.stage.sparks.spawnBurst(e.clientX, e.clientY, 38, ['#c8f92e', '#f048e0', '#ffd452', '#38bdf8']);
          const q = this.quips[this.quipIdx % this.quips.length];
          this.quipIdx += 1;
          showBubble(bub, q, this.stage.width * 0.28, this.stage.height * 0.36, 2200);
        });
        ov.appendChild(prankBtn);
      },
    });
  }

  unmount() { this.stage.overlay.innerHTML = ''; }
  resize() { this.stage.resize(); }

  render(dt, time) {
    const ctx = this.stage.ctx;
    this.chaos = Math.max(0, this.chaos - dt * 0.55);
    this.pandaBounce *= Math.exp(-4.5 * dt);
    this.pandaX = lerp(this.pandaX, this.pandaTargetX, Math.min(1, dt * 6));

    const shakeX = Math.sin(time * 42) * this.chaos * 0.35;
    const shakeY = Math.cos(time * 36) * this.chaos * 0.2;
    this.stage.drawSkyAndMoon(ctx, time, { moonX: 0.72, moonY: 0.24, disco: this.chaos });

    // Bouncing tilted floating islands
    for (let i = 0; i < 4; i++) {
      const ix = -0.8 + i * 1.9 + Math.sin(time * (1.8 + this.chaos * 5) + i) * 0.45;
      const iy = -0.7 + Math.abs(Math.sin(time * (2.2 + this.chaos * 6) + i * 1.3)) * (0.4 + this.chaos * 1.1);
      const p = this.stage.project(ix, iy, 4.2 + (i % 2) * 1.4, shakeX, shakeY, -5.8);
      this.stage.drawFloatingIsland(ctx, p, 2.0, 0.72, i % 2 === 0 ? '#c8f92e' : '#f048e0', 0.9, 1);
      this.stage.drawCrystal(ctx, this.stage.project(ix, iy + 0.15, 4.2 + (i % 2) * 1.4, shakeX, shakeY, -5.8), 0.65, '#ffd452', time * 2 + i, 1);
    }

    this.stage.drawAmbientMotes(ctx, time, shakeX, shakeY, -6.5);
    this.stage.drawPanda(ctx, this.pandaX, 0.98, 0.58, time, {
      bounce: this.pandaBounce,
      tilt: Math.sin(time * 10) * this.chaos * 0.12,
      flipX: false,
      rimColor: this.chaos > 0.2 ? '#c8f92e' : '#f048e0',
    });
  }
}

/* =====================================================================
 * SCENE 05 — THE UNEXPECTED
 * ===================================================================== */
export class Scene05Unexpected {
  constructor(stage) {
    this.stage = stage;
    this.ready = false;
    this.notes = [
      'Zero boring days 😂',
      'Certified Techie Legend 😎',
      'Best chaotic partner-in-crime ✨',
      'Here’s to louder laughs! 🎉',
    ];
    this.activeNote = 0;
  }

  async init() {
    await this.stage.ensureLoaded();
    this.ready = true;
  }

  mount() {
    this.stage.canvas.classList.remove('hidden');
    this.activeNote = 0;
    const { bubble } = makeSceneOverlay(this.stage.overlay, {
      code: '05',
      title: 'The Unexpected',
      headline: 'A hidden portal just opened.',
      secondaryLabel: '← Back',
      onSecondary: () => this.stage.onNavigate(3),
      primaryLabel: 'Enter Birthday Finale →',
      onPrimary: () => this.stage.onNavigate(5),
      extra: (ov, bub) => {
        const orbBtn = document.createElement('button');
        orbBtn.type = 'button';
        orbBtn.className = 'hotspot hotspot-portal';
        orbBtn.setAttribute('aria-label', 'Reveal floating friendship memory');
        Object.assign(orbBtn.style, {
          left: '56%',
          top: '50%',
          width: '180px',
          height: '180px',
        });
        const lbl = document.createElement('span');
        lbl.className = 'portal-label';
        lbl.textContent = 'Tap Portal';
        orbBtn.appendChild(lbl);
        orbBtn.addEventListener('click', (e) => {
          this.stage.sound.unlockFromGesture();
          this.stage.sound.playChime(659.25 + this.activeNote * 80, 0.75);
          this.stage.sparks.spawnBurst(e.clientX, e.clientY, 32, ['#ffd452', '#d8c8ff', '#f048e0']);
          const text = this.notes[this.activeNote % this.notes.length];
          this.activeNote += 1;
          showBubble(bub, text, this.stage.width * 0.56, this.stage.height * 0.30, 2600);
        });
        ov.appendChild(orbBtn);
      },
    });
    this.bubble = bubble;
  }

  unmount() { this.stage.overlay.innerHTML = ''; }
  resize() { this.stage.resize(); }

  render(dt, time) {
    const ctx = this.stage.ctx;
    this.stage.drawSkyAndMoon(ctx, time, { top: '#040614', mid: '#120836', bot: '#260b47', moonX: 0.56, moonY: 0.5, moonR: Math.min(this.stage.width, this.stage.height) * 0.08 });

    const px = this.stage.width * 0.56 - this.stage.camera.x * 18;
    const py = this.stage.height * 0.50 - this.stage.camera.y * 12;
    const pr = Math.min(this.stage.width, this.stage.height) * 0.24;
    this.stage.drawRingPortal(ctx, px, py, pr, time, { color1: '#a855f7', color2: '#ffd452', color3: '#f048e0', intensity: 1.15 });

    // Orbiting memory shards around the portal
    for (let i = 0; i < 6; i++) {
      const ang = time * 0.55 + (Math.PI * 2 * i) / 6;
      const ox = px + Math.cos(ang) * pr * 1.32;
      const oy = py + Math.sin(ang) * pr * 0.58;
      ctx.save();
      ctx.fillStyle = i % 2 === 0 ? '#ffd452' : '#c8f92e';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(ox, oy, 7 + Math.sin(time * 3 + i) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    this.stage.drawAmbientMotes(ctx, time, this.stage.camera.x * 0.6, this.stage.camera.y * -0.4, -9);
    this.stage.drawPanda(ctx, 0.2, 0.98, 0.56, time, { rimColor: '#ffd452' });
  }
}

/* =====================================================================
 * SCENE 06 — THE BIRTHDAY FINALE
 * ===================================================================== */
export class Scene06Finale {
  constructor(stage) {
    this.stage = stage;
    this.ready = false;
    this.fwTimer = 0;
    this.pandaBounce = 0;
  }

  async init() {
    await this.stage.ensureLoaded();
    this.ready = true;
  }

  mount() {
    this.stage.canvas.classList.remove('hidden');
    this.fwTimer = 0.2;
    this.stage.sparks.spawnFirework(0.55, 0.28, 60);
    this.stage.sparks.spawnFirework(0.28, 0.24, 48);

    makeSceneOverlay(this.stage.overlay, {
      code: '06',
      title: 'The Birthday Finale',
      headline: 'Happy Birthday! May every realm be yours. 🎉',
      secondaryLabel: 'Replay Journey ↺',
      onSecondary: () => this.stage.onNavigate(0),
      primaryLabel: 'Launch Fireworks 🎆',
      onPrimary: () => {
        this.stage.sound.unlockFromGesture();
        this.stage.sound.playFireworkPop();
        this.pandaBounce = 1.0;
        this.stage.sparks.spawnFirework(0.2 + Math.random() * 0.6, 0.16 + Math.random() * 0.34, 65);
        this.stage.sparks.spawnFirework(0.2 + Math.random() * 0.6, 0.16 + Math.random() * 0.34, 55);
      },
    });
  }

  unmount() { this.stage.overlay.innerHTML = ''; }
  resize() { this.stage.resize(); }

  _drawBirthdayCake(ctx, cx, cy, s, time) {
    ctx.save();
    // Glowing golden cake halo
    const halo = ctx.createRadialGradient(cx, cy - s * 0.6, s * 0.2, cx, cy - s * 0.6, s * 2.1);
    halo.addColorStop(0, 'rgba(255, 212, 82, 0.38)');
    halo.addColorStop(0.5, 'rgba(240, 72, 224, 0.16)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.6, s * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Base pedestal
    ctx.fillStyle = '#3b1c7a';
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.18, s * 1.15, s * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd452';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Tier 1 (violet + gold frosting)
    const drawTier = (ty, tw, th, c1, c2) => {
      const g = ctx.createLinearGradient(cx - tw, ty, cx + tw, ty);
      g.addColorStop(0, c1);
      g.addColorStop(0.5, c2);
      g.addColorStop(1, c1);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(cx - tw, ty - th, tw * 2, th, 10);
      ctx.fill();
      ctx.fillStyle = '#fff5f8';
      ctx.beginPath();
      ctx.ellipse(cx, ty - th, tw, th * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawTier(cy + s * 0.12, s * 0.88, s * 0.48, '#6d28d9', '#ec4899');
    drawTier(cy - s * 0.32, s * 0.64, s * 0.40, '#9333ea', '#f0abfc');
    drawTier(cy - s * 0.68, s * 0.42, s * 0.32, '#c026d3', '#fde047');

    // 3 flickering glowing candles
    [-0.22, 0, 0.22].forEach((ox, i) => {
      const x = cx + ox * s;
      const topY = cy - s * 1.0 - s * 0.26;
      ctx.fillStyle = i === 1 ? '#c8f92e' : '#ffd452';
      ctx.fillRect(x - 4, topY, 8, s * 0.28);

      const flk = 0.88 + 0.16 * Math.sin(time * 12 + i * 2.1);
      const flame = ctx.createRadialGradient(x, topY - 8, 2, x, topY - 8, 18 * flk);
      flame.addColorStop(0, '#fffdf0');
      flame.addColorStop(0.45, '#ffd452');
      flame.addColorStop(1, 'rgba(240, 72, 224, 0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.arc(x, topY - 8, 18 * flk, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  render(dt, time) {
    const ctx = this.stage.ctx;
    this.pandaBounce *= Math.exp(-4.5 * dt);
    this.fwTimer -= dt;
    if (this.fwTimer <= 0 && !this.stage.camera.reducedMotion) {
      this.fwTimer = 1.6 + Math.random() * 1.4;
      this.stage.sparks.spawnFirework(0.2 + Math.random() * 0.62, 0.16 + Math.random() * 0.3, 42);
    }

    this.stage.drawSkyAndMoon(ctx, time, {
      top: '#09031f',
      mid: '#230b4d',
      bot: '#3b105f',
      moonX: 0.62,
      moonY: 0.24,
      moonR: Math.min(this.stage.width, this.stage.height) * 0.115,
      moonTint: '#fff3c4',
    });

    const cakeX = this.stage.width * 0.60 - this.stage.camera.x * 16;
    const cakeY = this.stage.height * 0.72 - this.stage.camera.y * 8;
    const cakeS = Math.min(this.stage.width, this.stage.height) * 0.145;

    this.stage.drawRingPortal(ctx, cakeX, cakeY - cakeS * 0.55, cakeS * 1.75, time * 0.6, {
      color1: '#ffd452',
      color2: '#f048e0',
      color3: '#c8f92e',
      intensity: 0.72,
    });
    this._drawBirthdayCake(ctx, cakeX, cakeY, cakeS, time);

    this.stage.drawAmbientMotes(ctx, time, this.stage.camera.x * 0.5, this.stage.camera.y * -0.4, -9);
    this.stage.drawPanda(ctx, 0.24, 0.99, 0.62, time, {
      bounce: Math.abs(Math.sin(time * 2.1)) * 0.25 + this.pandaBounce,
      rimColor: '#ffd452',
    });
  }
}

export { MoonlitStage };
