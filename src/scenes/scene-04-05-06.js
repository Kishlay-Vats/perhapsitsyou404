/**
 * Dedicated Native-Portrait WebGL2 Cinema Engine for Pages 04, 05, and 06
 * MISSWISS: The Moonlit Realm
 *
 * - Exact native 9:19.5 portrait composition (zero baked text, zero duplicate Panda)
 * - Strict zoom-headroom pan clamp (zero CLAMP_TO_EDGE edge stretching)
 * - Elegant centered portrait framing over soft blurred moonlit ambient flanks on desktop (1440×900)
 * - Scene 04: The Mischief — enchanted workshop + spilled potion chaos sequence
 * - Scene 05: The Appreciation — serene moonlit sanctuary + 5 quiet visual metaphor captions
 * - Scene 06: The Birthday Finale — fireworks, lake reflections, cake candles & "Happy Birthday, Chandani Jha!"
 */
const PLATE_ASPECT = 852 / 1846;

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

uniform sampler2D uColor;
uniform float uTime;
uniform vec2 uParallax;
uniform vec2 uCamPan;
uniform float uCamZoom;
uniform float uScaleX;
uniform float uScaleY;
uniform float uDesktop;
uniform float uReducedMotion;
uniform float uMode; // 0 = S04 Mischief, 1 = S05 Appreciation, 2 = S06 Finale
uniform float uChaos;
uniform float uCelebrate;
uniform float uGlowIntensity;
uniform vec2 uGlowPos;
uniform vec3 uGlowColor;

vec2 mapUv(vec2 uv) {
  vec2 c = (uv - 0.5) / uCamZoom + uCamPan;
  return vec2(c.x * uScaleX + 0.5, c.y * uScaleY + 0.5);
}

float wfBand(vec2 uv, float cx, float hw, float y0, float y1, float speed) {
  float xm = smoothstep(hw, 0.0, abs(uv.x - cx));
  float ym = smoothstep(y0 - 0.015, y0 + 0.02, uv.y) * smoothstep(y1 + 0.025, y1 - 0.02, uv.y);
  float f1 = 0.5 + 0.5 * sin(uv.y * 190.0 - uTime * speed);
  float f2 = 0.5 + 0.5 * sin(uv.y * 92.0 - uTime * (speed * 0.62) + uv.x * 50.0);
  return xm * ym * (0.6 * f1 + 0.4 * f2);
}

void main() {
  float motion = 1.0 - uReducedMotion;
  vec2 baseUv = mapUv(vUv);

  float inX = smoothstep(-0.004, 0.065, baseUv.x) * smoothstep(1.004, 0.935, baseUv.x);
  float inY = smoothstep(-0.002, 0.012, baseUv.y) * smoothstep(1.002, 0.988, baseUv.y);
  float inside = uDesktop > 0.5 ? (inX * inY) : 1.0;

  vec3 amb = vec3(0.0);
  if (uDesktop > 0.5 && inside < 0.999) {
    vec2 aUv = clamp(vec2(vUv.x * 0.72 + 0.14, vUv.y * 0.62 + 0.14), 0.04, 0.96);
    float r = 0.042;
    amb += texture(uColor, clamp(aUv + vec2(-r, -r), 0.04, 0.96)).rgb;
    amb += texture(uColor, clamp(aUv + vec2( r, -r), 0.04, 0.96)).rgb;
    amb += texture(uColor, clamp(aUv + vec2(-r,  r), 0.04, 0.96)).rgb;
    amb += texture(uColor, clamp(aUv + vec2( r,  r), 0.04, 0.96)).rgb;
    amb += texture(uColor, aUv).rgb * 2.0;
    amb = (amb / 6.0) * vec3(0.24, 0.17, 0.38);
    // Warm upper-right diffused volumetric light inspired by Lost Empires
    float ray = exp(-dot(vUv - vec2(0.86, 0.14), vUv - vec2(0.86, 0.14)) * 2.2);
    amb += vec3(0.26, 0.17, 0.34) * ray * 0.45;
  }

  // Genuine 3-layer 2.5D depth parallax (Far sky/moon vs Midground vs Foreground Panda)
  float lim = max(0.0, (uCamZoom - 1.0) / (2.0 * uCamZoom) - 0.002);
  vec2 farShift = clamp(uParallax * 0.003, vec2(-lim), vec2(lim)) * motion;
  vec2 midShift = clamp(uParallax * 0.008, vec2(-lim), vec2(lim)) * motion;
  vec2 fgShift  = clamp(uParallax * 0.014, vec2(-lim), vec2(lim)) * motion;

  // Scene-specific Panda silhouette mask (smooth Gaussian feather — zero halo/holes!)
  vec2 pCenter = uMode < 0.5 ? vec2(0.44, 0.46) : (uMode < 1.5 ? vec2(0.26, 0.54) : vec2(0.33, 0.54));
  vec2 pRadius = uMode < 0.5 ? vec2(0.34, 0.24) : (uMode < 1.5 ? vec2(0.22, 0.17) : vec2(0.32, 0.21));
  vec2 pr = (baseUv - pCenter) / pRadius;
  float pMask = exp(-dot(pr, pr) * 1.45);

  // Independent Panda idle breathing, subtle chest expansion & gentle body sway (Phase 3 tuned)
  float pBreath = sin(uTime * 1.48) * 0.0135 * motion;
  float pSway   = sin(uTime * 0.82) * 0.0072 * motion;
  float pExpand = 1.0 - (0.026 * (0.5 + 0.5 * sin(uTime * 1.48))) * pMask * motion;
  vec2 pandaOffset = vec2(pSway, pBreath) * pMask;
  vec2 pLocal = (baseUv - pCenter) * pExpand + pCenter;

  // Depth-blended UV: sky moves slowest, midground medium, Panda independently & fastest
  float skyMask = smoothstep(0.42, 0.08, baseUv.y);
  vec2 depthShift = mix(mix(midShift, farShift, skyMask), fgShift, pMask);
  vec2 uv = clamp(mix(baseUv, pLocal, pMask) - depthShift - pandaOffset, 0.002, 0.998);
  vec3 col = texture(uColor, uv).rgb;

  // Scene-specific live environmental shaders
  if (uMode < 0.5) {
    // SCENE 04 — The Mischief (workshop lanterns, alchemy tank, spilled potion, bot glow)
    float flk = 0.86 + 0.14 * sin(uTime * 7.6) + 0.07 * sin(uTime * 14.2);
    float orr = length((uv - vec2(0.52, 0.08)) * vec2(0.55, 1.0));
    float tank = length((uv - vec2(0.91, 0.21)) * vec2(0.55, 1.0));
    float bot = length((uv - vec2(0.82, 0.34)) * vec2(0.55, 1.0));
    float pot = length((uv - vec2(0.36, 0.72)) * vec2(0.55, 1.0));
    col += vec3(1.0, 0.78, 0.32) * exp(-orr * orr * 65.0) * 0.22 * flk;
    col += vec3(0.88, 0.35, 1.0) * exp(-tank * tank * 52.0) * (0.18 + 0.10 * sin(uTime * 3.8));
    col += vec3(0.45, 0.92, 1.0) * exp(-bot * bot * 75.0) * (0.14 + 0.08 * sin(uTime * 4.5));
    col += vec3(0.92, 0.30, 1.0) * exp(-pot * pot * 26.0) * (0.14 + 0.30 * uChaos + 0.08 * sin(uTime * 3.2));
    if (uChaos > 0.01) {
      float hw = 0.5 + 0.5 * sin(uTime * 10.5 + uv.y * 7.0);
      col += mix(vec3(0.95, 0.28, 0.92), vec3(0.80, 1.0, 0.26), hw) * uChaos * 0.18;
    }
  } else if (uMode < 1.5) {
    // SCENE 05 — The Appreciation (peaceful waterfalls, lotus lake reflections, warm stone lantern, moon halo)
    float wf1 = wfBand(uv, 0.78, 0.048, 0.31, 0.44, 7.6);
    float wf2 = wfBand(uv, 0.52, 0.036, 0.39, 0.47, 7.0);
    col += vec3(0.68, 0.90, 1.0) * (wf1 + wf2 * 0.85) * 0.22 * motion;

    float wBand = smoothstep(0.48, 0.56, uv.y) * smoothstep(0.76, 0.62, uv.y) * smoothstep(0.32, 0.52, uv.x);
    float rip = 0.5 + 0.5 * sin(uv.x * 58.0 + uTime * 1.6 + sin(uv.y * 85.0 - uTime * 1.1));
    col += vec3(0.85, 0.78, 1.0) * wBand * rip * 0.075 * motion;

    float flk = 0.92 + 0.08 * sin(uTime * 4.2);
    float l1 = length((uv - vec2(0.13, 0.66)) * vec2(0.55, 1.0));
    float l2 = length((uv - vec2(0.32, 0.32)) * vec2(0.55, 1.0));
    float moon = length((uv - vec2(0.82, 0.20)) * vec2(0.55, 1.0));
    col += vec3(1.0, 0.78, 0.32) * (exp(-l1 * l1 * 55.0) * 0.22 + exp(-l2 * l2 * 70.0) * 0.16) * flk;
    col += vec3(0.80, 0.72, 1.0) * exp(-moon * moon * 18.0) * (0.14 + 0.04 * sin(uTime * 0.7));
  } else {
    // SCENE 06 — The Birthday Finale (fireworks shimmer, waterfalls, lake reflections, cake candle flicker!)
    float wf = wfBand(uv, 0.74, 0.068, 0.34, 0.44, 9.5);
    col += vec3(0.62, 0.92, 1.0) * wf * 0.24 * motion;

    float wBand = smoothstep(0.45, 0.52, uv.y) * smoothstep(0.66, 0.56, uv.y) * smoothstep(0.48, 0.65, uv.x);
    float rip = 0.5 + 0.5 * sin(uv.x * 62.0 + uTime * 2.2 + sin(uv.y * 80.0 - uTime * 1.4));
    col += vec3(1.0, 0.84, 0.56) * wBand * rip * (0.08 + 0.14 * uCelebrate) * motion;

    float flk = 0.84 + 0.16 * sin(uTime * 8.4) + 0.08 * sin(uTime * 15.1);
    float cake = length((uv - vec2(0.68, 0.65)) * vec2(0.55, 1.0));
    col += vec3(1.0, 0.80, 0.34) * exp(-cake * cake * 32.0) * (0.20 + 0.24 * uCelebrate) * flk;

    float fw = length((uv - vec2(0.70, 0.10)) * vec2(0.55, 1.0));
    col += vec3(1.0, 0.72, 0.92) * exp(-fw * fw * 14.0) * (0.08 + 0.24 * uCelebrate) * (0.7 + 0.3 * sin(uTime * 4.2));
  }

  // Interactive discovery highlight glow
  if (uGlowIntensity > 0.01) {
    float gd = length((uv - uGlowPos) * vec2(0.55, 1.0));
    col += uGlowColor * exp(-gd * gd * 30.0) * 0.30 * uGlowIntensity;
  }

  float vig = smoothstep(1.05, 0.38, length((vUv - 0.5) * vec2(1.08, 1.0)));
  col *= mix(0.88, 1.03, vig);
  fragColor = vec4(mix(amb, col, inside), 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) || 'Portrait scene shader error');
  }
  return s;
}

class PortraitSceneBase {
  constructor({ id, mode, plateSrc, badgeText, backIdx, nextIdx, backText, nextText, overlay, camera, sound, sparks, perf, onNavigate }) {
    this.id = id;
    this.mode = mode;
    this.plateSrc = plateSrc;
    this.badgeText = badgeText;
    this.backIdx = backIdx;
    this.nextIdx = nextIdx;
    this.backText = backText;
    this.nextText = nextText;
    this.overlay = overlay;
    this.camera = camera;
    this.sound = sound;
    this.sparks = sparks;
    this.perf = perf;
    this.onNavigate = onNavigate;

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
    this._timers = [];
    this._bubbleTimer = null;

    this.camPanX = 0;
    this.camPanY = 0;
    this.camZoom = 1.0;
    this.targetPanX = 0;
    this.targetPanY = 0;
    this.targetZoom = 1.0;
    this._userInteracted = false;

    this.chaos = 0;
    this.celebrate = 0;
    this.glow = 0;
    this.glowTarget = 0;
    this.glowPos = [0.5, 0.5];
    this.glowColor = [1.0, 0.85, 0.38];
    this.hotspots = [];
    this.bubbleEl = null;
  }

  _later(fn, ms) {
    const t = setTimeout(fn, ms);
    this._timers.push(t);
    return t;
  }

  _clearTimers() {
    this._timers.forEach((t) => clearTimeout(t));
    this._timers = [];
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
      throw new Error(gl.getProgramInfoLog(prog) || 'Portrait link error');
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
      'uColor', 'uTime', 'uParallax', 'uCamPan', 'uCamZoom', 'uScaleX', 'uScaleY',
      'uDesktop', 'uReducedMotion', 'uMode', 'uChaos', 'uCelebrate',
      'uGlowIntensity', 'uGlowPos', 'uGlowColor',
    ].forEach((n) => { this.uniforms[n] = gl.getUniformLocation(prog, n); });

    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error(`Failed to load ${this.plateSrc}`));
      i.src = this.plateSrc;
    });

    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.uniform1i(this.uniforms.uColor, 0);
    this.ready = true;
    this.resize();
  }

  _computeScales() {
    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    const va = vw / vh;
    const isDesktop = va >= 0.90;
    if (isDesktop) {
      return { scaleX: va / PLATE_ASPECT, scaleY: 1.0, desktop: true, vw, vh };
    }
    return {
      scaleX: va > PLATE_ASPECT ? 1.0 : va / PLATE_ASPECT,
      scaleY: va > PLATE_ASPECT ? PLATE_ASPECT / va : 1.0,
      desktop: false,
      vw,
      vh,
    };
  }

  _uvToScreen(u, v) {
    const { scaleX, scaleY, vw, vh } = this._computeScales();
    return {
      x: (((u - 0.5) / scaleX - this.camPanX) * this.camZoom + 0.5) * vw,
      y: (((v - 0.5) / scaleY - this.camPanY) * this.camZoom + 0.5) * vh,
    };
  }

  _focus(u, v, zoom, holdMs = 1900) {
    if (this.camera.reducedMotion) return;
    const { scaleX, scaleY } = this._computeScales();
    const maxPan = Math.max(0, (zoom - 1.0) / (2.0 * zoom) - 0.008);
    this.targetPanX = Math.max(-maxPan, Math.min(maxPan, (u - 0.5) * scaleX * 0.36));
    this.targetPanY = Math.max(-maxPan, Math.min(maxPan, (v - 0.5) * scaleY * 0.36));
    this.targetZoom = zoom;
    this._later(() => {
      if (this._mounted) {
        this.targetPanX = 0;
        this.targetPanY = 0;
        this.targetZoom = 1.0;
      }
    }, holdMs);
  }

  _showBubble(text, xPx, yPx, ms = 3200) {
    if (!this.bubbleEl) return;
    const padX = Math.min(144, window.innerWidth * 0.36);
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
    }, ms);
  }

  mountShell() {
    this._mounted = true;
    this._userInteracted = false;
    this._dcLayer = null;
    this.hotspots = [];
    this.chaos = 0;
    this.celebrate = 0;
    this.camPanX = 0; this.camPanY = 0; this.camZoom = 1.0;
    this.targetPanX = 0; this.targetPanY = 0; this.targetZoom = 1.0;
    this.canvas.classList.remove('hidden');
    this.overlay.innerHTML = '';

    const badge = document.createElement('div');
    badge.className = 'p456-badge';
    badge.innerHTML = `<span class="p456-dot"></span><span>${this.badgeText}</span>`;
    this.overlay.appendChild(badge);

    const row = document.createElement('div');
    row.className = 'scene-cta-row';
    if (typeof this.backIdx === 'number') {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'magic-btn secondary';
      b.textContent = this.backText;
      b.addEventListener('click', () => this.onNavigate(this.backIdx));
      row.appendChild(b);
    }
    if (typeof this.nextIdx === 'number') {
      const n = document.createElement('button');
      n.type = 'button';
      n.className = 'magic-btn pulse';
      n.textContent = this.nextText;
      n.addEventListener('click', () => this.onNavigate(this.nextIdx));
      row.appendChild(n);
    }
    this.overlay.appendChild(row);

    const bubble = document.createElement('div');
    bubble.className = 'panda-bubble';
    bubble.setAttribute('role', 'status');
    this.overlay.appendChild(bubble);
    this.bubbleEl = bubble;
  }

  addSpot(label, u, v, cls, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `p456-spot ${cls || ''}`.trim();
    b.setAttribute('aria-label', label);
    b.innerHTML = `<span class="p456-spot-dot"></span><span>${label}</span>`;
    b.addEventListener('click', (e) => {
      this._userInteracted = true;
      b.classList.add('found');
      onClick(e, b);
    });
    this.overlay.appendChild(b);
    this.hotspots.push({ el: b, u, v });
    return b;
  }

  addPandaHit(u, v, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'p456-panda-hit';
    b.setAttribute('aria-label', 'Panda');
    b.addEventListener('click', (e) => {
      this._userInteracted = true;
      onClick(e, b);
    });
    this.overlay.appendChild(b);
    this.hotspots.push({ el: b, u, v });
    return b;
  }

  _positionSpots() {
    this.hotspots.forEach((h) => {
      const pt = this._uvToScreen(h.u, h.v);
      h.el.style.left = `${pt.x}px`;
      h.el.style.top = `${pt.y}px`;
    });
  }

  unmount() {
    this._mounted = false;
    this._clearTimers();
    this.canvas.classList.add('hidden');
    this.overlay.innerHTML = '';
    if (this._bubbleTimer) clearTimeout(this._bubbleTimer);
  }

  resize() {
    if (!this.gl) return;
    const dpr = this.perf ? this.perf.dpr : Math.min(window.devicePixelRatio || 1, 1.75);
    this.canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    this.canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this._positionSpots();
  }

  render(dt, time) {
    if (!this.ready || !this.gl || !this._mounted) return;
    // Continuous subtle Director's Cut breathing camera drift when idle (keeps scene alive!)
    const driftOn = !this.camera.reducedMotion && Math.abs(this.targetZoom - 1.0) < 0.015;
    const baseZoom = driftOn ? 1.032 + 0.014 * Math.sin(time * 0.38) : this.targetZoom;
    const basePanX = driftOn ? 0.011 * Math.sin(time * 0.27) : this.targetPanX;
    const basePanY = driftOn ? 0.009 * Math.cos(time * 0.31) : this.targetPanY;

    const ease = this.camera.reducedMotion ? 1.0 : Math.min(1, dt * 1.9);
    this.camPanX += (basePanX - this.camPanX) * ease;
    this.camPanY += (basePanY - this.camPanY) * ease;
    this.camZoom += (baseZoom - this.camZoom) * ease;

    const lim = Math.max(0.0, (this.camZoom - 1.0) / (2.0 * this.camZoom) - 0.012);
    this.camPanX = Math.max(-lim, Math.min(lim, this.camPanX));
    this.camPanY = Math.max(-lim, Math.min(lim, this.camPanY));

    this.chaos = Math.max(0, this.chaos - dt * 0.45);
    if (this._dcLayer) this._dcLayer.classList.toggle('chaos', this.chaos > 0.12);
    this.glow += (this.glowTarget - this.glow) * Math.min(1, dt * 5);

    const { scaleX, scaleY, desktop } = this._computeScales();
    const gl = this.gl;
    gl.useProgram(this.program);
    gl.uniform1f(this.uniforms.uTime, time);
    gl.uniform2f(this.uniforms.uParallax, this.camera.x, this.camera.y);
    gl.uniform2f(this.uniforms.uCamPan, this.camPanX, this.camPanY);
    gl.uniform1f(this.uniforms.uCamZoom, this.camZoom);
    gl.uniform1f(this.uniforms.uScaleX, scaleX);
    gl.uniform1f(this.uniforms.uScaleY, scaleY);
    gl.uniform1f(this.uniforms.uDesktop, desktop ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.uReducedMotion, this.camera.reducedMotion ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.uMode, this.mode);
    gl.uniform1f(this.uniforms.uChaos, this.chaos);
    gl.uniform1f(this.uniforms.uCelebrate, this.celebrate);
    gl.uniform1f(this.uniforms.uGlowIntensity, this.glow);
    gl.uniform2f(this.uniforms.uGlowPos, this.glowPos[0], this.glowPos[1]);
    gl.uniform3f(this.uniforms.uGlowColor, this.glowColor[0], this.glowColor[1], this.glowColor[2]);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this._positionSpots();
  }
}

/* =====================================================================
 * SCENE 04 — THE MISCHIEF (Enchanted Workshop + Spilled Potion Chaos)
 * ===================================================================== */
export class Scene04MischiefPage extends PortraitSceneBase {
  constructor(opts) {
    super({
      ...opts,
      id: 'page04-mischief',
      mode: 0.0,
      plateSrc: './public/assets/environments/page04_plate.jpg',
      badgeText: '04 · THE MISCHIEF',
      backIdx: 2,
      nextIdx: 4,
      backText: '← BACK',
      nextText: 'APPRECIATION →',
    });
  }

  mount() {
    this.mountShell();
    if (this.bubbleEl) this.bubbleEl.classList.add('s04-punchline');
    let clicks = 0;

    // Director's Cut: rotating brass orrery & alchemy mist layer
    const dc = document.createElement('div');
    dc.className = 'dc-layer';
    dc.innerHTML = `
      <svg class="dc-orrery-svg" viewBox="0 0 320 320" aria-hidden="true">
        <g class="dc-orrery-ring-a" fill="none" stroke="rgba(255,212,82,0.75)" stroke-width="1.4">
          <circle cx="160" cy="160" r="128" stroke-dasharray="10 8" />
          <circle cx="160" cy="160" r="108" stroke="rgba(240,72,224,0.5)" stroke-dasharray="22 14" />
        </g>
        <g class="dc-orrery-ring-b" fill="none" stroke="rgba(200,249,46,0.55)" stroke-width="1.2">
          <circle cx="160" cy="160" r="82" stroke-dasharray="6 9" />
          <circle cx="160" cy="32" r="4" fill="#ffd452" stroke="none" />
          <circle cx="288" cy="160" r="3.5" fill="#f048e0" stroke="none" />
        </g>
      </svg>
      <div class="dc-potion-mist"></div>
    `;
    this.overlay.appendChild(dc);
    this._dcLayer = dc;

    this.addSpot('ORRERY', 0.52, 0.14, '', (e) => {
      this.sound.unlockFromGesture(); this.sound.playChime(659.25, 0.5);
      this.glowPos = [0.52, 0.09]; this.glowColor = [1.0, 0.84, 0.36]; this.glowTarget = 1;
      this._later(() => { this.glowTarget = 0; }, 1400);
      this._focus(0.52, 0.14, 1.09, 1600);
      this.sparks.spawnBurst(e.clientX || 195, e.clientY || 140, 14, ['#fff6d6', '#ffd452', '#f5d0fe']);
      this._showBubble('Chandani ji, control room aapke paas hai kya? 👀', window.innerWidth * 0.5, window.innerHeight * 0.24);
    });

    this.addSpot('BOT', 0.80, 0.38, '', (e) => {
      this.sound.unlockFromGesture(); this.sound.playPandaBoop();
      this.glowPos = [0.82, 0.34]; this.glowColor = [0.45, 0.92, 1.0]; this.glowTarget = 1;
      this._later(() => { this.glowTarget = 0; }, 1400);
      this._focus(0.80, 0.34, 1.10, 1600);
      this.sparks.spawnBurst(e.clientX || 290, e.clientY || 300, 14, ['#90cdf4', '#fff6d6', '#f5d0fe']);
      this._showBubble('Bot bhi hass raha hai… main toh innocent hoon! 😌', window.innerWidth * 0.5, window.innerHeight * 0.48);
    });

    // Main chaos trigger right beside the spilled glowing purple potion!
    this.addSpot('POTION ⚡', 0.38, 0.72, 'p456-chaos-spot', (e) => {
      clicks += 1;
      this.sound.unlockFromGesture();
      this.sound.playMischiefGlitch();
      this.chaos = 1.0;
      this.glowPos = [0.36, 0.72]; this.glowColor = [0.96, 0.30, 1.0]; this.glowTarget = 1;
      this._later(() => { this.glowTarget = 0; }, 1800);
      this._focus(0.45, 0.55, 1.10, 1400);
      this.sparks.spawnFirework(0.46, 0.44, 44);
      const line = clicks === 1
        ? 'Bas ek potion tha… aur aapne woh bhi gira diya! 😂'
        : 'Main toh innocent hoon. Evidence kahan hai? 😌';
      this._showBubble(line, window.innerWidth * 0.5, window.innerHeight * 0.58);
    });

    this.addPandaHit(0.45, 0.44, () => {
      this.sound.unlockFromGesture(); this.sound.playPandaBoop();
      this.chaos = 0.85;
      this.glowPos = [0.45, 0.44]; this.glowColor = [0.96, 0.30, 1.0]; this.glowTarget = 1;
      this._later(() => { this.glowTarget = 0; }, 1900);
      this._focus(0.45, 0.44, 1.18, 2000);
      this._showBubble('Pakad liya! Ab bhaago mat Chandani ji 😂', window.innerWidth * 0.5, window.innerHeight * 0.62, 3200);
    });

    this.resize();
    if (!this.camera.reducedMotion) {
      // Multi-beat workshop intro: orrery glide -> potion tease -> laughing Panda settle
      this._later(() => { if (this._mounted && !this._userInteracted) this._focus(0.52, 0.14, 1.12, 1600); }, 250);
      this._later(() => { if (this._mounted && !this._userInteracted) this._focus(0.38, 0.72, 1.12, 1600); }, 2100);
      this._later(() => { if (this._mounted && !this._userInteracted) this._focus(0.48, 0.44, 1.07, 1700); }, 4000);
    }
  }
}

/* =====================================================================
 * SCENE 05 — THE APPRECIATION (Peaceful Sanctuary, Visual Metaphors)
 * ===================================================================== */
export class Scene05AppreciationPage extends PortraitSceneBase {
  constructor(opts) {
    super({
      ...opts,
      id: 'page05-appreciation',
      mode: 1.0,
      plateSrc: './public/assets/environments/page05_plate.jpg',
      badgeText: '05 · APPRECIATION',
      backIdx: 3,
      nextIdx: 5,
      backText: '← BACK',
      nextText: 'BIRTHDAY FINALE →',
    });
  }

  mount() {
    this.mountShell();
    if (this.bubbleEl) this.bubbleEl.classList.add('s05-poetic');

    // Director's Cut: serene volumetric moonlit sheen over the sanctuary lake
    const dc = document.createElement('div');
    dc.className = 'dc-layer';
    dc.innerHTML = `<div class="dc-lake-beam"></div>`;
    this.overlay.appendChild(dc);
    this._dcLayer = dc;

    const metaphors = [
      { label: 'CLARITY', u: 0.19, v: 0.61, line: 'A clear mind in a complicated world.' },
      { label: 'FAIRNESS', u: 0.80, v: 0.45, line: 'Fairness, even when things get difficult.' },
      { label: 'PERSPECTIVE', u: 0.74, v: 0.34, line: 'A perspective that sees beyond the obvious.' },
      { label: 'COMPOSURE', u: 0.62, v: 0.59, line: 'A calm presence that speaks for itself.' },
      { label: 'MATURITY', u: 0.30, v: 0.24, line: 'Maturity that deserves genuine respect.' },
    ];

    metaphors.forEach((m) => {
      this.addSpot(m.label, m.u, m.v, 'p456-quiet-spot', (e) => {
        this.sound.unlockFromGesture();
        this.sound.playChime(587.33, 0.75);
        this.glowPos = [m.u, m.v];
        this.glowColor = [1.0, 0.86, 0.46];
        this.glowTarget = 0.85;
        this._later(() => { this.glowTarget = 0; }, 1600);
        this._focus(m.u, m.v, 1.08, 2200);
        this.sparks.spawnBurst(e.clientX || window.innerWidth * 0.5, e.clientY || 360, 10, ['#fff6d6', '#ffd452', '#e9d5ff']);
        this._showBubble(m.line, window.innerWidth * 0.5, window.innerHeight * 0.74, 3600);
      });
    });

    this.addPandaHit(0.28, 0.54, () => {
      this.sound.unlockFromGesture(); this.sound.playChime(523.25, 0.85);
      this.glowPos = [0.28, 0.54]; this.glowColor = [1.0, 0.88, 0.48]; this.glowTarget = 1;
      this._later(() => { this.glowTarget = 0; }, 2000);
      this._focus(0.32, 0.52, 1.14, 2200);
      this._showBubble('Some moments are just meant to be appreciated calmly.', window.innerWidth * 0.5, window.innerHeight * 0.74, 3400);
    });

    this.resize();
    if (!this.camera.reducedMotion) {
      // Multi-beat sanctuary glide: lake reflections -> gazebo fairness -> blossom canopy -> calm settle
      this._later(() => { if (this._mounted && !this._userInteracted) this._focus(0.64, 0.58, 1.11, 2000); }, 300);
      this._later(() => { if (this._mounted && !this._userInteracted) this._focus(0.76, 0.36, 1.10, 2000); }, 2500);
      this._later(() => { if (this._mounted && !this._userInteracted) this._focus(0.30, 0.26, 1.09, 2000); }, 4800);
    }
  }
}

/* =====================================================================
 * SCENE 06 — THE BIRTHDAY FINALE (Celebration, Cake, Fireworks & Title)
 * ===================================================================== */
export class Scene06FinalePage extends PortraitSceneBase {
  constructor(opts) {
    super({
      ...opts,
      id: 'page06-finale',
      mode: 2.0,
      plateSrc: './public/assets/environments/page06_plate.jpg',
      badgeText: '06 · BIRTHDAY FINALE',
      backIdx: 4,
      nextIdx: 0,
      backText: '← BACK',
      nextText: 'REPLAY JOURNEY ↺',
    });
    this._fwTimer = 1.6;
  }

  mount() {
    this.mountShell();
    this._celebrating = false;
    this.celebrate = 0.5;
    this._fwTimer = 1.4;

    // Director's Cut: soft radial golden celebration crest behind castle/moon
    const dc = document.createElement('div');
    dc.className = 'dc-layer';
    dc.innerHTML = `<div class="dc-finale-ray"></div>`;
    this.overlay.appendChild(dc);
    this._dcLayer = dc;

    const hero = document.createElement('div');
    hero.className = 'p6-title-wrap';
    hero.innerHTML = `<h1 class="p6-title">Happy Birthday,<br/>Chandani Jha!</h1>`;
    this.overlay.appendChild(hero);

    const trig = this.addSpot('CELEBRATE 🎉', 0.68, 0.68, 'p456-celebrate-spot', () => {
      if (this._celebrating) return;
      this._celebrating = true;
      this.celebrate = 1.0;
      dc.classList.add('festival');
      hero.classList.add('lit', 'festival');
      this.sound.unlockFromGesture();

      // STAGE 1 (0.0s): Candle ignition + cake close-up + first confetti volley
      this.sound.playChime(587.33, 0.9);
      this.sparks.spawnBurst(window.innerWidth * 0.68, window.innerHeight * 0.64, 16, ['#fff8dc', '#ffd452', '#fef08a']);
      this.sparks.spawnConfetti(90);
      this._focus(0.64, 0.64, 1.15, 1700);

      // STAGE 2 (0.6s): Layered festival fireworks + chime fanfare
      this._later(() => {
        this.sound.playFireworkPop();
        this.sparks.spawnFirework(0.50, 0.14, 52);
        this.sparks.spawnFirework(0.24, 0.22, 42);
      }, 600);

      // STAGE 3 (1.3s): Grand second volley + golden sky confetti cascade
      this._later(() => {
        this.sound.playFireworkPop();
        this.sparks.spawnFirework(0.76, 0.17, 50);
        this.sparks.spawnFirework(0.38, 0.12, 46);
        this.sparks.spawnConfetti(70);
      }, 1300);

      // STAGE 4 (2.0s): Pull back into wide moonlit kingdom climax + final volley
      this._later(() => {
        this.targetPanX = 0; this.targetPanY = 0; this.targetZoom = 1.02;
        this.sound.playFireworkPop();
        this.sparks.spawnFirework(0.62, 0.15, 52);
        this.sparks.spawnFirework(0.28, 0.19, 44);
      }, 2100);

      // Allow replay of celebration after climax finishes
      this._later(() => {
        this._celebrating = false;
        dc.classList.remove('festival');
      }, 5200);
    });
    trig.classList.add('pulse');

    this.addPandaHit(0.36, 0.52, () => {
      this.celebrate = 1.0;
      this.sound.unlockFromGesture(); this.sound.playFireworkPop();
      this.glowPos = [0.36, 0.52]; this.glowColor = [1.0, 0.84, 0.36]; this.glowTarget = 1;
      this._later(() => { this.glowTarget = 0; }, 2000);
      this._focus(0.42, 0.50, 1.16, 2000);
      this.sparks.spawnFirework(0.50, 0.16, 44);
      this._showBubble('Birthday vibe 100%! Party kab de rahi ho? 🎉😂', window.innerWidth * 0.5, window.innerHeight * 0.80, 3400);
    });

    this.resize();
    if (!this.camera.reducedMotion) {
      // Multi-beat finale climax: castle & moon reveal -> cake close-up -> grand wide fireworks pull-back
      this._later(() => hero.classList.add('lit'), 380);
      this._later(() => { if (this._mounted && !this._userInteracted) this._focus(0.72, 0.24, 1.11, 1800); }, 300);
      this._later(() => this.sparks.spawnFirework(0.55, 0.18, 44), 950);
      this._later(() => { if (this._mounted && !this._userInteracted) this._focus(0.62, 0.65, 1.12, 1800); }, 2300);
      this._later(() => this.sparks.spawnFirework(0.32, 0.22, 38), 2700);
      this._later(() => this.sparks.spawnFirework(0.74, 0.16, 42), 4200);
    } else {
      hero.classList.add('lit');
    }
  }

  render(dt, time) {
    super.render(dt, time);
    if (!this._mounted || this.camera.reducedMotion) return;
    this.celebrate = Math.max(0.35, this.celebrate - dt * 0.15);
    this._fwTimer -= dt;
    if (this._fwTimer <= 0) {
      this._fwTimer = 2.0 + Math.random() * 1.4;
      this.sparks.spawnFirework(0.24 + Math.random() * 0.52, 0.10 + Math.random() * 0.18, 36);
    }
  }
}
