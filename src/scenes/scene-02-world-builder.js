/**
 * Scene 02 — THE WORLD BUILDER (Premium Animated Edition)
 * Dedicated WebGL2 2.5D cinematic renderer driving BOTH desktop (1440×900)
 * and mobile portrait (390×844) with independent live environmental animations:
 * - Flowing dual-frequency waterfalls + base mist spray
 * - Drifting atmospheric lavender clouds between floating islands
 * - Flickering lanterns & castle windows + moon halo/god-rays
 * - Skyship float & golden engine-light pulse
 * - Flowing light wave across the glowing bridge
 * - Interactive SKYSHIP, CASTLE, BRIDGE & Panda reactions with 4-point star sparkles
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
uniform float uCastleGlow;
uniform float uSkyshipGlow;
uniform float uBridgeGlow;
uniform float uPortalHover;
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

  // --- DEDICATED LIVE WEBGL2 MOBILE PORTRAIT (390 × 844) ---
  if (uPortrait > 0.5) {
    vec2 mUv = coverUv(vUv);
    vec2 mDrift = vec2(sin(uTime * 0.28) * 0.0042, cos(uTime * 0.22) * 0.0028) * motion;
    mUv += (uParallax * 0.008 + mDrift) * motion;

    // Gentle non-destructive 2.5D breathing on Scene 02 mobile Panda (zero cutout)
    vec2 mPr = (mUv - vec2(0.50, 0.72)) / vec2(0.38, 0.20);
    float mPMask = exp(-dot(mPr, mPr) * 1.6);
    mUv.y += sin(uTime * 1.42) * 0.0085 * mPMask * motion;
    mUv.x += sin(uTime * 0.78) * 0.0042 * mPMask * motion;
    mUv = clamp(mUv, 0.002, 0.998);
    vec3 mc = texture(uMobileColor, mUv).rgb;

    // Animated waterfalls on mobile matte (central grand + right upper + lower right)
    float mWf1 = wfBand(mUv, 0.48, 0.068, 0.26, 0.45, 9.6);
    float mWf2 = wfBand(mUv, 0.94, 0.045, 0.20, 0.34, 8.8);
    float mWf3 = wfBand(mUv, 0.88, 0.055, 0.42, 0.56, 9.0);
    mc += vec3(0.62, 0.90, 1.0) * (mWf1 + mWf2 * 0.85 + mWf3 * 0.85) * 0.28 * motion;

    // Soft mist spray pulse at base of main castle waterfall
    float mSpray = exp(-pow(length((mUv - vec2(0.48, 0.43)) * vec2(0.75, 1.0)) * 12.0, 2.0));
    mc += vec3(0.80, 0.88, 1.0) * mSpray * (0.10 + 0.05 * sin(uTime * 2.8));

    // Top-left hanging lantern warm flicker
    float mFlk = 0.86 + 0.14 * sin(uTime * 7.2) + 0.06 * sin(uTime * 14.1);
    float mLan = length((mUv - vec2(0.11, 0.095)) * vec2(0.7, 1.0));
    mc += vec3(1.0, 0.76, 0.28) * exp(-mLan * mLan * 65.0) * 0.26 * mFlk;

    // Giant moon luminous halo + castle gentle window twinkle & discovery glow
    float mMoon = length((mUv - vec2(0.44, 0.12)) * vec2(0.65, 1.0));
    mc += vec3(0.76, 0.66, 1.0) * exp(-mMoon * mMoon * 16.0) * (0.16 + 0.05 * sin(uTime * 0.9));
    float mCas = length((mUv - vec2(0.46, 0.20)) * vec2(0.65, 1.0));
    mc += vec3(1.0, 0.84, 0.38) * exp(-mCas * mCas * 28.0) * (0.06 + 0.30 * uCastleGlow + 0.04 * sin(uTime * 2.3));

    // Skyship floating golden engine beacon + interactive glow
    float mShip = length((mUv - vec2(0.84, 0.10)) * vec2(0.65, 1.0));
    mc += vec3(1.0, 0.84, 0.36) * exp(-mShip * mShip * 42.0) * (0.10 + 0.32 * uSkyshipGlow + 0.08 * sin(uTime * 3.8));

    // Flowing light pulse across the illuminated bridge region + discovery glow
    float mBrBand = smoothstep(0.45, 0.56, mUv.x) * smoothstep(0.92, 0.74, mUv.x) * smoothstep(0.36, 0.43, mUv.y) * smoothstep(0.54, 0.46, mUv.y);
    float mBrFlow = 0.5 + 0.5 * sin(mUv.x * 22.0 - uTime * 4.2);
    mc += vec3(1.0, 0.82, 0.40) * mBrBand * mBrFlow * (0.09 + 0.30 * uBridgeGlow) * motion;

    // Slowly drifting atmospheric lavender clouds between islands
    float mCloud = noise(vec2(mUv.x * 3.4 - uTime * 0.06, mUv.y * 5.0));
    float mCBand = smoothstep(0.28, 0.44, mUv.y) * smoothstep(0.64, 0.48, mUv.y);
    mc = mix(mc, mc + vec3(0.44, 0.28, 0.78) * 0.32, mCloud * mCBand * 0.42 * motion);

    fragColor = vec4(mc, 1.0);
    return;
  }

  // --- DESKTOP WEBGL2 DEPTH-PARALLAX (1440 × 900) ---
  vec2 baseUv = coverUv(vUv);
  vec2 drift = vec2(sin(uTime * 0.28) * 0.0024, cos(uTime * 0.22) * 0.0016) * motion;
  vec2 pOffset = (uParallax * 0.018 + drift) * motion;

  float d = texture(uDepth, clamp(baseUv, 0.002, 0.998)).r;
  vec2 uv = baseUv;
  for (int i = 0; i < 6; i++) {
    uv = baseUv - pOffset * (d - 0.44);
    d = texture(uDepth, clamp(uv, 0.002, 0.998)).r;
  }

  float pandaMask = smoothstep(0.49, 0.20, uv.x) * smoothstep(0.20, 0.40, uv.y);
  uv.y += sin(uTime * 1.45) * 0.0024 * pandaMask * motion;
  float branchMask = smoothstep(0.26, 0.02, uv.y) * smoothstep(0.48, 0.18, uv.x);
  uv.x += sin(uTime * 1.1 + uv.y * 9.0) * 0.0012 * branchMask * motion;

  vec2 pd = uv - vec2(0.22, 0.62);
  uv -= pd * (uPandaPulse * 0.032 + uPandaHover * 0.006) * pandaMask;

  uv = clamp(uv, 0.003, 0.997);
  vec3 col = texture(uColor, uv).rgb;

  // Panda rim-light
  float dL = texture(uDepth, clamp(uv - vec2(0.006, 0.0), 0.002, 0.998)).r;
  float dR = texture(uDepth, clamp(uv + vec2(0.006, 0.0), 0.002, 0.998)).r;
  float dU = texture(uDepth, clamp(uv - vec2(0.0, 0.008), 0.002, 0.998)).r;
  float dD = texture(uDepth, clamp(uv + vec2(0.0, 0.008), 0.002, 0.998)).r;
  float edge = clamp(length(vec2(dR - dL, dD - dU)) * 4.8, 0.0, 1.0);
  vec3 rim = mix(vec3(0.78, 0.44, 1.0), vec3(0.84, 1.0, 0.35), clamp(uPandaHover + uPandaPulse * 0.5, 0.0, 1.0));
  col += rim * edge * pandaMask * (0.12 + 0.16 * uPandaHover + 0.22 * uPandaPulse);

  // Flowing waterfalls (4 independent streams) + mist spray
  float wfMain = wfBand(uv, 0.708, 0.040, 0.27, 0.50, 9.8);
  float wfLeft = wfBand(uv, 0.415, 0.025, 0.26, 0.39, 8.6);
  float wfMid  = wfBand(uv, 0.608, 0.022, 0.47, 0.58, 9.2);
  float wfLow  = wfBand(uv, 0.738, 0.025, 0.56, 0.69, 8.8);
  col += vec3(0.60, 0.90, 1.0) * (wfMain + wfLeft * 0.9 + wfMid * 0.85 + wfLow * 0.85) * 0.26 * motion;
  float spMain = exp(-pow(length((uv - vec2(0.708, 0.49)) * vec2(1.78, 1.0)) * 10.0, 2.0));
  col += vec3(0.78, 0.86, 1.0) * spMain * (0.10 + 0.05 * sin(uTime * 3.0));

  // Warm lantern flicker (top hanging + bottom-right sign)
  float flk = 0.87 + 0.13 * sin(uTime * 7.1) + 0.07 * sin(uTime * 13.9);
  float l1 = length((uv - vec2(0.242, 0.155)) * vec2(1.78, 1.0));
  float l2 = length((uv - vec2(0.828, 0.855)) * vec2(1.78, 1.0));
  col += vec3(1.0, 0.76, 0.28) * (exp(-l1 * l1 * 38.0) * 0.26 + exp(-l2 * l2 * 40.0) * 0.24) * flk;

  // Moon halo + diagonal god-rays + CASTLE discovery glow
  vec2 mVec = (uv - vec2(0.685, 0.115)) * vec2(1.78, 1.0);
  float mDist = length(mVec);
  float mAng = atan(mVec.y, mVec.x);
  float rays = pow(max(0.0, sin(mAng * 9.0 + uTime * 0.22)), 7.0) * exp(-mDist * 1.7);
  col += vec3(0.72, 0.62, 1.0) * (exp(-mDist * mDist * 10.0) * 0.16 + rays * 0.14 * motion);
  float cDist = length((uv - vec2(0.70, 0.19)) * vec2(1.78, 1.0));
  col += vec3(1.0, 0.86, 0.42) * exp(-cDist * cDist * 18.0) * (0.04 + 0.30 * uCastleGlow + 0.03 * sin(uTime * 2.4));

  // SKYSHIP engine beacon + interactive glow
  float aDist = length((uv - vec2(0.89, 0.10)) * vec2(1.78, 1.0));
  col += vec3(1.0, 0.84, 0.36) * exp(-aDist * aDist * 45.0) * (0.11 + 0.32 * uSkyshipGlow + 0.08 * sin(uTime * 4.1));

  // BRIDGE flowing light wave across the glowing arch
  float brMask = smoothstep(0.54, 0.59, uv.x) * smoothstep(0.76, 0.70, uv.x) * smoothstep(0.58, 0.63, uv.y) * smoothstep(0.75, 0.69, uv.y);
  float brFlow = 0.5 + 0.5 * sin(uv.x * 36.0 - uTime * 4.5);
  col += vec3(1.0, 0.80, 0.36) * brMask * brFlow * (0.12 + 0.34 * uBridgeGlow) * motion;

  // Left entrance portal shimmer
  float pDist = length((uv - vec2(0.055, 0.44)) * vec2(1.78, 1.0));
  col += mix(vec3(0.95, 0.45, 0.98), vec3(1.0, 0.85, 0.38), uPortalHover) * exp(-pDist * pDist * 9.0) * (0.14 * (0.78 + 0.22 * sin(uTime * 3.1)) + 0.24 * uPortalHover);

  // Rolling lavender atmospheric mist across lower valley
  float fogN = noise(vec2(uv.x * 4.0 - uTime * 0.08, uv.y * 3.2 + uTime * 0.03));
  float fogBand = smoothstep(0.48, 0.84, uv.y) * smoothstep(0.68, 0.25, d);
  col = mix(col, col + vec3(0.35, 0.22, 0.62) * 0.44, fogN * fogBand * 0.42 * motion);

  float vig = smoothstep(1.0, 0.36, length((vUv - 0.5) * vec2(1.12, 1.0)));
  col *= mix(0.88, 1.03, vig);
  fragColor = vec4(col, 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) || 'Scene 02 shader error');
  }
  return s;
}

export class Scene02WorldBuilder {
  constructor({ overlay, camera, sound, sparks, perf, onNavigate }) {
    this.overlay = overlay;
    this.camera = camera;
    this.sound = sound;
    this.sparks = sparks;
    this.perf = perf;
    this.onNavigate = onNavigate;

    this.canvas = document.createElement('canvas');
    this.canvas.id = 'scene02-canvas';
    this.canvas.className = 'stage-canvas hidden';
    this.canvas.setAttribute('aria-hidden', 'true');
    const stage = document.getElementById('stage');
    stage.insertBefore(this.canvas, stage.querySelector('#fx-canvas'));

    this.gl = null;
    this.program = null;
    this.uniforms = {};
    this.ready = false;
    this.isPortrait = false;
    this.entryZoom = 1.06;
    this.targetEntryZoom = 1.0;

    this.pandaPulse = 0;
    this.pandaHover = 0;
    this.castleGlow = 0;
    this.skyshipGlow = 0;
    this.bridgeGlow = 0;
    this.portalHover = 0;

    this.discovered = new Set();
    this.hotspots = {};
    this.bubbleEl = null;
    this.bubbleTimer = null;
    this.countEl = null;
    this.roasts = new RoastSystem();
    this.petals = [];
    this._initPetals();
  }

  _initPetals() {
    this.petals = [];
    for (let i = 0; i < 16; i++) {
      this.petals.push({
        x: Math.random() * 100,
        delay: -(Math.random() * 12),
        dur: 9 + Math.random() * 7,
        size: 7 + Math.random() * 6,
      });
    }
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
      throw new Error(gl.getProgramInfoLog(prog) || 'Scene 02 program link error');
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
      'uCastleGlow', 'uSkyshipGlow', 'uBridgeGlow', 'uPortalHover', 'uReducedMotion',
    ];
    names.forEach((n) => { this.uniforms[n] = gl.getUniformLocation(prog, n); });

    const [colorImg, depthImg, mobileImg] = await Promise.all([
      this._loadImage('./public/assets/environments/scene02_plate.jpg'),
      this._loadImage('./public/assets/textures/scene02_depth.png'),
      this._loadImage('./public/assets/environments/scene02_mobile_bg.jpg'),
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
    let scaleX = 1.0;
    let scaleY = 1.0;
    if (viewAspect > targetAspect) {
      scaleY = targetAspect / viewAspect;
    } else {
      scaleX = viewAspect / targetAspect;
    }
    return { scaleX, scaleY, vw, vh, portrait };
  }

  _imgUvToScreen(u, v) {
    const { scaleX, scaleY, vw, vh } = this._computeCoverScales();
    const zoom = (this.camera ? this.camera.zoom : 1.0) * this.entryZoom;
    return {
      x: (((u - 0.5) / scaleX) * zoom + 0.5) * vw,
      y: (((v - 0.5) / scaleY) * zoom + 0.5) * vh,
    };
  }

  mount() {
    this.canvas.classList.remove('hidden');
    this.entryZoom = this.camera.reducedMotion ? 1.0 : 1.06;
    this.targetEntryZoom = 1.0;
    this.discovered.clear();
    this.isPortrait = (window.innerWidth / (window.innerHeight || 1)) < 0.90;
    this._buildOverlay();
    this.resize();
  }

  unmount() {
    this.canvas.classList.add('hidden');
    this.overlay.innerHTML = '';
    if (this.bubbleTimer) clearTimeout(this.bubbleTimer);
  }

  _markDiscovered(key, clientX, clientY, focusCfg = null) {
    this.discovered.add(key);
    if (this.countEl) this.countEl.textContent = `${this.discovered.size}/3 Discovered`;
    this.sound.unlockFromGesture();
    this.sound.playChime(key === 'castle' ? 659.25 : key === 'skyship' ? 783.99 : 587.33, 0.55);
    if (focusCfg) {
      this.camera.focusTo(focusCfg.u, focusCfg.v, focusCfg.zoom, 1900);
    }
    this.sparks.spawnBurst(clientX, clientY, 14, ['#fff6d6', '#ffd452', '#f5d0fe']);
    const roastKey = key === 'castle' ? 's02_castle' : key === 'skyship' ? 's02_skyship' : 's02_bridge';
    const bx = key === 'skyship' ? clientX - 145 : clientX;
    this.roasts.show(this.bubbleEl, roastKey, bx, clientY - 68, { force: true });
  }

  _buildOverlay() {
    this.overlay.innerHTML = '';
    this.hotspots = {};
    this._pandaTarget = 0;
    this._castleTarget = 0;
    this._skyshipTarget = 0;
    this._bridgeTarget = 0;
    this._portalTarget = 0;

    // Drifting pink cherry-blossom petals
    if (!this.camera.reducedMotion) {
      const petalLayer = document.createElement('div');
      petalLayer.className = 's02-petal-layer';
      petalLayer.setAttribute('aria-hidden', 'true');
      this.petals.forEach((pt) => {
        const el = document.createElement('span');
        el.className = 's02-petal';
        el.style.left = `${pt.x}%`;
        el.style.width = `${pt.size}px`;
        el.style.height = `${pt.size * 0.62}px`;
        el.style.animationDuration = `${pt.dur}s`;
        el.style.animationDelay = `${pt.delay}s`;
        petalLayer.appendChild(el);
      });
      this.overlay.appendChild(petalLayer);
    }

    if (this.isPortrait) {
      this._buildPortraitOverlay();
    } else {
      this._buildDesktopOverlay();
    }

    // Minimal bottom navigation CTA row
    const row = document.createElement('div');
    row.className = 'scene-cta-row';
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'magic-btn secondary';
    back.textContent = '← BACK';
    back.addEventListener('click', () => {
      this.sound.unlockFromGesture();
      this.sound.playPandaBoop();
      this.roasts.show(this.bubbleEl, 's02_back', window.innerWidth * 0.42, window.innerHeight * 0.74, { force: true, duration: 1300 });
      setTimeout(() => this.onNavigate(0), 480);
    });

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'magic-btn pulse';
    next.textContent = 'EXPLORE REALM →';
    next.addEventListener('click', () => {
      this.sound.unlockFromGesture();
      this.sound.playChime(659.25, 0.5);
      this.roasts.show(this.bubbleEl, 's02_explore', window.innerWidth * 0.58, window.innerHeight * 0.74, { force: true, duration: 1300 });
      setTimeout(() => this.onNavigate(2), 480);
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

  _makeLandmarkPill(id, label, cls, hoverKey, focusCfg = null) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `s02-spot ${cls || ''}`.trim();
    b.setAttribute('aria-label', `Discover ${label}`);
    b.innerHTML = `<span class="s02-spot-dot"></span><span class="s02-spot-label">${label}</span>`;
    b.addEventListener('pointerenter', () => { this[hoverKey] = 1; });
    b.addEventListener('pointerleave', () => { this[hoverKey] = 0; });
    b.addEventListener('click', (e) => {
      b.classList.add('found');
      this[hoverKey] = 1;
      setTimeout(() => { this[hoverKey] = 0; }, 1650);
      this._markDiscovered(id, e.clientX || window.innerWidth * 0.5, e.clientY || window.innerHeight * 0.3, focusCfg);
    });
    return b;
  }

  _buildPortraitOverlay() {
    const wrap = document.createElement('div');
    wrap.className = 's02-mobile-stage';

    // Exact target reference landmarks: SKYSHIP, CASTLE, BRIDGE with camera focus
    wrap.appendChild(this._makeLandmarkPill('skyship', 'SKYSHIP', 's02-m-airship', '_skyshipTarget', { u: 0.78, v: 0.16, zoom: 1.07 }));
    wrap.appendChild(this._makeLandmarkPill('castle', 'CASTLE', 's02-m-castle', '_castleTarget', { u: 0.50, v: 0.24, zoom: 1.08 }));
    wrap.appendChild(this._makeLandmarkPill('bridge', 'BRIDGE', 's02-m-bridge', '_bridgeTarget', { u: 0.68, v: 0.44, zoom: 1.06 }));

    // Gesturing Panda hero layered over the LIVE WebGL2 animated mobile world
    const pWrap = document.createElement('button');
    pWrap.type = 'button';
    pWrap.className = 's02-mobile-panda-wrap hotspot';
    pWrap.setAttribute('aria-label', 'Interact with Panda');
    const pImg = document.createElement('img');
    pImg.src = './public/assets/character/scene02_panda.png';
    pImg.alt = 'Panda gesturing proudly toward The Moonlit Realm';
    pImg.className = 's02-mobile-panda';
    pWrap.appendChild(pImg);
    pWrap.addEventListener('click', (e) => {
      this.sound.unlockFromGesture();
      this.sound.playPandaBoop();
      pImg.classList.add('boop');
      setTimeout(() => pImg.classList.remove('boop'), 320);
      this.sparks.spawnBurst(e.clientX || 195, e.clientY || 560, 14, ['#fff6d6', '#ffd452', '#f5d0fe']);
      this.roasts.show(this.bubbleEl, 's02_panda', window.innerWidth * 0.5, window.innerHeight * 0.44);
    });
    wrap.appendChild(pWrap);

    this.overlay.appendChild(wrap);
  }

  _buildDesktopOverlay() {
    const badge = document.createElement('div');
    badge.className = 'scene-badge s02-badge';
    badge.innerHTML = `02 · The World Builder <span class="s02-count" id="s02-count">0/3 Discovered</span>`;
    this.overlay.appendChild(badge);
    this.countEl = badge.querySelector('#s02-count');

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
      this.camera.focusTo(0.24, 0.54, 1.09, 1750);
      this.sparks.spawnBurst(e.clientX, e.clientY, 14, ['#fff6d6', '#ffd452', '#f5d0fe']);
      const pt = this._imgUvToScreen(0.50, 0.78);
      this.roasts.show(this.bubbleEl, 's02_panda', pt.x, pt.y);
    });
    this.overlay.appendChild(pandaBtn);

    const skyshipBtn = this._makeLandmarkPill('skyship', 'SKYSHIP', '', '_skyshipTarget', { u: 0.87, v: 0.14, zoom: 1.11 });
    const castleBtn = this._makeLandmarkPill('castle', 'CASTLE', '', '_castleTarget', { u: 0.70, v: 0.22, zoom: 1.12 });
    const bridgeBtn = this._makeLandmarkPill('bridge', 'BRIDGE', '', '_bridgeTarget', { u: 0.65, v: 0.64, zoom: 1.10 });

    const portalBtn = document.createElement('button');
    portalBtn.type = 'button';
    portalBtn.className = 's02-spot s02-portal-spot';
    portalBtn.setAttribute('aria-label', 'Return through the entrance portal to Scene 1');
    portalBtn.innerHTML = `<span class="s02-spot-dot"></span><span class="s02-spot-label">PORTAL</span>`;
    portalBtn.addEventListener('pointerenter', () => { this._portalTarget = 1; });
    portalBtn.addEventListener('pointerleave', () => { this._portalTarget = 0; });
    portalBtn.addEventListener('click', () => this.onNavigate(0));

    this.overlay.appendChild(skyshipBtn);
    this.overlay.appendChild(castleBtn);
    this.overlay.appendChild(bridgeBtn);
    this.overlay.appendChild(portalBtn);

    this.hotspots = { pandaBtn, skyshipBtn, castleBtn, bridgeBtn, portalBtn };
    this._positionHotspots();
  }

  _positionHotspots() {
    if (this.isPortrait || !this.hotspots.castleBtn) return;
    const pTL = this._imgUvToScreen(0.06, 0.28);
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
    place(this.hotspots.skyshipBtn, 0.87, 0.17);
    place(this.hotspots.castleBtn, 0.70, 0.22);
    place(this.hotspots.bridgeBtn, 0.65, 0.64);
    place(this.hotspots.portalBtn, 0.11, 0.30);
  }

  _showBubbleScreen(text, xPx, yPx) {
    if (!this.bubbleEl) return;
    this.bubbleEl.textContent = text;
    this.bubbleEl.style.left = `${Math.max(120, Math.min(window.innerWidth - 120, xPx))}px`;
    this.bubbleEl.style.top = `${Math.max(78, yPx)}px`;
    this.bubbleEl.classList.add('show');
    if (this.bubbleTimer) clearTimeout(this.bubbleTimer);
    this.bubbleTimer = setTimeout(() => {
      if (this.bubbleEl) this.bubbleEl.classList.remove('show');
    }, 2800);
  }

  _showBubble(text, u, v) {
    const pt = this._imgUvToScreen(u, v);
    this._showBubbleScreen(text, pt.x, pt.y);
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

    this.entryZoom += (this.targetEntryZoom - this.entryZoom) * Math.min(1, dt * 2.2);
    this.pandaPulse *= Math.exp(-5.0 * dt);
    this.pandaHover += ((this._pandaTarget || 0) - this.pandaHover) * Math.min(1, dt * 6);
    this.castleGlow += ((this._castleTarget || 0) - this.castleGlow) * Math.min(1, dt * 5);
    this.skyshipGlow += ((this._skyshipTarget || 0) - this.skyshipGlow) * Math.min(1, dt * 5);
    this.bridgeGlow += ((this._bridgeTarget || 0) - this.bridgeGlow) * Math.min(1, dt * 5);
    this.portalHover += ((this._portalTarget || 0) - this.portalHover) * Math.min(1, dt * 6);

    const { scaleX, scaleY, portrait } = this._computeCoverScales();
    gl.useProgram(this.program);
    gl.uniform1f(this.uniforms.uTime, time);
    gl.uniform2f(this.uniforms.uParallax, this.camera.x, this.camera.y);
    gl.uniform1f(this.uniforms.uZoom, this.camera.zoom * this.entryZoom);
    gl.uniform1f(this.uniforms.uScaleX, scaleX);
    gl.uniform1f(this.uniforms.uScaleY, scaleY);
    gl.uniform1f(this.uniforms.uPortrait, portrait ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.uPandaPulse, this.pandaPulse);
    gl.uniform1f(this.uniforms.uPandaHover, this.pandaHover);
    gl.uniform1f(this.uniforms.uCastleGlow, this.castleGlow);
    gl.uniform1f(this.uniforms.uSkyshipGlow, this.skyshipGlow);
    gl.uniform1f(this.uniforms.uBridgeGlow, this.bridgeGlow);
    gl.uniform1f(this.uniforms.uPortalHover, this.portalHover);
    gl.uniform1f(this.uniforms.uReducedMotion, this.camera.reducedMotion ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
