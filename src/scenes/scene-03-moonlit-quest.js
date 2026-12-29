/**
 * Scene 03 — THE MOONLIT QUEST
 * Dedicated WebGL2 2.5D cinematic renderer built directly on scene03_plate.jpg
 * (desktop 1440×900) and scene03_mobile_bg.jpg + scene03_panda.png (390×844).
 *
 * Interactive Map Destinations:
 * - The Riddle Grove (pink blossom tree)
 * - The Gadget Peaks (glowing purple crystal mountains)
 * - The Memory Lake (glowing moonlit pond)
 * - NEXT MISSION sign & Panda reactions with Hinglish taunts + directed camera
 */
import { RoastSystem } from '../interactions/roast-system.js';

const IMG_ASPECT = 1672 / 941;
const MOB_ASPECT = 780 / 1688;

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
uniform sampler2D uDepth;
uniform sampler2D uMobileColor;
uniform float uTime;
uniform vec2 uParallax;
uniform float uZoom;
uniform float uScaleX;
uniform float uScaleY;
uniform float uPortrait;
uniform float uPandaPulse;
uniform float uPandaHover;
uniform float uRiddleGlow;
uniform float uGadgetGlow;
uniform float uMemoryGlow;
uniform float uNextHover;
uniform float uReducedMotion;

vec2 coverUv(vec2 uv) {
  vec2 c = (uv - 0.5) / uZoom;
  return vec2(c.x * uScaleX + 0.5, c.y * uScaleY + 0.5);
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

float wfBand(vec2 uv, float cx, float hw, float y0, float y1, float speed) {
  float xm = smoothstep(hw, 0.0, abs(uv.x - cx));
  float ym = smoothstep(y0 - 0.02, y0 + 0.02, uv.y) * smoothstep(y1 + 0.03, y1 - 0.02, uv.y);
  float f1 = 0.5 + 0.5 * sin(uv.y * 145.0 - uTime * speed);
  float f2 = 0.5 + 0.5 * sin(uv.y * 74.0 - uTime * (speed * 0.62) + uv.x * 55.0);
  return xm * ym * (0.62 * f1 + 0.38 * f2);
}

void main() {
  float motion = 1.0 - uReducedMotion;

  // --- LIVE WEBGL2 MOBILE PORTRAIT (390 × 844) ---
  if (uPortrait > 0.5) {
    vec2 mUv = coverUv(vUv);
    mUv += (uParallax * 0.008 + vec2(sin(uTime * 0.24) * 0.002, cos(uTime * 0.2) * 0.0012)) * motion;
    mUv = clamp(mUv, 0.002, 0.998);
    vec3 mc = texture(uMobileColor, mUv).rgb;

    // Animated moon glow & waterfall shimmer in upper sky
    float mMoon = length((mUv - vec2(0.50, 0.07)) * vec2(0.6, 1.0));
    mc += vec3(0.76, 0.66, 1.0) * exp(-mMoon * mMoon * 18.0) * 0.16;
    float mWf = wfBand(mUv, 0.56, 0.045, 0.14, 0.26, 9.2);
    mc += vec3(0.62, 0.90, 1.0) * mWf * 0.24 * motion;

    // Subtle warm lantern shimmer + map destination discovery highlights
    float mR = length((mUv - vec2(0.54, 0.31)) * vec2(0.65, 1.0));
    float mG = length((mUv - vec2(0.58, 0.41)) * vec2(0.65, 1.0));
    float mM = length((mUv - vec2(0.52, 0.52)) * vec2(0.65, 1.0));
    mc += vec3(0.96, 0.46, 0.96) * exp(-mR * mR * 48.0) * (0.04 + 0.30 * uRiddleGlow);
    mc += vec3(0.62, 0.88, 1.0)  * exp(-mG * mG * 48.0) * (0.04 + 0.30 * uGadgetGlow);
    mc += vec3(0.45, 0.96, 1.0)  * exp(-mM * mM * 48.0) * (0.04 + 0.30 * uMemoryGlow);

    fragColor = vec4(mc, 1.0);
    return;
  }

  // --- DESKTOP WEBGL2 DEPTH-PARALLAX (1440 × 900) ---
  vec2 baseUv = coverUv(vUv);
  vec2 drift = vec2(sin(uTime * 0.28) * 0.0022, cos(uTime * 0.22) * 0.0014) * motion;
  vec2 pOffset = (uParallax * 0.017 + drift) * motion;

  float d = texture(uDepth, clamp(baseUv, 0.002, 0.998)).r;
  vec2 uv = baseUv;
  for (int i = 0; i < 6; i++) {
    uv = baseUv - pOffset * (d - 0.46);
    d = texture(uDepth, clamp(uv, 0.002, 0.998)).r;
  }

  float pandaMask = smoothstep(0.49, 0.20, uv.x) * smoothstep(0.14, 0.36, uv.y);
  uv.y += sin(uTime * 1.4) * 0.0022 * pandaMask * motion;
  vec2 pd = uv - vec2(0.24, 0.56);
  uv -= pd * (uPandaPulse * 0.03 + uPandaHover * 0.006) * pandaMask;

  uv = clamp(uv, 0.003, 0.997);
  vec3 col = texture(uColor, uv).rgb;

  // Panda rim-light
  float dL = texture(uDepth, clamp(uv - vec2(0.006, 0.0), 0.002, 0.998)).r;
  float dR = texture(uDepth, clamp(uv + vec2(0.006, 0.0), 0.002, 0.998)).r;
  float dU = texture(uDepth, clamp(uv - vec2(0.0, 0.008), 0.002, 0.998)).r;
  float dD = texture(uDepth, clamp(uv + vec2(0.0, 0.008), 0.002, 0.998)).r;
  float edge = clamp(length(vec2(dR - dL, dD - dU)) * 4.8, 0.0, 1.0);
  vec3 rim = mix(vec3(0.76, 0.44, 1.0), vec3(0.84, 1.0, 0.36), clamp(uPandaHover + uPandaPulse * 0.5, 0.0, 1.0));
  col += rim * edge * pandaMask * (0.12 + 0.16 * uPandaHover + 0.20 * uPandaPulse);

  // Animated waterfalls in background kingdom
  float wf1 = wfBand(uv, 0.742, 0.032, 0.22, 0.39, 9.6);
  float wf2 = wfBand(uv, 0.625, 0.022, 0.20, 0.31, 8.8);
  float wf3 = wfBand(uv, 0.765, 0.024, 0.40, 0.49, 9.0);
  col += vec3(0.60, 0.90, 1.0) * (wf1 + wf2 * 0.85 + wf3 * 0.8) * 0.24 * motion;

  // Warm foreground & top lanterns flicker
  float flk = 0.87 + 0.13 * sin(uTime * 7.2) + 0.07 * sin(uTime * 13.5);
  float l1 = length((uv - vec2(0.79, 0.66)) * vec2(1.78, 1.0));
  float l2 = length((uv - vec2(0.30, 0.04)) * vec2(1.78, 1.0));
  col += vec3(1.0, 0.76, 0.28) * (exp(-l1 * l1 * 28.0) * 0.28 + exp(-l2 * l2 * 36.0) * 0.18) * flk;

  // Purple foreground crystal glow pulse
  float cDist = length((uv - vec2(0.86, 0.72)) * vec2(1.78, 1.0));
  col += vec3(0.86, 0.35, 1.0) * exp(-cDist * cDist * 40.0) * (0.18 + 0.08 * sin(uTime * 2.4));

  // Full moon halo & golden airship engine beacon
  vec2 mVec = (uv - vec2(0.70, 0.10)) * vec2(1.78, 1.0);
  float mDist = length(mVec);
  col += vec3(0.74, 0.64, 1.0) * exp(-mDist * mDist * 11.0) * 0.16;
  float aDist = length((uv - vec2(0.89, 0.10)) * vec2(1.78, 1.0));
  col += vec3(1.0, 0.84, 0.36) * exp(-aDist * aDist * 55.0) * (0.10 + 0.08 * sin(uTime * 4.0));

  // Quest Map interactive destination glow highlights
  float rg = length((uv - vec2(0.585, 0.43)) * vec2(1.78, 1.0));
  float gp = length((uv - vec2(0.615, 0.59)) * vec2(1.78, 1.0));
  float ml = length((uv - vec2(0.565, 0.76)) * vec2(1.78, 1.0));
  col += vec3(0.98, 0.42, 0.94) * exp(-rg * rg * 42.0) * (0.04 + 0.28 * uRiddleGlow);
  col += vec3(0.58, 0.78, 1.0)  * exp(-gp * gp * 42.0) * (0.04 + 0.28 * uGadgetGlow);
  col += vec3(0.38, 0.95, 1.0)  * exp(-ml * ml * 42.0) * (0.05 + 0.30 * uMemoryGlow);

  // NEXT MISSION sign hover warmth
  float sDist = length((uv - vec2(0.90, 0.50)) * vec2(1.78, 1.0));
  col += vec3(1.0, 0.84, 0.34) * exp(-sDist * sDist * 16.0) * (0.03 + 0.22 * uNextHover);

  // Subtle rolling valley mist
  float fogN = noise(vec2(uv.x * 4.0 - uTime * 0.08, uv.y * 3.0));
  col = mix(col, col + vec3(0.34, 0.22, 0.58) * 0.36, fogN * smoothstep(0.64, 0.22, d) * smoothstep(0.30, 0.65, uv.y) * 0.34 * motion);

  float vig = smoothstep(1.0, 0.36, length((vUv - 0.5) * vec2(1.12, 1.0)));
  col *= mix(0.88, 1.03, vig);
  fragColor = vec4(col, 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) || 'Scene 03 shader error');
  }
  return s;
}

export class Scene03MoonlitQuest {
  constructor({ overlay, camera, sound, sparks, perf, onNavigate }) {
    this.overlay = overlay;
    this.camera = camera;
    this.sound = sound;
    this.sparks = sparks;
    this.perf = perf;
    this.onNavigate = onNavigate;

    this.canvas = document.createElement('canvas');
    this.canvas.id = 'scene03-canvas';
    this.canvas.className = 'stage-canvas hidden';
    this.canvas.setAttribute('aria-hidden', 'true');
    const stage = document.getElementById('stage');
    stage.insertBefore(this.canvas, stage.querySelector('#fx-canvas'));

    this.gl = null;
    this.program = null;
    this.uniforms = {};
    this.ready = false;
    this.isPortrait = false;
    this.roasts = new RoastSystem();
    this._welcomeTimer = null;

    this.pandaPulse = 0;
    this.pandaHover = 0;
    this.riddleGlow = 0;
    this.gadgetGlow = 0;
    this.memoryGlow = 0;
    this.nextHover = 0;
    this.visited = new Set();
    this.hotspots = {};
    this.bubbleEl = null;
    this.countEl = null;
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
      throw new Error(gl.getProgramInfoLog(prog) || 'Scene 03 program link error');
    }
    this.program = prog;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const names = [
      'uColor', 'uDepth', 'uMobileColor', 'uTime', 'uParallax', 'uZoom',
      'uScaleX', 'uScaleY', 'uPortrait', 'uPandaPulse', 'uPandaHover',
      'uRiddleGlow', 'uGadgetGlow', 'uMemoryGlow', 'uNextHover', 'uReducedMotion',
    ];
    names.forEach((n) => { this.uniforms[n] = gl.getUniformLocation(prog, n); });

    const [colorImg, depthImg, mobileImg] = await Promise.all([
      this._loadImage('./public/assets/environments/scene03_plate.jpg'),
      this._loadImage('./public/assets/textures/scene03_depth.png'),
      this._loadImage('./public/assets/environments/scene03_mobile_bg.jpg'),
    ]);

    this._uploadTex(colorImg, 0);
    this._uploadTex(depthImg, 1);
    this._uploadTex(mobileImg, 2);
    gl.uniform1i(this.uniforms.uColor, 0);
    gl.uniform1i(this.uniforms.uDepth, 1);
    gl.uniform1i(this.uniforms.uMobileColor, 2);

    this.ready = true;
    this.resize();
  }

  _loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load ${src}`));
      img.src = src;
    });
  }

  _uploadTex(img, unit) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  }

  _computeCoverScales() {
    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    const viewAspect = vw / vh;
    const portrait = viewAspect < 0.90;
    const targetAspect = portrait ? MOB_ASPECT : IMG_ASPECT;
    let scaleX = 1.0, scaleY = 1.0;
    if (viewAspect > targetAspect) scaleY = targetAspect / viewAspect;
    else scaleX = viewAspect / targetAspect;
    return { scaleX, scaleY, vw, vh, portrait };
  }

  _imgUvToScreen(u, v) {
    const { scaleX, scaleY, vw, vh } = this._computeCoverScales();
    const zoom = this.camera ? this.camera.zoom : 1.0;
    return {
      x: (((u - 0.5) / scaleX) * zoom + 0.5) * vw,
      y: (((v - 0.5) / scaleY) * zoom + 0.5) * vh,
    };
  }

  mount() {
    this.canvas.classList.remove('hidden');
    this.visited.clear();
    this.isPortrait = (window.innerWidth / (window.innerHeight || 1)) < 0.90;
    this._buildOverlay();
    this.resize();
    this.camera.resetFocus();
    if (!this.camera.reducedMotion) this.camera.zoom = 1.05;
    if (this._welcomeTimer) clearTimeout(this._welcomeTimer);
    this._welcomeTimer = setTimeout(() => {
      if (this.bubbleEl && !this.canvas.classList.contains('hidden')) {
        this.roasts.show(this.bubbleEl, 's03_entrance', window.innerWidth * 0.5, window.innerHeight * 0.19, { force: true, duration: 2800 });
      }
    }, 700);
  }

  unmount() {
    this.canvas.classList.add('hidden');
    this.overlay.innerHTML = '';
    if (this._welcomeTimer) clearTimeout(this._welcomeTimer);
    this.camera.resetFocus();
  }

  _triggerStop(id, roastKey, focusCfg, clientX, clientY) {
    this.visited.add(id);
    if (this.countEl) this.countEl.textContent = `${this.visited.size}/3 Stops`;
    this.sound.unlockFromGesture();
    this.sound.playChime(id === 'riddle' ? 587.33 : id === 'gadget' ? 659.25 : 783.99, 0.55);
    this.camera.focusTo(focusCfg.u, focusCfg.v, focusCfg.zoom, 1900);
    this.sparks.spawnBurst(clientX, clientY, 14, ['#fff6d6', '#ffd452', '#f5d0fe']);
    this.roasts.show(this.bubbleEl, roastKey, clientX, clientY - 64, { force: true });
  }

  _makeStopPill(id, label, cls, hoverKey, roastKey, focusCfg) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `s03-pin ${cls || ''}`.trim();
    b.setAttribute('aria-label', `Select ${label}`);
    b.innerHTML = `<span class="s03-pin-dot"></span><span>${label}</span>`;
    b.addEventListener('pointerenter', () => { this[hoverKey] = 1; });
    b.addEventListener('pointerleave', () => { this[hoverKey] = 0; });
    b.addEventListener('click', (e) => {
      b.classList.add('done');
      this[hoverKey] = 1;
      setTimeout(() => { this[hoverKey] = 0; }, 1650);
      this._triggerStop(id, roastKey, focusCfg, e.clientX || window.innerWidth * 0.5, e.clientY || window.innerHeight * 0.45);
    });
    return b;
  }

  _buildOverlay() {
    this.overlay.innerHTML = '';
    this.hotspots = {};
    this._pandaTarget = 0;
    this._riddleTarget = 0;
    this._gadgetTarget = 0;
    this._memoryTarget = 0;
    this._nextTarget = 0;

    const badge = document.createElement('div');
    badge.className = 'scene-badge s03-badge';
    badge.innerHTML = `03 · The Moonlit Quest <span class="s03-count" id="s03-count">0/3 Stops</span>`;
    this.overlay.appendChild(badge);
    this.countEl = badge.querySelector('#s03-count');

    if (this.isPortrait) {
      this._buildPortraitOverlay();
    } else {
      this._buildDesktopOverlay();
    }

    const row = document.createElement('div');
    row.className = 'scene-cta-row';
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'magic-btn secondary';
    back.textContent = '← BACK';
    back.addEventListener('click', () => this.onNavigate(1));

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'magic-btn pulse';
    next.textContent = 'NEXT MISSION →';
    next.addEventListener('click', () => {
      this.sound.unlockFromGesture();
      this.sound.playChime(783.99, 0.5);
      this.roasts.show(this.bubbleEl, 's03_next', window.innerWidth * 0.55, window.innerHeight * 0.76, { force: true, duration: 1200 });
      setTimeout(() => this.onNavigate(3), 450);
    });

    row.appendChild(back);
    row.appendChild(next);
    this.overlay.appendChild(row);

    const bubble = document.createElement('div');
    bubble.className = 'panda-bubble';
    bubble.setAttribute('role', 'status');
    this.overlay.appendChild(bubble);
    this.bubbleEl = bubble;
  }

  _buildPortraitOverlay() {
    const wrap = document.createElement('div');
    wrap.className = 's03-mobile-stage';

    wrap.appendChild(this._makeStopPill('riddle', 'Riddle Grove', 's03-m-riddle', '_riddleTarget', 's03_riddle', { u: 0.54, v: 0.31, zoom: 1.07 }));
    wrap.appendChild(this._makeStopPill('gadget', 'Gadget Peaks', 's03-m-gadget', '_gadgetTarget', 's03_gadget', { u: 0.58, v: 0.41, zoom: 1.07 }));
    wrap.appendChild(this._makeStopPill('memory', 'Memory Lake', 's03-m-memory', '_memoryTarget', 's03_memory', { u: 0.52, v: 0.52, zoom: 1.07 }));

    const pWrap = document.createElement('button');
    pWrap.type = 'button';
    pWrap.className = 's03-mobile-panda-wrap hotspot';
    pWrap.setAttribute('aria-label', 'Interact with Panda');
    const pImg = document.createElement('img');
    pImg.src = './public/assets/character/scene03_panda.png';
    pImg.alt = 'Panda pointing toward The Moonlit Quest map';
    pImg.className = 's03-mobile-panda';
    pWrap.appendChild(pImg);
    pWrap.addEventListener('click', (e) => {
      this.sound.unlockFromGesture();
      this.sound.playPandaBoop();
      pImg.classList.add('boop');
      setTimeout(() => pImg.classList.remove('boop'), 320);
      this.sparks.spawnBurst(e.clientX || 195, e.clientY || 620, 14, ['#fff6d6', '#ffd452', '#f5d0fe']);
      this.roasts.show(this.bubbleEl, 's03_panda', window.innerWidth * 0.5, window.innerHeight * 0.56);
    });
    wrap.appendChild(pWrap);
    this.overlay.appendChild(wrap);
  }

  _buildDesktopOverlay() {
    const pandaBtn = document.createElement('button');
    pandaBtn.type = 'button';
    pandaBtn.className = 'hotspot hotspot-panda';
    pandaBtn.setAttribute('aria-label', 'Interact with Panda');
    pandaBtn.addEventListener('pointerenter', () => { this._pandaTarget = 1; });
    pandaBtn.addEventListener('pointerleave', () => { this._pandaTarget = 0; });
    pandaBtn.addEventListener('click', (e) => {
      this.sound.unlockFromGesture();
      this.sound.playPandaBoop();
      this.pandaPulse = 1.0;
      this.camera.focusTo(0.24, 0.44, 1.08, 1700);
      this.sparks.spawnBurst(e.clientX, e.clientY, 14, ['#fff6d6', '#ffd452', '#f5d0fe']);
      const pt = this._imgUvToScreen(0.32, 0.24);
      this.roasts.show(this.bubbleEl, 's03_panda', pt.x, pt.y);
    });
    this.overlay.appendChild(pandaBtn);

    const riddleBtn = this._makeStopPill('riddle', 'The Riddle Grove', '', '_riddleTarget', 's03_riddle', { u: 0.58, v: 0.44, zoom: 1.09 });
    const gadgetBtn = this._makeStopPill('gadget', 'The Gadget Peaks', '', '_gadgetTarget', 's03_gadget', { u: 0.61, v: 0.60, zoom: 1.09 });
    const memoryBtn = this._makeStopPill('memory', 'The Memory Lake', '', '_memoryTarget', 's03_memory', { u: 0.56, v: 0.76, zoom: 1.09 });

    const signBtn = document.createElement('button');
    signBtn.type = 'button';
    signBtn.className = 'hotspot s03-sign-hotspot';
    signBtn.setAttribute('aria-label', 'Next Mission — Continue to Scene 4');
    signBtn.addEventListener('pointerenter', () => { this._nextTarget = 1; });
    signBtn.addEventListener('pointerleave', () => { this._nextTarget = 0; });
    signBtn.addEventListener('click', () => {
      this.sound.unlockFromGesture();
      this.sound.playChime(783.99, 0.5);
      this.roasts.show(this.bubbleEl, 's03_next', window.innerWidth * 0.78, window.innerHeight * 0.36, { force: true, duration: 1200 });
      setTimeout(() => this.onNavigate(3), 450);
    });

    this.overlay.appendChild(riddleBtn);
    this.overlay.appendChild(gadgetBtn);
    this.overlay.appendChild(memoryBtn);
    this.overlay.appendChild(signBtn);

    this.hotspots = { pandaBtn, riddleBtn, gadgetBtn, memoryBtn, signBtn };
    this._positionHotspots();
  }

  _positionHotspots() {
    if (this.isPortrait || !this.hotspots.riddleBtn) return;
    const pTL = this._imgUvToScreen(0.05, 0.16);
    const pBR = this._imgUvToScreen(0.41, 0.96);
    Object.assign(this.hotspots.pandaBtn.style, {
      left: `${pTL.x}px`, top: `${pTL.y}px`,
      width: `${Math.max(40, pBR.x - pTL.x)}px`, height: `${Math.max(40, pBR.y - pTL.y)}px`,
    });
    const place = (el, u, v) => {
      const pt = this._imgUvToScreen(u, v);
      el.style.left = `${pt.x}px`;
      el.style.top = `${pt.y}px`;
    };
    place(this.hotspots.riddleBtn, 0.51, 0.43);
    place(this.hotspots.gadgetBtn, 0.625, 0.505);
    place(this.hotspots.memoryBtn, 0.50, 0.765);

    const sTL = this._imgUvToScreen(0.81, 0.36);
    const sBR = this._imgUvToScreen(0.99, 0.64);
    Object.assign(this.hotspots.signBtn.style, {
      left: `${sTL.x}px`, top: `${sTL.y}px`,
      width: `${Math.max(40, sBR.x - sTL.x)}px`, height: `${Math.max(40, sBR.y - sTL.y)}px`,
    });
  }

  resize() {
    if (!this.gl) return;
    const nowPortrait = (window.innerWidth / (window.innerHeight || 1)) < 0.90;
    if (nowPortrait !== this.isPortrait && this.ready) {
      this.isPortrait = nowPortrait;
      this._buildOverlay();
    }
    const dpr = this.perf ? this.perf.dpr : Math.min(window.devicePixelRatio || 1, 1.75);
    this.canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    this.canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this._positionHotspots();
  }

  render(dt, time) {
    if (!this.ready || !this.gl) return;
    const gl = this.gl;

    this.pandaPulse *= Math.exp(-5.0 * dt);
    this.pandaHover += ((this._pandaTarget || 0) - this.pandaHover) * Math.min(1, dt * 6);
    this.riddleGlow += ((this._riddleTarget || 0) - this.riddleGlow) * Math.min(1, dt * 5);
    this.gadgetGlow += ((this._gadgetTarget || 0) - this.gadgetGlow) * Math.min(1, dt * 5);
    this.memoryGlow += ((this._memoryTarget || 0) - this.memoryGlow) * Math.min(1, dt * 5);
    this.nextHover += ((this._nextTarget || 0) - this.nextHover) * Math.min(1, dt * 6);

    const { scaleX, scaleY, portrait } = this._computeCoverScales();
    gl.useProgram(this.program);
    gl.uniform1f(this.uniforms.uTime, time);
    gl.uniform2f(this.uniforms.uParallax, this.camera.x, this.camera.y);
    gl.uniform1f(this.uniforms.uZoom, this.camera.zoom);
    gl.uniform1f(this.uniforms.uScaleX, scaleX);
    gl.uniform1f(this.uniforms.uScaleY, scaleY);
    gl.uniform1f(this.uniforms.uPortrait, portrait ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.uPandaPulse, this.pandaPulse);
    gl.uniform1f(this.uniforms.uPandaHover, this.pandaHover);
    gl.uniform1f(this.uniforms.uRiddleGlow, this.riddleGlow);
    gl.uniform1f(this.uniforms.uGadgetGlow, this.gadgetGlow);
    gl.uniform1f(this.uniforms.uMemoryGlow, this.memoryGlow);
    gl.uniform1f(this.uniforms.uNextHover, this.nextHover);
    gl.uniform1f(this.uniforms.uReducedMotion, this.camera.reducedMotion ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
