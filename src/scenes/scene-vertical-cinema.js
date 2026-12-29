/**
 * Rebuilt 3-Plane Vertical-First Cinematic WebGL2 Engine — Scenes 03, 04, 05, 06
 * ZERO duplicate text, ZERO double Pandas, ZERO chopped signs, ZERO modal slabs.
 *
 * Uses clean, text-free, character-free painted backdrops (`s03_clean_bg.jpg` .. `s06_clean_bg.jpg`)
 * paired with ONE crisp foreground hero Panda sprite, live WebGL2 environmental shaders,
 * and distinct scene-specific camera choreography on BOTH mobile (390×844) & desktop (1440×900).
 */
const BG_ASPECT = 900 / 1600;

const VERT_SRC = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uBgTex;
uniform float uTime;
uniform vec2 uParallax;
uniform float uZoom;
uniform float uScaleX;
uniform float uScaleY;
uniform float uPanX;
uniform float uPanY;
uniform float uReducedMotion;
uniform float uChaos;
uniform float uGlowIntensity;
uniform vec2 uGlowPos;
uniform vec3 uGlowColor;
uniform float uWaterStrength;
uniform float uWaterY;
uniform float uWarmth;

vec2 coverUv(vec2 uv) {
  vec2 c = (uv - 0.5) / uZoom;
  return vec2(c.x * uScaleX + 0.5 + uPanX, c.y * uScaleY + 0.5 + uPanY);
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  float motion = 1.0 - uReducedMotion;
  vec2 drift = vec2(sin(uTime * 0.24) * 0.0022, cos(uTime * 0.18) * 0.0016) * motion;
  vec2 uv = coverUv(vUv) - (uParallax * 0.012 + drift) * motion;

  // On wide desktop viewports, keep vertical plate framed beautifully without stretching
  vec2 sUv = clamp(uv, 0.003, 0.997);
  vec3 col = texture(uBgTex, sUv).rgb;

  // Drifting volumetric lavender clouds
  float cn = noise(vec2(sUv.x * 3.8 - uTime * 0.05, sUv.y * 4.5));
  float cb = smoothstep(0.28, 0.54, sUv.y) * smoothstep(0.84, 0.58, sUv.y);
  col = mix(col, col + vec3(0.42, 0.25, 0.74) * 0.26, cn * cb * 0.36 * motion);

  // Soft moonlight halo pulse
  float md = length((sUv - vec2(0.50, 0.14)) * vec2(0.75, 1.0));
  col += vec3(0.78, 0.68, 1.0) * exp(-md * md * 14.0) * (0.10 + 0.04 * sin(uTime * 0.85));

  // Optional water/waterfall shimmer
  if (uWaterStrength > 0.01) {
    float wb = smoothstep(uWaterY - 0.05, uWaterY + 0.04, sUv.y) * smoothstep(1.0, uWaterY + 0.14, sUv.y);
    float rip = 0.5 + 0.5 * sin(sUv.x * 56.0 + uTime * 2.1 + sin(sUv.y * 82.0 - uTime * 1.5));
    col += vec3(0.70, 0.80, 1.0) * wb * rip * 0.075 * uWaterStrength * motion;
  }

  // Optional sanctuary / finale golden warmth
  if (uWarmth > 0.01) {
    col += vec3(0.14, 0.08, 0.02) * uWarmth * exp(-pow((sUv.y - 0.45) * 2.2, 2.0));
  }

  // Interactive discovery highlight
  if (uGlowIntensity > 0.01) {
    float gd = length((sUv - uGlowPos) * vec2(0.75, 1.0));
    col += uGlowColor * exp(-gd * gd * 28.0) * 0.28 * uGlowIntensity;
  }

  // Playful mischief wave (Scene 04)
  if (uChaos > 0.01) {
    float hw = 0.5 + 0.5 * sin(uTime * 9.5 + sUv.y * 6.0);
    col += mix(vec3(0.95, 0.28, 0.90), vec3(0.78, 1.0, 0.26), hw) * uChaos * 0.18;
  }

  // Subtle cinematic edge vignette
  float vig = smoothstep(1.05, 0.34, length((vUv - 0.5) * vec2(1.05, 1.0)));
  col *= mix(0.78, 1.04, vig);
  fragColor = vec4(col, 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) || 'Cinema shader error');
  }
  return s;
}

class CleanCinemaScene {
  constructor({ id, bgSrc, overlay, camera, sound, sparks, perf, onNavigate, fx = {} }) {
    this.id = id;
    this.bgSrc = bgSrc;
    this.overlay = overlay;
    this.camera = camera;
    this.sound = sound;
    this.sparks = sparks;
    this.perf = perf;
    this.onNavigate = onNavigate;
    this.fx = fx;

    this.canvas = document.createElement('canvas');
    this.canvas.id = `${this.id}-canvas`;
    this.canvas.className = 'stage-canvas hidden';
    this.canvas.setAttribute('aria-hidden', 'true');
    const stage = document.getElementById('stage');
    stage.insertBefore(this.canvas, stage.querySelector('#fx-canvas'));

    this.gl = null;
    this.program = null;
    this.uniforms = {};
    this.ready = false;
    this._mounted = false;
    this._t = 0;
    this._timers = [];
    this.panX = 0;
    this.panY = 0;
    this.targetPanX = 0;
    this.targetPanY = 0;
    this.glow = 0;
    this.glowTarget = 0;
    this.glowPos = [0.5, 0.5];
    this.glowColor = [1.0, 0.86, 0.4];
    this.chaos = 0;
    this.bubbleEl = null;
    this._bubbleTimer = null;
  }

  _later(fn, ms) {
    const id = setTimeout(fn, ms);
    this._timers.push(id);
    return id;
  }

  async init() {
    this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!this.gl) throw new Error('WebGL2 unavailable');
    const gl = this.gl;

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT_SRC));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG_SRC));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || 'Cinema link error');
    }
    this.program = prog;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    [
      'uBgTex', 'uTime', 'uParallax', 'uZoom', 'uScaleX', 'uScaleY', 'uPanX', 'uPanY',
      'uReducedMotion', 'uChaos', 'uGlowIntensity', 'uGlowPos', 'uGlowColor',
      'uWaterStrength', 'uWaterY', 'uWarmth',
    ].forEach((n) => { this.uniforms[n] = gl.getUniformLocation(prog, n); });

    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error(`Failed to load ${this.bgSrc}`));
      i.src = this.bgSrc;
    });

    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.uniform1i(this.uniforms.uBgTex, 0);

    this.ready = true;
    this.resize();
  }

  _computeScales() {
    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    const va = vw / vh;
    // Always fill cleanly edge-to-edge without letterboxing or distortion
    if (va > BG_ASPECT) {
      return { scaleX: 1.0, scaleY: BG_ASPECT / va };
    }
    return { scaleX: va / BG_ASPECT, scaleY: 1.0 };
  }

  showBubble(text, xPx, yPx, duration = 2900) {
    if (!this.bubbleEl) return;
    const padX = Math.min(142, window.innerWidth * 0.36);
    const cx = Math.max(padX, Math.min(window.innerWidth - padX, xPx));
    const cy = Math.max(76, Math.min(window.innerHeight - 165, yPx));
    this.bubbleEl.textContent = text;
    this.bubbleEl.style.left = `${cx}px`;
    this.bubbleEl.style.top = `${cy}px`;
    this.bubbleEl.classList.remove('show');
    void this.bubbleEl.offsetWidth;
    this.bubbleEl.classList.add('show');
    if (this._bubbleTimer) clearTimeout(this._bubbleTimer);
    this._bubbleTimer = setTimeout(() => {
      if (this.bubbleEl) this.bubbleEl.classList.remove('show');
    }, duration);
  }

  mountBase(backIdx, nextIdx, backText, nextText, badgeText) {
    this._mounted = true;
    this._t = 0;
    this.chaos = 0;
    this.panX = 0;
    this.panY = 0;
    this.targetPanX = 0;
    this.targetPanY = 0;
    this.canvas.classList.remove('hidden');
    this.overlay.innerHTML = '';

    const badge = document.createElement('div');
    badge.className = 'cm-badge';
    badge.innerHTML = `<span class="cm-dot"></span><span>${badgeText}</span>`;
    this.overlay.appendChild(badge);

    const layer = document.createElement('div');
    layer.className = 'cm-layer';
    this.overlay.appendChild(layer);

    const row = document.createElement('div');
    row.className = 'scene-cta-row';
    if (typeof backIdx === 'number') {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'magic-btn secondary';
      b.textContent = backText;
      b.addEventListener('click', () => this.onNavigate(backIdx));
      row.appendChild(b);
    }
    if (typeof nextIdx === 'number') {
      const n = document.createElement('button');
      n.type = 'button';
      n.className = 'magic-btn pulse';
      n.textContent = nextText;
      n.addEventListener('click', () => this.onNavigate(nextIdx));
      row.appendChild(n);
    }
    this.overlay.appendChild(row);

    const bubble = document.createElement('div');
    bubble.className = 'panda-bubble';
    bubble.setAttribute('role', 'status');
    this.overlay.appendChild(bubble);
    this.bubbleEl = bubble;

    this.resize();
    return layer;
  }

  unmount() {
    this._mounted = false;
    this._timers.forEach((id) => clearTimeout(id));
    this._timers = [];
    this.canvas.classList.add('hidden');
    this.overlay.innerHTML = '';
    if (this._bubbleTimer) clearTimeout(this._bubbleTimer);
    this.camera.resetFocus();
  }

  resize() {
    if (!this.gl) return;
    const dpr = this.perf ? this.perf.dpr : Math.min(window.devicePixelRatio || 1, 1.75);
    this.canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    this.canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  renderBase(dt, time) {
    if (!this.ready || !this.gl || !this._mounted) return;
    this._t += dt;
    this.panX += (this.targetPanX - this.panX) * Math.min(1, dt * 3.0);
    this.panY += (this.targetPanY - this.panY) * Math.min(1, dt * 3.0);
    this.glow += (this.glowTarget - this.glow) * Math.min(1, dt * 5.0);
    this.chaos = Math.max(0, this.chaos - dt * 0.5);

    const { scaleX, scaleY } = this._computeScales();
    const gl = this.gl;
    gl.useProgram(this.program);
    gl.uniform1f(this.uniforms.uTime, time);
    gl.uniform2f(this.uniforms.uParallax, this.camera.x, this.camera.y);
    gl.uniform1f(this.uniforms.uZoom, this.camera.zoom);
    gl.uniform1f(this.uniforms.uScaleX, scaleX);
    gl.uniform1f(this.uniforms.uScaleY, scaleY);
    gl.uniform1f(this.uniforms.uPanX, this.panX);
    gl.uniform1f(this.uniforms.uPanY, this.panY);
    gl.uniform1f(this.uniforms.uReducedMotion, this.camera.reducedMotion ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.uChaos, this.chaos);
    gl.uniform1f(this.uniforms.uGlowIntensity, this.glow);
    gl.uniform2f(this.uniforms.uGlowPos, this.glowPos[0], this.glowPos[1]);
    gl.uniform3f(this.uniforms.uGlowColor, this.glowColor[0], this.glowColor[1], this.glowColor[2]);
    gl.uniform1f(this.uniforms.uWaterStrength, this.fx.water ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.uWaterY, this.fx.waterY ?? 0.55);
    gl.uniform1f(this.uniforms.uWarmth, this.fx.warmth ?? 0.0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

/* =====================================================================
 * SCENE 03 — THE EXPLORATION (Pure floating kingdom, crane-down reveal)
 * ===================================================================== */
export class Scene03ExplorationVC extends CleanCinemaScene {
  constructor(opts) {
    super({ ...opts, id: 'cm-s03', bgSrc: './public/assets/environments/s03_clean_bg.jpg', fx: { water: true, waterY: 0.48 } });
  }

  mount() {
    const layer = this.mountBase(1, 3, '← BACK', 'MISCHIEF →', '03 · THE EXPLORATION');
    // Distinct crane-down establishing choreography
    if (!this.camera.reducedMotion) {
      this.panY = -0.06;
      this.targetPanY = 0.0;
      this.camera.zoom = 1.08;
    }

    const spots = [
      { label: 'SKYSHIP', cls: 'cm-s03-sky', u: 0.80, v: 0.14, msg: 'Ohooo, yahan bhi investigation? Ticket ready rakhna! 😂' },
      { label: 'CASTLE', cls: 'cm-s03-cas', u: 0.48, v: 0.23, msg: 'Madam, nazar toh kamaal ki hai! Royal vibe full on! 🏰' },
      { label: 'BRIDGE', cls: 'cm-s03-br', u: 0.54, v: 0.44, msg: 'Itna observe? CID join karna hai kya? 🌉' },
    ];
    spots.forEach((sp) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `cm-pill ${sp.cls}`;
      b.setAttribute('aria-label', `Explore ${sp.label}`);
      b.innerHTML = `<span class="cm-pill-dot"></span>${sp.label}`;
      b.addEventListener('click', (e) => {
        b.classList.add('found');
        this.sound.unlockFromGesture();
        this.sound.playChime(659.25, 0.55);
        this.glowPos = [sp.u, sp.v];
        this.glowTarget = 1;
        this.targetPanX = (sp.u - 0.5) * 0.06;
        this.targetPanY = (sp.v - 0.4) * 0.05;
        this.camera.focusTo(sp.u, sp.v, 1.07, 1700);
        this._later(() => { this.glowTarget = 0; this.targetPanX = 0; this.targetPanY = 0; }, 1650);
        this.sparks.spawnBurst(e.clientX || window.innerWidth * 0.5, e.clientY || 260, 14, ['#fff6d6', '#ffd452', '#f5d0fe']);
        this.showBubble(sp.msg, window.innerWidth * 0.5, Math.min(280, (e.clientY || 240) + 58));
      });
      layer.appendChild(b);
    });

    // ONE clean hero Panda (zero duplicates!)
    const panda = document.createElement('button');
    panda.type = 'button';
    panda.className = 'cm-panda cm-panda-left';
    panda.setAttribute('aria-label', 'Interact with Panda');
    panda.innerHTML = `<img src="./public/assets/character/scene03_panda.png" alt="Panda guide" />`;
    panda.addEventListener('click', (e) => {
      this.sound.unlockFromGesture();
      this.sound.playPandaBoop();
      this.sparks.spawnBurst(e.clientX || 180, e.clientY || 560, 14, ['#fff6d6', '#ffd452', '#f5d0fe']);
      this.showBubble('Chalo Chandani, kingdom mein aur surprises hain! 👀', window.innerWidth * 0.5, window.innerHeight * 0.52);
    });
    layer.appendChild(panda);
  }

  render(dt, time) { this.renderBase(dt, time); }
}

/* =====================================================================
 * SCENE 04 — THE MISCHIEF (Clean garden, 3-beat comedic chaos!)
 * ===================================================================== */
export class Scene04MischiefVC extends CleanCinemaScene {
  constructor(opts) {
    super({ ...opts, id: 'cm-s04', bgSrc: './public/assets/environments/s04_clean_bg.jpg', fx: { water: true, waterY: 0.78 } });
  }

  mount() {
    const layer = this.mountBase(2, 4, '← BACK', 'APPRECIATION →', '04 · THE MISCHIEF');
    if (!this.camera.reducedMotion) {
      this.panX = 0.04;
      this.targetPanX = 0;
    }

    const relics = [
      { icon: '🏮', label: 'Lantern', cls: 'cm-rel-1', msg: 'Arre isko mat hilao, bijli chali jaayegi! 😂' },
      { icon: '💎', label: 'Crystal', cls: 'cm-rel-2', msg: 'Shiny cheez dekhi nahi ki tap! Classic Chandani! ✨' },
      { icon: '🧭', label: 'Compass', cls: 'cm-rel-3', msg: 'Direction sahi hai, bas confidence kam rakho! 😎' },
    ];
    const relEls = relics.map((r) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `cm-relic ${r.cls}`;
      b.setAttribute('aria-label', r.label);
      b.innerHTML = `<span>${r.icon}</span><small>${r.label}</small>`;
      b.addEventListener('click', (e) => {
        this.sound.unlockFromGesture();
        this.sound.playChime(720, 0.45);
        this.sparks.spawnBurst(e.clientX || 195, e.clientY || 260, 14, ['#fff6d6', '#f5d0fe', '#c8f92e']);
        this.showBubble(r.msg, window.innerWidth * 0.5, window.innerHeight * 0.50);
      });
      layer.appendChild(b);
      return b;
    });

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cm-chaos-btn';
    btn.textContent = 'DO NOT TAP 👀';
    let clicks = 0;
    btn.addEventListener('click', () => {
      clicks += 1;
      this.sound.unlockFromGesture();
      // Beat 1: comedic anticipation pull-back
      this.camera.zoom = 0.96;
      this._later(() => {
        // Beat 2: playful burst & spinning relics!
        this.sound.playMischiefGlitch();
        this.chaos = 1.0;
        this.camera.nudge((Math.random() - 0.5) * 0.3, -0.15, 0.08);
        this.sparks.spawnFirework(0.5, 0.30, 40);
        relEls.forEach((el) => {
          el.classList.add('spin');
          this._later(() => el.classList.remove('spin'), 1200);
        });
        // Beat 3: cheeky laugh settle
        const msg = clicks === 1
          ? 'Bola tha na mat dabana!! System hang ho gaya! 😂'
          : clicks === 2
            ? 'Phir se?! Madam full rebel mode on! 🔥'
            : 'Okay fine, ab thoda sukoon wala chapter dikhata hoon ✨';
        this.showBubble(msg, window.innerWidth * 0.5, window.innerHeight * 0.52);
      }, 140);
    });
    layer.appendChild(btn);

    const panda = document.createElement('button');
    panda.type = 'button';
    panda.className = 'cm-panda cm-panda-center';
    panda.setAttribute('aria-label', 'Interact with Panda');
    panda.innerHTML = `<img src="./public/assets/character/panda_sprite.png" alt="Mischievous Panda" />`;
    panda.addEventListener('click', (e) => {
      this.sound.unlockFromGesture();
      this.sound.playPandaBoop();
      this.sparks.spawnBurst(e.clientX || 195, e.clientY || 620, 14, ['#c8f92e', '#f5d0fe', '#ffd452']);
      this.showBubble('Main innocent hoon, galti button ki thi! 😂', window.innerWidth * 0.5, window.innerHeight * 0.52);
    });
    layer.appendChild(panda);
  }

  render(dt, time) { this.renderBase(dt, time); }
}

/* =====================================================================
 * SCENE 05 — THE APPRECIATION SANCTUARY (Pure, sincere, serene pan)
 * ===================================================================== */
export class Scene05AppreciationVC extends CleanCinemaScene {
  constructor(opts) {
    super({ ...opts, id: 'cm-s05', bgSrc: './public/assets/environments/s05_clean_bg.jpg', fx: { warmth: 0.78 } });
  }

  mount() {
    const layer = this.mountBase(3, 5, '← BACK', 'BIRTHDAY FINALE →', '05 · APPRECIATION');
    // Serene slow horizontal gallery drift
    if (!this.camera.reducedMotion) {
      this.panX = -0.04;
      this.targetPanX = 0.0;
    }

    const head = document.createElement('header');
    head.className = 'cm-s05-head';
    head.innerHTML = `
      <div class="cm-kicker">A Quiet Note</div>
      <h2 class="cm-serif-title">For Chandani Jha</h2>
      <p class="cm-s05-lead">Some qualities stand out quietly. These are the ones that are genuinely admirable about you.</p>
    `;
    layer.appendChild(head);

    const qualities = [
      { sym: '✦', name: 'Clarity', line: 'Clear, grounded judgment that cuts through noise.' },
      { sym: '⚖', name: 'Fairness', line: 'A steady sense of balance that respects every side.' },
      { sym: '◈', name: 'Composure', line: 'Quiet poise that holds steady when moments turn chaotic.' },
      { sym: '◎', name: 'Perspective', line: 'The ability to step back and see the larger picture.' },
      { sym: '✧', name: 'Maturity', line: 'A rare maturity that naturally earns lasting respect.' },
      { sym: '❀', name: 'Thoughtfulness', line: 'Genuine care in how you approach people and moments.' },
    ];
    const grid = document.createElement('div');
    grid.className = 'cm-medallion-grid';
    qualities.forEach((q) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cm-medallion';
      b.innerHTML = `<span class="cm-med-sym">${q.sym}</span><span class="cm-med-name">${q.name}</span>`;
      b.addEventListener('click', (e) => {
        grid.querySelectorAll('.cm-medallion').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        this.sound.unlockFromGesture();
        this.sound.playChime(587.33, 0.7);
        this.glowPos = [0.5, 0.45];
        this.glowColor = [1.0, 0.86, 0.46];
        this.glowTarget = 0.85;
        this._later(() => { this.glowTarget = 0; }, 1400);
        this.sparks.spawnBurst(e.clientX || 195, e.clientY || 380, 10, ['#fff6d6', '#ffd452', '#e9d5ff']);
        this.showBubble(q.line, window.innerWidth * 0.5, window.innerHeight * 0.72, 3400);
      });
      grid.appendChild(b);
    });
    layer.appendChild(grid);
  }

  render(dt, time) {
    if (!this.camera.reducedMotion && this._mounted) {
      this.targetPanX = Math.sin(time * 0.14) * 0.025;
    }
    this.renderBase(dt, time);
  }
}

/* =====================================================================
 * SCENE 06 — THE BIRTHDAY FINALE (5-beat reveal + fireworks + single title)
 * ===================================================================== */
export class Scene06FinaleVC extends CleanCinemaScene {
  constructor(opts) {
    super({ ...opts, id: 'cm-s06', bgSrc: './public/assets/environments/s06_clean_bg.jpg', fx: { water: true, waterY: 0.48, warmth: 0.35 } });
    this._fwTimer = 1.4;
  }

  mount() {
    const layer = this.mountBase(4, 0, '← BACK', 'REPLAY JOURNEY ↺', '06 · BIRTHDAY FINALE');
    this._fwTimer = 1.2;

    // 5-beat cinematic sequence
    const hero = document.createElement('div');
    hero.className = 'cm-finale-hero';
    hero.innerHTML = `
      <div class="cm-kicker">The Moonlit Realm Celebrates</div>
      <h1 class="cm-finale-title">Happy Birthday,<br/>Chandani Jha!</h1>
    `;
    layer.appendChild(hero);

    const qualities = ['Clarity', 'Fairness', 'Perspective', 'Composure', 'Maturity', 'Thoughtfulness'];
    const orbs = document.createElement('div');
    orbs.className = 'cm-finale-orbs';
    qualities.forEach((name) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cm-finale-orb';
      b.textContent = name;
      b.addEventListener('click', (e) => {
        this.sound.unlockFromGesture();
        this.sound.playFireworkPop();
        this.sparks.spawnFirework(0.22 + Math.random() * 0.56, 0.14 + Math.random() * 0.24, 44);
        this.showBubble(`${name} — genuinely admirable. ✨`, e.clientX || window.innerWidth * 0.5, window.innerHeight * 0.52);
      });
      orbs.appendChild(b);
    });
    layer.appendChild(orbs);

    const panda = document.createElement('button');
    panda.type = 'button';
    panda.className = 'cm-panda cm-panda-finale';
    panda.setAttribute('aria-label', 'Celebrate with Panda');
    panda.innerHTML = `<img src="./public/assets/character/scene02_panda.png" alt="Celebrating Panda" />`;
    panda.addEventListener('click', () => {
      this.sound.unlockFromGesture();
      this.sound.playFireworkPop();
      this.sparks.spawnFirework(0.5, 0.24, 48);
      this.showBubble('Happy Birthday, Chandani Jha! 🎉', window.innerWidth * 0.5, window.innerHeight * 0.48);
    });
    layer.appendChild(panda);

    if (!this.camera.reducedMotion) {
      this.panY = 0.05;
      this.targetPanY = 0;
      this.camera.zoom = 1.07;
      this._later(() => hero.classList.add('reveal'), 320);
      this._later(() => orbs.classList.add('reveal'), 700);
      this._later(() => this.sparks.spawnFirework(0.50, 0.22, 46), 850);
      this._later(() => this.sparks.spawnFirework(0.26, 0.18, 36), 1450);
      this._later(() => this.sparks.spawnFirework(0.76, 0.20, 38), 2050);
    } else {
      hero.classList.add('reveal');
      orbs.classList.add('reveal');
    }
  }

  render(dt, time) {
    this.renderBase(dt, time);
    if (!this._mounted || this.camera.reducedMotion) return;
    this._fwTimer -= dt;
    if (this._fwTimer <= 0) {
      this._fwTimer = 2.0 + Math.random() * 1.5;
      this.sparks.spawnFirework(0.2 + Math.random() * 0.6, 0.13 + Math.random() * 0.21, 36);
    }
  }
}
