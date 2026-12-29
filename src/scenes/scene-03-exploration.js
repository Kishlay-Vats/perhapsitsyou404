/**
 * Scene 03 — THE EXPLORATION (Page 03 Portrait Masterpiece Edition)
 * Built directly on the native portrait 852×1846 Page 03 artwork with ZERO baked text.
 *
 * - Full-bleed WebGL2 2.5D depth-parallax rendering on mobile (390×844 / 1080×1920)
 * - Elegant full-height framed portrait stage over blurred moonlit ambient backdrop on desktop (1440×900)
 * - 6-beat K-drama opening camera choreography (establishing -> castle push -> waterfall tilt -> skyship pan -> settle)
 * - Live shader effects: 3 animated waterfalls + mist spray, top + staff lantern flicker,
 *   backpack violet ring pulse, moon halo & rays, skyship engine beacon, flowing golden bridge light,
 *   drifting lavender clouds, Panda breathing sway, and foreground blossom petals
 * - Interactive SKYSHIP, CASTLE, BRIDGE, and PANDA discovery points with rotating Hinglish roasts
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
uniform sampler2D uDepth;
uniform float uTime;
uniform vec2 uParallax;
uniform vec2 uCamPan;
uniform float uCamZoom;
uniform float uScaleX;
uniform float uScaleY;
uniform float uDesktop;
uniform float uSkyshipGlow;
uniform float uCastleGlow;
uniform float uBridgeGlow;
uniform float uPandaPulse;
uniform float uReducedMotion;

vec2 mapUv(vec2 uv) {
  vec2 c = (uv - 0.5) / uCamZoom + uCamPan;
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
  float ym = smoothstep(y0 - 0.015, y0 + 0.02, uv.y) * smoothstep(y1 + 0.025, y1 - 0.02, uv.y);
  float f1 = 0.5 + 0.5 * sin(uv.y * 195.0 - uTime * speed);
  float f2 = 0.5 + 0.5 * sin(uv.y * 96.0 - uTime * (speed * 0.62) + uv.x * 48.0);
  return xm * ym * (0.6 * f1 + 0.4 * f2);
}

void main() {
  float motion = 1.0 - uReducedMotion;
  vec2 baseUv = mapUv(vUv);

  // Determine whether inside the native portrait plate (for desktop ambient side framing)
  float inX = smoothstep(-0.002, 0.015, baseUv.x) * smoothstep(1.002, 0.985, baseUv.x);
  float inY = smoothstep(-0.002, 0.01, baseUv.y) * smoothstep(1.002, 0.99, baseUv.y);
  float inside = uDesktop > 0.5 ? (inX * inY) : 1.0;

  // Multi-tap soft ambient moonlit backdrop for desktop widescreen flanks
  vec3 amb = vec3(0.0);
  if (uDesktop > 0.5 && inside < 0.999) {
    vec2 aUv = clamp(vec2(vUv.x * 0.85 + 0.075, vUv.y * 0.55 + 0.12), 0.01, 0.99);
    float r = 0.028;
    amb += texture(uColor, clamp(aUv + vec2(-r, -r), 0.01, 0.99)).rgb;
    amb += texture(uColor, clamp(aUv + vec2( r, -r), 0.01, 0.99)).rgb;
    amb += texture(uColor, clamp(aUv + vec2(-r,  r), 0.01, 0.99)).rgb;
    amb += texture(uColor, clamp(aUv + vec2( r,  r), 0.01, 0.99)).rgb;
    amb += texture(uColor, aUv).rgb * 2.0;
    amb = (amb / 6.0) * vec3(0.32, 0.24, 0.48);
  }

  // 6-pass depth-parallax occlusion on the portrait plate
  vec2 drift = vec2(sin(uTime * 0.24) * 0.0022, cos(uTime * 0.19) * 0.0014) * motion;
  vec2 pOff = (uParallax * 0.015 + drift) * motion;
  vec2 uv = clamp(baseUv, 0.002, 0.998);
  float d = texture(uDepth, uv).r;
  for (int i = 0; i < 6; i++) {
    uv = clamp(baseUv - pOff * (d - 0.46), 0.002, 0.998);
    d = texture(uDepth, uv).r;
  }

  // Subtle living breathing sway on Panda
  float pandaMask = smoothstep(0.45, 0.18, uv.x) * smoothstep(0.54, 0.62, uv.y) * smoothstep(0.82, 0.74, uv.y);
  uv.y += sin(uTime * 1.4) * 0.0015 * pandaMask * motion;
  vec2 pd = uv - vec2(0.20, 0.68);
  uv -= pd * (uPandaPulse * 0.024) * pandaMask;
  uv = clamp(uv, 0.002, 0.998);

  vec3 col = texture(uColor, uv).rgb;

  // 1. Flowing animation across ALL 3 waterfalls + base mist spray
  float wfCastle = wfBand(uv, 0.66, 0.055, 0.31, 0.42, 10.2);
  float wfLeft   = wfBand(uv, 0.22, 0.068, 0.42, 0.56, 9.4);
  float wfRight  = wfBand(uv, 0.73, 0.068, 0.66, 0.81, 9.0);
  col += vec3(0.62, 0.92, 1.0) * (wfCastle + wfLeft * 0.95 + wfRight * 0.9) * 0.28 * motion;

  float spC = exp(-pow(length((uv - vec2(0.66, 0.41)) * vec2(0.55, 1.0)) * 12.0, 2.0));
  float spL = exp(-pow(length((uv - vec2(0.22, 0.55)) * vec2(0.55, 1.0)) * 10.0, 2.0));
  float spR = exp(-pow(length((uv - vec2(0.73, 0.79)) * vec2(0.55, 1.0)) * 10.0, 2.0));
  col += vec3(0.80, 0.86, 1.0) * (spC + spL + spR) * (0.08 + 0.04 * sin(uTime * 2.8));

  // 2. Warm lantern flame flicker (top hanging + Panda's handheld staff lantern!)
  float flk1 = 0.86 + 0.14 * sin(uTime * 7.2) + 0.07 * sin(uTime * 14.3);
  float flk2 = 0.88 + 0.12 * sin(uTime * 6.4 + 1.3) + 0.06 * sin(uTime * 12.9);
  float lTop = length((uv - vec2(0.185, 0.132)) * vec2(0.55, 1.0));
  float lStf = length((uv - vec2(0.39, 0.665)) * vec2(0.55, 1.0));
  col += vec3(1.0, 0.76, 0.28) * (exp(-lTop * lTop * 80.0) * 0.30 * flk1 + exp(-lStf * lStf * 65.0) * (0.34 + 0.28 * uPandaPulse) * flk2);

  // 3. Panda backpack glowing violet ring pulse
  float bpDist = length((uv - vec2(0.08, 0.682)) * vec2(0.55, 1.0));
  col += vec3(0.82, 0.38, 1.0) * exp(-bpDist * bpDist * 140.0) * (0.18 + 0.14 * sin(uTime * 2.6));

  // 4. Full moon luminous halo + diagonal moonlight rays + castle window twinkle
  vec2 mVec = (uv - vec2(0.81, 0.14)) * vec2(0.52, 1.0);
  float mDist = length(mVec);
  float mAng = atan(mVec.y, mVec.x);
  float rays = pow(max(0.0, sin(mAng * 9.0 + uTime * 0.18)), 7.0) * exp(-mDist * 2.2);
  col += vec3(0.76, 0.68, 1.0) * (exp(-mDist * mDist * 18.0) * 0.18 + rays * 0.14 * motion);

  float cDist = length((uv - vec2(0.755, 0.265)) * vec2(0.55, 1.0));
  col += vec3(1.0, 0.86, 0.42) * exp(-cDist * cDist * 30.0) * (0.06 + 0.34 * uCastleGlow + 0.04 * sin(uTime * 2.4));

  // 5. Floating golden skyship engine pulse + interactive highlight
  float sDist = length((uv - vec2(0.22, 0.245)) * vec2(0.55, 1.0));
  col += vec3(1.0, 0.84, 0.36) * exp(-sDist * sDist * 42.0) * (0.10 + 0.36 * uSkyshipGlow + 0.07 * sin(uTime * 3.8));

  // 6. Flowing golden light pulse across the grand stone arched bridge
  float brMask = smoothstep(0.28, 0.36, uv.x) * smoothstep(1.0, 0.90, uv.x) * smoothstep(0.43, 0.465, uv.y) * smoothstep(0.54, 0.495, uv.y);
  float brFlow = 0.5 + 0.5 * sin(uv.x * 26.0 - uTime * 4.4);
  col += vec3(1.0, 0.82, 0.38) * brMask * brFlow * (0.12 + 0.36 * uBridgeGlow) * motion;

  // 7. Drifting lavender clouds between islands
  float cn = noise(vec2(uv.x * 3.2 - uTime * 0.055, uv.y * 5.2));
  float cb = smoothstep(0.32, 0.48, uv.y) * smoothstep(0.66, 0.52, uv.y);
  col = mix(col, col + vec3(0.42, 0.28, 0.78) * 0.30, cn * cb * 0.36 * motion);

  // Subtle vignette keeping rich colors luminous
  float vig = smoothstep(1.05, 0.38, length((vUv - 0.5) * vec2(1.08, 1.0)));
  col *= mix(0.88, 1.03, vig);
  fragColor = vec4(mix(amb, col, inside), 1.0);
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

const ROASTS = {
  skyship: [
    'Chandani, ticket le lo… free mein cloud ride nahi milegi! 😂',
    'First-class drama seat window ke paas book kar doon? 🎈',
  ],
  castle: [
    'Madam, nazar toh kamaal ki hai! Itna bada castle bas drama ke liye? 🏰',
    'Royal entry ho gayi, ab guard ko salute mat karwana! 😎',
  ],
  bridge: [
    'Aaram se chalna, CID style observation mein gir mat jaana! 🌉',
    'Bridge pe selfie nahi, seedha aage dekho madam! ✨',
  ],
  panda: [
    'Chalo Chandani, lantern pakad liya hai… ab kingdom ghoomte hain! ✨',
    'Backpack mein snacks nahi hain, sirf attitude aur jokes hain! 😂',
  ],
};

export class Scene03Exploration {
  constructor({ overlay, camera, sound, sparks, perf, onNavigate }) {
    this.overlay = overlay;
    this.camera = camera;
    this.sound = sound;
    this.sparks = sparks;
    this.perf = perf;
    this.onNavigate = onNavigate;

    this.canvas = document.createElement('canvas');
    this.canvas.id = 'scene03-explore-canvas';
    this.canvas.className = 'stage-canvas hidden';
    this.canvas.setAttribute('aria-hidden', 'true');
    const stage = document.getElementById('stage');
    stage.insertBefore(this.canvas, stage.querySelector('#fx-canvas'));

    this.gl = null;
    this.program = null;
    this.uniforms = {};
    this.ready = false;
    this._mounted = false;

    // Choreographed camera state
    this.camPanX = 0;
    this.camPanY = 0;
    this.camZoom = 1.0;
    this.targetPanX = 0;
    this.targetPanY = 0;
    this.targetZoom = 1.0;
    this._userInteracted = false;
    this._timers = [];

    // Landmark glow states
    this.skyshipGlow = 0;
    this.castleGlow = 0;
    this.bridgeGlow = 0;
    this.pandaPulse = 0;
    this._skyTarget = 0;
    this._casTarget = 0;
    this._brTarget = 0;
    this._roastIdx = {};
    this._discovered = new Set();
    this.hotspots = {};
    this.bubbleEl = null;
    this._bubbleTimer = null;
    this.petals = [];
    for (let i = 0; i < 16; i++) {
      this.petals.push({ x: Math.random() * 100, delay: -(Math.random() * 12), dur: 9 + Math.random() * 7, size: 7 + Math.random() * 6 });
    }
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
      throw new Error(gl.getProgramInfoLog(prog) || 'Scene 03 link error');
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
      'uColor', 'uDepth', 'uTime', 'uParallax', 'uCamPan', 'uCamZoom',
      'uScaleX', 'uScaleY', 'uDesktop', 'uSkyshipGlow', 'uCastleGlow',
      'uBridgeGlow', 'uPandaPulse', 'uReducedMotion',
    ].forEach((n) => { this.uniforms[n] = gl.getUniformLocation(prog, n); });

    const [cImg, dImg] = await Promise.all([
      this._load('./public/assets/environments/page03_plate.jpg'),
      this._load('./public/assets/textures/page03_depth.png'),
    ]);
    this._upload(cImg, 0);
    this._upload(dImg, 1);
    gl.uniform1i(this.uniforms.uColor, 0);
    gl.uniform1i(this.uniforms.uDepth, 1);
    this.ready = true;
    this.resize();
  }

  _load(src) {
    return new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error(`Failed to load ${src}`));
      i.src = src;
    });
  }

  _upload(img, unit) {
    const gl = this.gl;
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  }

  _computeScales() {
    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    const va = vw / vh;
    const isDesktop = va >= 0.90;
    if (isDesktop) {
      // Fit full portrait height cleanly centered over moonlit ambient flanks
      return { scaleX: va / PLATE_ASPECT, scaleY: 1.0, desktop: true, vw, vh };
    }
    // Portrait mobile: full-bleed edge-to-edge fill matching 852×1846 (~9:19.5)
    if (va > PLATE_ASPECT) {
      return { scaleX: 1.0, scaleY: PLATE_ASPECT / va, desktop: false, vw, vh };
    }
    return { scaleX: va / PLATE_ASPECT, scaleY: 1.0, desktop: false, vw, vh };
  }

  _uvToScreen(u, v) {
    const { scaleX, scaleY, vw, vh } = this._computeScales();
    return {
      x: (((u - 0.5) / scaleX - this.camPanX) * this.camZoom + 0.5) * vw,
      y: (((v - 0.5) / scaleY - this.camPanY) * this.camZoom + 0.5) * vh,
    };
  }

  _pickRoast(key) {
    const list = ROASTS[key] || [];
    const idx = this._roastIdx[key] || 0;
    this._roastIdx[key] = (idx + 1) % list.length;
    return list[idx] || '';
  }

  _showBubble(text, xPx, yPx, ms = 3000) {
    if (!this.bubbleEl) return;
    const padX = Math.min(142, window.innerWidth * 0.36);
    const cx = Math.max(padX, Math.min(window.innerWidth - padX, xPx));
    const cy = Math.max(76, Math.min(window.innerHeight - 170, yPx));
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

  _focusLandmark(u, v, zoom, holdMs = 1900) {
    if (this.camera.reducedMotion) return;
    const { scaleX, scaleY } = this._computeScales();
    // Clamp pan strictly inside zoom headroom so WebGL never hits CLAMP_TO_EDGE smear
    const maxPan = Math.max(0, (zoom - 1.0) / (2.0 * zoom) - 0.004);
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

  _runOpeningChoreography() {
    if (this.camera.reducedMotion) return;
    const run = (panX, panY, zoom, delay) => {
      this._later(() => {
        if (!this._mounted || this._userInteracted) return;
        const maxPan = Math.max(0, (zoom - 1.0) / (2.0 * zoom) - 0.004);
        this.targetPanX = Math.max(-maxPan, Math.min(maxPan, panX));
        this.targetPanY = Math.max(-maxPan, Math.min(maxPan, panY));
        this.targetZoom = zoom;
      }, delay);
    };
    // 1. Wide establishing view
    this.camPanX = 0; this.camPanY = 0; this.camZoom = 1.0;
    this.targetPanX = 0; this.targetPanY = 0; this.targetZoom = 1.0;
    // 2. Slow dolly push toward the floating castle
    run(0.05, -0.10, 1.12, 450);
    // 3. Subtle tilt to reveal waterfalls & stone arched bridge
    run(0.03, -0.02, 1.09, 2200);
    // 4. Controlled pan across to the floating golden skyship
    run(-0.07, -0.10, 1.12, 3900);
    // 5. Settle gracefully into full composition with Panda welcoming
    run(0.0, 0.0, 1.0, 5600);
  }

  mount() {
    this._mounted = true;
    this._userInteracted = false;
    this._discovered.clear();
    this.canvas.classList.remove('hidden');
    this._buildOverlay();
    this.resize();
    this._runOpeningChoreography();
  }

  unmount() {
    this._mounted = false;
    this._clearTimers();
    this.canvas.classList.add('hidden');
    this.overlay.innerHTML = '';
    if (this._bubbleTimer) clearTimeout(this._bubbleTimer);
  }

  _buildOverlay() {
    this.overlay.innerHTML = '';

    // Minimal chapter badge + discovery counter
    const badge = document.createElement('div');
    badge.className = 'p3-badge';
    badge.innerHTML = `<span class="p3-dot"></span><span>03 · THE EXPLORATION</span><span class="p3-count" id="p3-count">0/3</span>`;
    this.overlay.appendChild(badge);
    this.countEl = badge.querySelector('#p3-count');

    // Drifting pink cherry-blossom petals
    if (!this.camera.reducedMotion) {
      const pLayer = document.createElement('div');
      pLayer.className = 's02-petal-layer';
      pLayer.setAttribute('aria-hidden', 'true');
      this.petals.forEach((pt) => {
        const el = document.createElement('span');
        el.className = 's02-petal';
        el.style.left = `${pt.x}%`;
        el.style.width = `${pt.size}px`;
        el.style.height = `${pt.size * 0.62}px`;
        el.style.animationDuration = `${pt.dur}s`;
        el.style.animationDelay = `${pt.delay}s`;
        pLayer.appendChild(el);
      });
      this.overlay.appendChild(pLayer);
    }

    const makeSpot = (id, label, u, v, hoverKey, focusZoom) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'p3-spot';
      b.setAttribute('aria-label', `Explore ${label}`);
      b.innerHTML = `<span class="p3-spot-dot"></span><span>${label}</span>`;
      b.addEventListener('pointerenter', () => { this[hoverKey] = 1; });
      b.addEventListener('pointerleave', () => { this[hoverKey] = 0; });
      b.addEventListener('click', (e) => {
        this._userInteracted = true;
        this._discovered.add(id);
        b.classList.add('found');
        if (this.countEl) this.countEl.textContent = `${this._discovered.size}/3`;
        this[hoverKey] = 1;
        this._later(() => { this[hoverKey] = 0; }, 1650);
        this.sound.unlockFromGesture();
        this.sound.playChime(id === 'castle' ? 659.25 : id === 'skyship' ? 783.99 : 587.33, 0.55);
        this._focusLandmark(u, v, focusZoom, 1900);
        const pt = this._uvToScreen(u, v);
        this.sparks.spawnBurst(e.clientX || pt.x, e.clientY || pt.y, 14, ['#fff6d6', '#ffd452', '#f5d0fe']);
        this._showBubble(this._pickRoast(id), pt.x, pt.y + 46);
      });
      this.overlay.appendChild(b);
      return { el: b, u, v };
    };

    // Exact landmark positions on page03_plate.jpg
    this.hotspots.skyship = makeSpot('skyship', 'SKYSHIP', 0.25, 0.30, '_skyTarget', 1.12);
    this.hotspots.castle = makeSpot('castle', 'CASTLE', 0.74, 0.29, '_casTarget', 1.13);
    this.hotspots.bridge = makeSpot('bridge', 'BRIDGE', 0.66, 0.49, '_brTarget', 1.10);

    // Panda interactive hotspot holding lantern staff
    const pandaBtn = document.createElement('button');
    pandaBtn.type = 'button';
    pandaBtn.className = 'hotspot p3-panda-hotspot';
    pandaBtn.setAttribute('aria-label', 'Interact with Panda');
    pandaBtn.addEventListener('click', (e) => {
      this._userInteracted = true;
      this.pandaPulse = 1.0;
      this.sound.unlockFromGesture();
      this.sound.playPandaBoop();
      const pt = this._uvToScreen(0.24, 0.66);
      this.sparks.spawnBurst(e.clientX || pt.x, e.clientY || pt.y, 14, ['#fff6d6', '#ffd452', '#f5d0fe']);
      this._showBubble(this._pickRoast('panda'), pt.x + 70, pt.y - 68);
    });
    this.overlay.appendChild(pandaBtn);
    this.hotspots.panda = { el: pandaBtn };

    // Navigation row preserving project controls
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
    next.textContent = 'EXPLORE REALM →';
    next.addEventListener('click', () => this.onNavigate(3));

    row.appendChild(back);
    row.appendChild(next);
    this.overlay.appendChild(row);

    const bubble = document.createElement('div');
    bubble.className = 'panda-bubble';
    bubble.setAttribute('role', 'status');
    this.overlay.appendChild(bubble);
    this.bubbleEl = bubble;

    this._positionHotspots();
  }

  _positionHotspots() {
    if (!this.hotspots.skyship) return;
    ['skyship', 'castle', 'bridge'].forEach((k) => {
      const h = this.hotspots[k];
      const pt = this._uvToScreen(h.u, h.v);
      h.el.style.left = `${pt.x}px`;
      h.el.style.top = `${pt.y}px`;
    });
    if (this.hotspots.panda) {
      const tl = this._uvToScreen(0.02, 0.56);
      const br = this._uvToScreen(0.43, 0.79);
      Object.assign(this.hotspots.panda.el.style, {
        left: `${tl.x}px`, top: `${tl.y}px`,
        width: `${Math.max(40, br.x - tl.x)}px`, height: `${Math.max(40, br.y - tl.y)}px`,
      });
    }
  }

  resize() {
    if (!this.gl) return;
    const dpr = this.perf ? this.perf.dpr : Math.min(window.devicePixelRatio || 1, 1.75);
    this.canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    this.canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this._positionHotspots();
  }

  render(dt, time) {
    if (!this.ready || !this.gl || !this._mounted) return;
    const gl = this.gl;

    // Smooth cinematic camera interpolation
    const ease = this.camera.reducedMotion ? 1.0 : Math.min(1, dt * 1.9);
    this.camPanX += (this.targetPanX - this.camPanX) * ease;
    this.camPanY += (this.targetPanY - this.camPanY) * ease;
    this.camZoom += (this.targetZoom - this.camZoom) * ease;

    this.skyshipGlow += ((this._skyTarget || 0) - this.skyshipGlow) * Math.min(1, dt * 5);
    this.castleGlow += ((this._casTarget || 0) - this.castleGlow) * Math.min(1, dt * 5);
    this.bridgeGlow += ((this._brTarget || 0) - this.bridgeGlow) * Math.min(1, dt * 5);
    this.pandaPulse *= Math.exp(-5.0 * dt);

    // Clamp pan strictly inside zoom headroom so CLAMP_TO_EDGE never smears
    const lim = Math.max(0.0, (this.camZoom - 1.0) / (2.0 * this.camZoom) - 0.012);
    this.camPanX = Math.max(-lim, Math.min(lim, this.camPanX));
    this.camPanY = Math.max(-lim, Math.min(lim, this.camPanY));

    const { scaleX, scaleY, desktop } = this._computeScales();
    gl.useProgram(this.program);
    gl.uniform1f(this.uniforms.uTime, time);
    gl.uniform2f(this.uniforms.uParallax, this.camera.x, this.camera.y);
    gl.uniform2f(this.uniforms.uCamPan, this.camPanX, this.camPanY);
    gl.uniform1f(this.uniforms.uCamZoom, this.camZoom);
    gl.uniform1f(this.uniforms.uScaleX, scaleX);
    gl.uniform1f(this.uniforms.uScaleY, scaleY);
    gl.uniform1f(this.uniforms.uDesktop, desktop ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.uSkyshipGlow, this.skyshipGlow);
    gl.uniform1f(this.uniforms.uCastleGlow, this.castleGlow);
    gl.uniform1f(this.uniforms.uBridgeGlow, this.bridgeGlow);
    gl.uniform1f(this.uniforms.uPandaPulse, this.pandaPulse);
    gl.uniform1f(this.uniforms.uReducedMotion, this.camera.reducedMotion ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this._positionHotspots();
  }
}
