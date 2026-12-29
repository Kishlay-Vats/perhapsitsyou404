/**
 * Scene 01 — THE ENTRANCE (Premium Cinematic Edition)
 * Faithful WebGL2 2.5D depth-parallax rendering of Page1.jpg with:
 * - Volumetric moonlight god-rays
 * - Warm flickering lantern illumination + cap/sign bounce light
 * - Dual-frequency animated waterfall shimmer & mist spray
 * - Depth-weighted rolling lavender atmospheric fog
 * - Panda edge rim-lighting & subtle idle breathing sway
 * - Dimensional layered concentric portal gateway
 * - Dedicated portrait composition for mobile viewports (390×844)
 */
import { RoastSystem } from '../interactions/roast-system.js';

const IMG_ASPECT = 1672 / 941;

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
uniform float uTime;
uniform vec2 uParallax;
uniform vec2 uMouse;
uniform float uZoom;
uniform float uScaleX;
uniform float uScaleY;
uniform float uPortrait;
uniform float uSignHover;
uniform float uPortalHover;
uniform float uPandaPulse;
uniform float uPandaHover;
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

void main() {
  float motion = 1.0 - uReducedMotion;

  // Dedicated pure-layered atmospheric portrait sky (no cropped/blurred photo!)
  if (uPortrait > 0.5) {
    vec3 skyTop = vec3(0.035, 0.02, 0.11);
    vec3 skyMid = vec3(0.14, 0.06, 0.32);
    vec3 skyBot = vec3(0.24, 0.10, 0.46);
    vec3 b = mix(skyTop, skyMid, smoothstep(0.0, 0.56, vUv.y));
    b = mix(b, skyBot, smoothstep(0.56, 1.0, vUv.y));

    // Glowing nebula horizon glow behind castle
    vec2 neb = (vUv - vec2(0.55, 0.52)) * vec2(1.1, 1.8);
    b += vec3(0.46, 0.22, 0.78) * exp(-dot(neb, neb) * 2.2) * 0.42;

    // Warm golden moonlight orb + volumetric halo + soft diagonal rays
    vec2 mPos = vec2(0.80, 0.14);
    vec2 mVec = (vUv - mPos) * vec2(0.58, 1.0);
    float mDist = length(mVec);
    float moonDisk = smoothstep(0.088, 0.081, mDist);
    b += vec3(0.76, 0.66, 1.0) * exp(-mDist * mDist * 14.0) * 0.48;
    b = mix(b, vec3(0.98, 0.96, 1.0), moonDisk * 0.95);
    float mAng = atan(mVec.y, mVec.x);
    float rays = pow(max(0.0, sin(mAng * 8.0 + uTime * 0.2)), 6.0) * exp(-mDist * 1.9);
    b += vec3(0.76, 0.64, 1.0) * rays * 0.20;

    // Crisp twinkling round stars
    vec2 sg = vUv * vec2(24.0, 48.0);
    vec2 sid = floor(sg);
    vec2 sf = fract(sg) - 0.5;
    float sRnd = hash(sid);
    float sStar = smoothstep(0.072, 0.01, length(sf - (vec2(hash(sid + 3.1), hash(sid + 7.4)) - 0.5) * 0.5)) * step(0.83, sRnd);
    b += mix(vec3(0.90, 0.84, 1.0), vec3(1.0, 0.86, 0.45), fract(sRnd * 5.7)) * sStar * (0.55 + 0.45 * sin(uTime * 2.2 + sRnd * 20.0)) * 0.9;

    // Soft drifting lavender clouds mid-sky
    float cN = noise(vec2(vUv.x * 3.8 - uTime * 0.06, vUv.y * 5.2));
    b += vec3(0.55, 0.34, 0.88) * cN * smoothstep(0.28, 0.68, vUv.y) * smoothstep(0.96, 0.62, vUv.y) * 0.22;
    fragColor = vec4(b, 1.0);
    return;
  }

  vec2 baseUv = coverUv(vUv);

  // Subtle organic camera drift even when cursor rests
  vec2 drift = vec2(sin(uTime * 0.32) * 0.0028, cos(uTime * 0.24) * 0.0018) * motion;
  vec2 pOffset = (uParallax * 0.019 + drift) * motion;

  // Iterative depth-parallax occlusion sampling (6 passes for crisp separation)
  float d = texture(uDepth, clamp(baseUv, 0.002, 0.998)).r;
  vec2 uv = baseUv;
  for (int i = 0; i < 6; i++) {
    float shift = (d - 0.44);
    uv = baseUv - pOffset * shift;
    d = texture(uDepth, clamp(uv, 0.002, 0.998)).r;
  }

  // Subtle living breathing sway on panda shoulders/chest & upper foliage
  float pandaMask = smoothstep(0.60, 0.26, uv.x) * smoothstep(0.04, 0.32, uv.y);
  float breath = sin(uTime * 1.4) * 0.0028 * motion;
  uv.y += breath * pandaMask;

  // Gentle breeze on top hanging branch & leaves
  float branchMask = smoothstep(0.32, 0.02, uv.y) * smoothstep(0.64, 0.32, uv.x);
  uv.x += sin(uTime * 1.15 + uv.y * 8.0) * 0.0014 * branchMask * motion;

  // Interactive panda playful bounce impulse
  vec2 pandaCenter = vec2(0.28, 0.48);
  vec2 pd = uv - pandaCenter;
  uv -= pd * (uPandaPulse * 0.036 + uPandaHover * 0.007) * pandaMask;

  uv = clamp(uv, 0.003, 0.997);
  vec3 col = texture(uColor, uv).rgb;

  // Depth-map gradient for delicate cinematic silhouette rim light around panda
  float dL = texture(uDepth, clamp(uv - vec2(0.006, 0.0), 0.002, 0.998)).r;
  float dR = texture(uDepth, clamp(uv + vec2(0.006, 0.0), 0.002, 0.998)).r;
  float dU = texture(uDepth, clamp(uv - vec2(0.0, 0.008), 0.002, 0.998)).r;
  float dD = texture(uDepth, clamp(uv + vec2(0.0, 0.008), 0.002, 0.998)).r;
  float edge = clamp(length(vec2(dR - dL, dD - dU)) * 5.2, 0.0, 1.0);
  vec3 rimTint = mix(vec3(0.76, 0.42, 1.0), vec3(0.82, 1.0, 0.35), clamp(uPandaHover + uPandaPulse * 0.6, 0.0, 1.0));
  col += rimTint * edge * pandaMask * (0.14 + 0.16 * uPandaHover + 0.22 * uPandaPulse);

  // 1. Warm hanging lantern flame flicker at (0.422, 0.215) + soft bounce onto cap/rope
  vec2 lanternPos = vec2(0.422, 0.215);
  float lDist = length((uv - lanternPos) * vec2(1.78, 1.0));
  float flicker = 0.86 + 0.14 * sin(uTime * 6.8) + 0.08 * sin(uTime * 14.3);
  float lCore = exp(-lDist * lDist * 42.0) * (0.30 * flicker);
  float lHalo = exp(-lDist * lDist * 5.2) * (0.11 * flicker);
  col += vec3(1.0, 0.74, 0.26) * (lCore + lHalo);

  // 2. Full Moon luminous halo + volumetric diagonal moonlight god-rays
  vec2 moonPos = vec2(0.87, 0.105);
  vec2 mVec = (uv - moonPos) * vec2(1.78, 1.0);
  float mDist = length(mVec);
  float moonBreath = 0.9 + 0.1 * sin(uTime * 0.75);
  col += vec3(0.74, 0.66, 1.0) * exp(-mDist * mDist * 10.5) * 0.18 * moonBreath;

  float mAng = atan(mVec.y, mVec.x);
  float godRay = pow(max(0.0, sin(mAng * 10.0 + uTime * 0.22)), 7.0) * exp(-mDist * 1.65);
  float backMask = smoothstep(0.68, 0.18, d);
  col += vec3(0.68, 0.56, 1.0) * godRay * backMask * 0.16 * motion;

  // 3. Dual-frequency animated waterfall shimmer & misty spray at base
  float wfUp = smoothstep(0.024, 0.0, abs(uv.x - 0.955)) * smoothstep(0.24, 0.28, uv.y) * smoothstep(0.46, 0.41, uv.y);
  float wfLo = smoothstep(0.032, 0.0, abs(uv.x - 0.935)) * smoothstep(0.46, 0.50, uv.y) * smoothstep(0.66, 0.61, uv.y);
  float wfFlow = (0.5 + 0.5 * sin(uv.y * 135.0 - uTime * 10.2)) * 0.65 + (0.5 + 0.5 * sin(uv.y * 68.0 - uTime * 6.4 + uv.x * 55.0)) * 0.35;
  col += vec3(0.55, 0.88, 1.0) * (wfUp + wfLo) * wfFlow * 0.30 * motion;
  float spray = exp(-pow(length((uv - vec2(0.935, 0.63)) * vec2(1.78, 1.0)) * 9.5, 2.0));
  col += vec3(0.75, 0.85, 1.0) * spray * (0.12 + 0.05 * sin(uTime * 3.1));

  // 4. Bridge warm lantern twinkle along arched bridge
  float brMask = smoothstep(0.60, 0.68, uv.x) * smoothstep(0.90, 0.82, uv.x) * smoothstep(0.64, 0.70, uv.y) * smoothstep(0.80, 0.74, uv.y);
  float brTwinkle = 0.62 + 0.38 * sin(uTime * 3.0 + uv.x * 42.0);
  col += vec3(1.0, 0.78, 0.34) * brMask * brTwinkle * 0.10 * motion;

  // 5. Purple crystal cluster luminescence + specular glint
  vec2 crysPos = vec2(0.605, 0.90);
  float cDist = length((uv - crysPos) * vec2(1.78, 1.0));
  float cPulse = 0.72 + 0.28 * sin(uTime * 2.1);
  col += vec3(0.84, 0.35, 1.0) * exp(-cDist * cDist * 26.0) * 0.22 * cPulse;

  // Gold panda pendant tiny traveling glint at (0.37, 0.70)
  float pendDist = length((uv - vec2(0.37, 0.70)) * vec2(1.78, 1.0));
  float pendGlint = pow(max(0.0, sin(uTime * 2.8)), 10.0) * exp(-pendDist * pendDist * 240.0);
  col += vec3(1.0, 0.92, 0.55) * pendGlint * 0.45 * motion;

  // 6. Wooden sign interactive hover & subtle neon magenta breathing
  float signBox = smoothstep(0.46, 0.50, uv.x) * smoothstep(0.87, 0.83, uv.x) * smoothstep(0.14, 0.19, uv.y) * smoothstep(0.65, 0.60, uv.y);
  float signPulse = 0.5 + 0.5 * sin(uTime * 2.2);
  col += vec3(0.94, 0.28, 0.88) * signBox * (0.045 * signPulse + 0.13 * uSignHover);

  // 7. Bottom-right portal ring luminescence (0.80, 0.865) — restrained, dimensional
  vec2 pPos = vec2(0.80, 0.865);
  float pDist = length((uv - pPos) * vec2(1.78, 1.0));
  float pPulse = 0.78 + 0.22 * sin(uTime * 2.8);
  float pRing = exp(-pow((pDist - 0.088) * 34.0, 2.0));
  col += mix(vec3(0.84, 0.32, 1.0), vec3(1.0, 0.84, 0.32), uPortalHover) * (pRing * (0.18 * pPulse + 0.28 * uPortalHover) + exp(-pDist * pDist * 55.0) * 0.08 * uPortalHover);

  // 8. Depth-weighted rolling lavender atmospheric fog across valley & bridge
  float fogNoise = noise(vec2(uv.x * 4.2 - uTime * 0.09, uv.y * 3.0 + uTime * 0.03));
  float fogBand = smoothstep(0.45, 0.82, uv.y) * smoothstep(0.62, 0.22, d);
  col = mix(col, col + vec3(0.32, 0.18, 0.58) * 0.48, fogNoise * fogBand * 0.45 * motion);

  // 9. Interactive cursor magical rim-light
  float mGlow = exp(-pow(length((vUv - uMouse) * vec2(1.78, 1.0)) * 5.8, 2.0));
  col += vec3(0.75, 0.52, 1.0) * mGlow * 0.075 * motion;

  // Filmic subtle S-contrast & vignette (keeps Page1 vibrant and punchy)
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.10);
  float vig = smoothstep(0.98, 0.36, length((vUv - 0.5) * vec2(1.12, 1.0)));
  col *= mix(0.86, 1.03, vig);

  // Ultra-subtle animated film grain
  col += (hash(vUv * 920.0 + fract(uTime)) - 0.5) * 0.012 * motion;

  fragColor = vec4(col, 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) || 'Shader compile error');
  }
  return s;
}

export class Scene01Entrance {
  constructor({ canvas, overlay, camera, sound, sparks, perf, onEnterWorld }) {
    this.canvas = canvas;
    this.overlay = overlay;
    this.camera = camera;
    this.sound = sound;
    this.sparks = sparks;
    this.perf = perf;
    this.onEnterWorld = onEnterWorld;

    this.gl = null;
    this.program = null;
    this.uniforms = {};
    this.ready = false;
    this.isPortrait = false;
    this.signHover = 0;
    this.portalHover = 0;
    this.pandaHover = 0;
    this.pandaPulse = 0;
    this.mouseNorm = { x: 0.5, y: 0.5 };
    this.hotspots = {};
    this.bubbleEl = null;
    this.bubbleTimer = null;
    this.roasts = new RoastSystem();
    this._welcomeTimer = null;
    this._onPointerMove = (e) => {
      this.mouseNorm.x = e.clientX / (window.innerWidth || 1);
      this.mouseNorm.y = e.clientY / (window.innerHeight || 1);
    };
  }

  async init() {
    this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!this.gl) throw new Error('WebGL2 unavailable');
    const gl = this.gl;

    const vs = compile(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || 'Program link error');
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
      'uColor', 'uDepth', 'uTime', 'uParallax', 'uMouse', 'uZoom',
      'uScaleX', 'uScaleY', 'uPortrait', 'uSignHover', 'uPortalHover',
      'uPandaPulse', 'uPandaHover', 'uReducedMotion',
    ];
    names.forEach((n) => { this.uniforms[n] = gl.getUniformLocation(prog, n); });

    const [colorImg, depthImg] = await Promise.all([
      this._loadImage('./public/assets/character/scene01_plate.jpg'),
      this._loadImage('./public/assets/textures/scene01_depth.png'),
    ]);

    this._uploadTex(colorImg, 0);
    this._uploadTex(depthImg, 1);
    gl.uniform1i(this.uniforms.uColor, 0);
    gl.uniform1i(this.uniforms.uDepth, 1);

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
    if (viewAspect < 0.90) {
      return { scaleX: 1, scaleY: 1, vw, vh, portrait: true };
    }
    let scaleX = 1.0;
    let scaleY = 1.0;
    if (viewAspect > IMG_ASPECT) {
      scaleY = IMG_ASPECT / viewAspect;
    } else {
      scaleX = viewAspect / IMG_ASPECT;
    }
    return { scaleX, scaleY, vw, vh, portrait: false };
  }

  _imgUvToScreen(u, v) {
    const { scaleX, scaleY, vw, vh } = this._computeCoverScales();
    const zoom = this.camera ? this.camera.zoom : 1.0;
    const sx = ((u - 0.5) / scaleX) * zoom + 0.5;
    const sy = ((v - 0.5) / scaleY) * zoom + 0.5;
    return { x: sx * vw, y: sy * vh };
  }

  mount() {
    this.canvas.classList.remove('hidden');
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    this.isPortrait = (window.innerWidth / (window.innerHeight || 1)) < 0.90;
    this._buildOverlay();
    this.resize();
    this.camera.resetFocus();
    if (!this.camera.reducedMotion) {
      this.camera.zoom = 1.055;
    }
    if (this._welcomeTimer) clearTimeout(this._welcomeTimer);
    this._welcomeTimer = setTimeout(() => {
      if (this.bubbleEl && this.canvas && !this.canvas.classList.contains('hidden')) {
        if (this.isPortrait) {
          this.roasts.show(this.bubbleEl, 's01_entrance', window.innerWidth * 0.5, window.innerHeight * 0.36, { force: true, duration: 3000 });
        } else {
          const pt = this._imgUvToScreen(0.62, 0.72);
          this.roasts.show(this.bubbleEl, 's01_entrance', pt.x, pt.y, { force: true, duration: 3000 });
        }
      }
    }, 650);
  }

  unmount() {
    this.canvas.classList.add('hidden');
    window.removeEventListener('pointermove', this._onPointerMove);
    this.overlay.innerHTML = '';
    if (this.bubbleTimer) clearTimeout(this.bubbleTimer);
    if (this._welcomeTimer) clearTimeout(this._welcomeTimer);
    this.camera.resetFocus();
  }

  _triggerPanda(clientX, clientY) {
    this.sound.unlockFromGesture();
    this.sound.playPandaBoop();
    this.pandaPulse = 1.0;
    this.camera.focusTo(0.28, 0.40, 1.09, 1800);
    this.sparks.spawnBurst(clientX, clientY, 14, ['#fff6d6', '#ffd452', '#f5d0fe']);
    if (this.isPortrait) {
      this.roasts.show(this.bubbleEl, 's01_panda', window.innerWidth * 0.5, window.innerHeight * 0.36);
    } else {
      const pt = this._imgUvToScreen(0.62, 0.72);
      this.roasts.show(this.bubbleEl, 's01_panda', pt.x, pt.y);
    }
  }

  _buildOverlay() {
    this.overlay.innerHTML = '';
    this.hotspots = {};
    this._signTarget = 0;
    this._portalTarget = 0;
    this._pandaTarget = 0;

    // Exact semantic opening text lock
    const heading = document.createElement('h1');
    heading.className = 'sr-only';
    heading.textContent = 'MISSWISS KIYAAAA KI NHIIIII? 👀';
    this.overlay.appendChild(heading);

    if (this.isPortrait) {
      this._buildPortraitOverlay();
    } else {
      this._buildDesktopOverlay();
    }

    const bubble = document.createElement('div');
    bubble.className = 'panda-bubble';
    bubble.setAttribute('role', 'status');
    this.overlay.appendChild(bubble);
    this.bubbleEl = bubble;
  }

  _buildPortraitOverlay() {
    const wrap = document.createElement('div');
    wrap.className = 's01-mobile-stage';

    // Art-directed painted portrait matte composed directly from Page1.jpg
    const bg = document.createElement('img');
    bg.src = './public/assets/environments/scene01_mobile_bg.jpg';
    bg.alt = '';
    bg.setAttribute('aria-hidden', 'true');
    bg.className = 's01-mobile-bg';
    wrap.appendChild(bg);

    // Top wooden fantasy sign with hanging rope straps (exact text lock)
    const signWrap = document.createElement('div');
    signWrap.className = 's01-mobile-sign-wrap';
    signWrap.innerHTML = `<div class="s01-mobile-ropes" aria-hidden="true"><span></span><span></span></div>`;

    const sign = document.createElement('button');
    sign.type = 'button';
    sign.className = 's01-mobile-sign';
    sign.setAttribute('aria-label', 'MISSWISS KIYAAAA KI NHIIIII? 👀');
    sign.innerHTML = `
      <span class="s01-crown" aria-hidden="true">
        <svg viewBox="0 0 40 24" width="30" height="18" fill="none" stroke="#ffd452" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 19L7 6l7 7 6-9 6 9 7-7 3 13z"/>
        </svg>
      </span>
      <div class="s01-sign-line1">MISSWISS</div>
      <div class="s01-sign-line2">KIYAAAA</div>
      <div class="s01-sign-line3">KI NHIIIII?</div>
      <span class="s01-sign-eyes" aria-hidden="true">👀</span>
    `;
    sign.addEventListener('click', (e) => {
      this.sound.unlockFromGesture();
      this.sound.playChime(659.25, 0.55);
      this.sparks.spawnBurst(e.clientX, e.clientY, 14, ['#fff7dc', '#ffd452', '#f0abfc']);
      this.roasts.show(this.bubbleEl, 's01_sign', window.innerWidth * 0.5, window.innerHeight * 0.36);
    });
    signWrap.appendChild(sign);
    wrap.appendChild(signWrap);

    // Hero panda emerging smoothly from moonlit mist
    const pandaWrap = document.createElement('button');
    pandaWrap.type = 'button';
    pandaWrap.className = 's01-mobile-panda-wrap hotspot';
    pandaWrap.setAttribute('aria-label', 'Interact with the mischievous panda');
    const pandaImg = document.createElement('img');
    pandaImg.src = './public/assets/character/panda_sprite.png';
    pandaImg.alt = 'Mischievous panda wearing purple cap, sunglasses, headphones, and gold chain';
    pandaImg.className = 's01-mobile-panda';
    pandaWrap.appendChild(pandaImg);
    pandaWrap.addEventListener('click', (e) => {
      pandaImg.classList.add('boop');
      setTimeout(() => pandaImg.classList.remove('boop'), 320);
      this._triggerPanda(e.clientX || window.innerWidth * 0.5, e.clientY || window.innerHeight * 0.55);
    });
    wrap.appendChild(pandaWrap);

    // Soft valley mist floor hiding lower crop edge
    const mistFloor = document.createElement('div');
    mistFloor.className = 's01-mobile-mist-floor';
    mistFloor.setAttribute('aria-hidden', 'true');
    wrap.appendChild(mistFloor);

    // Bottom luminous portal CTA
    const cta = document.createElement('button');
    cta.type = 'button';
    cta.className = 's01-mobile-cta';
    cta.setAttribute('aria-label', 'Enter The Moonlit Realm — Scene 2');
    cta.innerHTML = `<span class="s01-mobile-cta-orb" aria-hidden="true">→</span><span>Enter Realm</span>`;
    cta.addEventListener('click', (e) => {
      this.sound.unlockFromGesture();
      this.sparks.spawnBurst(e.clientX || window.innerWidth * 0.5, e.clientY || window.innerHeight * 0.85, 16, ['#fff7dc', '#ffd452', '#e9d5ff']);
      this.roasts.show(this.bubbleEl, 's01_portal', window.innerWidth * 0.5, window.innerHeight * 0.72, { force: true, duration: 1500 });
      this.camera.focusTo(0.5, 0.80, 1.07, 700);
      setTimeout(() => this.onEnterWorld(), 420);
    });
    wrap.appendChild(cta);

    this.overlay.appendChild(wrap);
  }

  _buildDesktopOverlay() {
    // 1. Panda interactive hotspot
    const pandaBtn = document.createElement('button');
    pandaBtn.type = 'button';
    pandaBtn.className = 'hotspot hotspot-panda';
    pandaBtn.setAttribute('aria-label', 'Interact with the mischievous panda');
    pandaBtn.addEventListener('pointerenter', () => { this._pandaTarget = 1; });
    pandaBtn.addEventListener('pointerleave', () => { this._pandaTarget = 0; });
    pandaBtn.addEventListener('click', (e) => {
      const rect = pandaBtn.getBoundingClientRect();
      this._triggerPanda(e.clientX || rect.left + rect.width * 0.6, e.clientY || rect.top + rect.height * 0.45);
    });
    this.overlay.appendChild(pandaBtn);

    // 2. Wooden sign hotspot
    const signBtn = document.createElement('button');
    signBtn.type = 'button';
    signBtn.className = 'hotspot hotspot-sign';
    signBtn.setAttribute('aria-label', 'MISSWISS KIYAAAA KI NHIIIII? 👀');
    signBtn.addEventListener('pointerenter', () => { this._signTarget = 1; });
    signBtn.addEventListener('pointerleave', () => { this._signTarget = 0; });
    signBtn.addEventListener('click', (e) => {
      this.sound.unlockFromGesture();
      this.sound.playChime(659.25, 0.55);
      this.pandaPulse = 0.72;
      this.sparks.spawnBurst(e.clientX, e.clientY, 14, ['#fff6d6', '#ffd452', '#f5d0fe']);
      const pt = this._imgUvToScreen(0.62, 0.72);
      this.roasts.show(this.bubbleEl, 's01_sign', pt.x, pt.y);
    });
    this.overlay.appendChild(signBtn);

    // 3. Dimensional layered concentric SVG portal ring button
    const portalBtn = document.createElement('button');
    portalBtn.type = 'button';
    portalBtn.className = 'hotspot hotspot-portal';
    portalBtn.setAttribute('aria-label', 'Enter The Moonlit Realm — Scene 2');
    portalBtn.innerHTML = `
      <svg class="portal-svg-rings" viewBox="0 0 200 200" aria-hidden="true">
        <circle class="portal-svg-outer" cx="100" cy="100" r="88" fill="none" stroke="rgba(240,72,224,0.82)" stroke-width="2.5" stroke-dasharray="48 22 18 22" stroke-linecap="round" />
        <circle class="portal-svg-mid" cx="100" cy="100" r="76" fill="none" stroke="rgba(200,249,46,0.78)" stroke-width="2" stroke-dasharray="14 14" stroke-linecap="round" />
        <circle cx="100" cy="100" r="64" fill="none" stroke="rgba(255,212,82,0.55)" stroke-width="1.2" />
      </svg>
      <span class="portal-label">Enter Realm</span>
    `;
    portalBtn.addEventListener('pointerenter', () => {
      this._portalTarget = 1;
      this.sound.playChime(783.99, 0.25);
    });
    portalBtn.addEventListener('pointerleave', () => { this._portalTarget = 0; });
    portalBtn.addEventListener('click', () => {
      this.sound.unlockFromGesture();
      const pt = this._imgUvToScreen(0.80, 0.865);
      this.sparks.spawnBurst(pt.x, pt.y, 16, ['#fff6d6', '#ffd452', '#f5d0fe']);
      this.roasts.show(this.bubbleEl, 's01_portal', pt.x - 100, pt.y - 95, { force: true, duration: 1400 });
      this.camera.focusTo(0.80, 0.865, 1.12, 700);
      setTimeout(() => this.onEnterWorld(), 420);
    });
    this.overlay.appendChild(portalBtn);

    this.hotspots = { pandaBtn, signBtn, portalBtn };
    this._positionHotspots();
  }

  _showBubbleScreen(text, xPx, yPx) {
    if (!this.bubbleEl) return;
    this.bubbleEl.textContent = text;
    this.bubbleEl.style.left = `${Math.max(120, Math.min(window.innerWidth - 120, xPx))}px`;
    this.bubbleEl.style.top = `${Math.max(76, yPx)}px`;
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

  _positionHotspots() {
    if (this.isPortrait || !this.hotspots.portalBtn) return;

    const pTL = this._imgUvToScreen(0.06, 0.10);
    const pBR = this._imgUvToScreen(0.46, 0.88);
    Object.assign(this.hotspots.pandaBtn.style, {
      left: `${pTL.x}px`,
      top: `${pTL.y}px`,
      width: `${Math.max(40, pBR.x - pTL.x)}px`,
      height: `${Math.max(40, pBR.y - pTL.y)}px`,
    });

    const sTL = this._imgUvToScreen(0.48, 0.17);
    const sBR = this._imgUvToScreen(0.84, 0.61);
    Object.assign(this.hotspots.signBtn.style, {
      left: `${sTL.x}px`,
      top: `${sTL.y}px`,
      width: `${Math.max(40, sBR.x - sTL.x)}px`,
      height: `${Math.max(40, sBR.y - sTL.y)}px`,
    });

    const center = this._imgUvToScreen(0.80, 0.865);
    const edge = this._imgUvToScreen(0.85, 0.865);
    const diam = Math.max(48, Math.abs(edge.x - center.x) * 1.56);
    Object.assign(this.hotspots.portalBtn.style, {
      left: `${center.x}px`,
      top: `${center.y}px`,
      width: `${diam}px`,
      height: `${diam}px`,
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
    const w = Math.max(1, Math.floor(window.innerWidth * dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr));
    this.canvas.width = w;
    this.canvas.height = h;
    this.gl.viewport(0, 0, w, h);
    this._positionHotspots();
  }

  render(dt, time) {
    if (!this.ready || !this.gl) return;
    const gl = this.gl;

    this.signHover += ((this._signTarget || 0) - this.signHover) * Math.min(1, dt * 8);
    this.portalHover += ((this._portalTarget || 0) - this.portalHover) * Math.min(1, dt * 8);
    this.pandaHover += ((this._pandaTarget || 0) - this.pandaHover) * Math.min(1, dt * 6);
    this.pandaPulse *= Math.exp(-5.5 * dt);

    const { scaleX, scaleY, portrait } = this._computeCoverScales();
    gl.useProgram(this.program);
    gl.uniform1f(this.uniforms.uTime, time);
    gl.uniform2f(this.uniforms.uParallax, this.camera.x, this.camera.y);
    gl.uniform2f(this.uniforms.uMouse, this.mouseNorm.x, this.mouseNorm.y);
    gl.uniform1f(this.uniforms.uZoom, this.camera.zoom);
    gl.uniform1f(this.uniforms.uScaleX, scaleX);
    gl.uniform1f(this.uniforms.uScaleY, scaleY);
    gl.uniform1f(this.uniforms.uPortrait, portrait ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.uSignHover, this.signHover);
    gl.uniform1f(this.uniforms.uPortalHover, this.portalHover);
    gl.uniform1f(this.uniforms.uPandaPulse, this.pandaPulse);
    gl.uniform1f(this.uniforms.uPandaHover, this.pandaHover);
    gl.uniform1f(this.uniforms.uReducedMotion, this.camera.reducedMotion ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
