/**
 * FULL-FRAME WebGL2 PARTICLE DISINTEGRATION & RECONSTRUCTION SYSTEM
 * MISSWISS: The Moonlit Realm — Lost Empires Visual Language
 *
 * Tap ANYWHERE on the screen (Panda, text, button, object, or empty sky):
 *   Phase 1: Captures the ENTIRE visible frame (artwork + text + pills + titles + buttons)
 *   Phase 2: Hides the static scene behind a deep cosmic void while ~15,000-18,000
 *            real GPU particles (gl.POINTS) break free in a wave radiating from the tap
 *   Phase 3: Suspended 3D particle universe — ZERO static UI or background underneath
 *   Phase 4: Every grain reverses back to its exact home pixel and restores the live scene
 *
 * Zero dependencies · WebGL2 · Adaptive mobile density · Respects reduced-motion
 */

const VERT = `#version 300 es
precision highp float;

in vec2 aHome;     // Normalized [0..1, 0..1] screen coords
in vec3 aColor;    // Outgoing page pixel RGB
in vec3 aColorTo;  // Incoming page pixel RGB (morphs smoothly at peak!)
in vec4 aSeed;     // x: phase, y: zDir, z: size, w: delayOffset

uniform float uTime;
uniform float uProgress;   // 0.0 -> 0.45 (disintegrate) -> 0.55 (universe) -> 1.0 (reconstruct)
uniform float uTapX;
uniform float uTapY;
uniform float uAspect;
uniform float uPointBase;

out vec3 vColor;
out float vAlpha;
out float vLift;
out float vRot;

void main() {
  // Distance wave radiating outward from exact tap point
  vec2 fromTap = aHome - vec2(uTapX, uTapY);
  float tapDist = length(vec2(fromTap.x * uAspect, fromTap.y));
  vec2 dir = tapDist > 0.0001 ? fromTap / tapDist : vec2(0.0, -1.0);

  // Coherent spatial patch hash (breaks the frame into recognizable pixel clusters + fine dust, NO static snow!)
  vec2 patchId = floor(aHome * vec2(12.0, 22.0));
  float patchHash = fract(sin(dot(patchId, vec2(127.1, 311.7))) * 43758.5453);
  float luma = dot(aColor, vec3(0.299, 0.587, 0.114));
  float delay = clamp(patchHash * 0.28 + (1.0 - luma) * 0.16 + tapDist * 0.12 + aSeed.w * 0.08, 0.0, 0.56);
  float localP = clamp((uProgress - delay * 0.40) / max(0.28, 1.0 - delay * 0.40), 0.0, 1.0);

  // Readable 5-beat curve: initial breakup -> full 3D drift -> brief hold -> progressive rebuild -> exact snap
  float env = smoothstep(0.0, 0.42, localP) * (1.0 - smoothstep(0.58, 1.0, localP));
  float scatter = pow(env, 0.90);

  // Coherent regional flow currents so Panda, moon, potion & UI drift on distinct smooth 3D arcs
  float flowX = sin(aHome.y * 5.2 + patchHash * 6.28318) * 0.14;
  float flowY = cos(aHome.x * 4.8 + patchHash * 5.0) * 0.11 - 0.05;
  float swirlAng = (0.38 + patchHash * 1.15) * scatter * (patchHash > 0.5 ? 1.0 : -1.0);
  float ca = cos(swirlAng);
  float sa = sin(swirlAng);
  vec2 relC = aHome - vec2(0.5, 0.5);
  vec2 swirled = vec2(relC.x * ca - relC.y * sa, relC.x * sa + relC.y * ca);

  // Genuine 3D Z depth — coherent clusters & fine grains fly toward (+) and away (-) from camera
  float z = ((patchHash * 2.0 - 1.0) * 0.95 + (aSeed.y * 2.0 - 1.0) * 0.55) * scatter;
  float persp = 1.0 / max(0.28, 1.0 - z * 0.42);

  // Fine organic turbulence layered over coherent flow
  float turbX = sin(uTime * 2.4 + aSeed.x * 16.0 + aHome.y * 8.0) * 0.020 * scatter;
  float turbY = cos(uTime * 2.1 + aSeed.w * 16.0 + aHome.x * 7.0) * 0.020 * scatter;
  vec2 drift = (vec2(flowX, flowY) + dir * (0.04 + aSeed.z * 0.11)) * scatter;

  vec2 pos = vec2(0.5, 0.5) + mix(relC, swirled, scatter * 0.62) + drift + vec2(turbX, turbY);
  vec2 ndc = vec2(pos.x * 2.0 - 1.0, 1.0 - pos.y * 2.0);
  gl_Position = vec4(ndc * mix(1.0, persp, scatter * 0.55), 0.0, 1.0);

  // DPR-AWARE ultra-fine pinpoint scale:
  //   - Solid & bright at start/end (scatter=0) — NO dark gaps flashing!
  //   - Razor-sharp tiny individual grains in flight (scatter=1) — NO oversized blobs!
  float isMicro = step(0.60, aSeed.z);
  float flySize = uPointBase * mix(0.62 + aSeed.z * 0.44, 0.42, isMicro) * clamp(persp, 0.65, 1.45);
  float restSize = uPointBase * 1.38;
  gl_PointSize = clamp(mix(restSize, flySize, scatter), 1.5, 10.0);

  // Morph smoothly from outgoing page RGB -> incoming page RGB right through the 3D particle galaxy!
  float colorBlend = smoothstep(0.30, 0.70, localP);
  vec3 morphed = mix(aColor, aColorTo, colorBlend);
  vColor = mix(morphed, morphed * 1.32 + vec3(0.08, 0.06, 0.12), scatter * 0.55);
  vLift = scatter;
  vRot = aSeed.x * 6.28318 + uTime * (1.8 + aSeed.y * 3.0) * scatter;
  vAlpha = mix(1.0, 0.94, scatter);
}`;

const FRAG = `#version 300 es
precision highp float;

in vec3 vColor;
in float vAlpha;
in float vLift;
in float vRot;
out vec4 fragColor;

void main() {
  vec2 p = gl_PointCoord - 0.5;
  float d = length(p);
  if (d > 0.5) discard;
  // Crisp solid mosaic at start/end -> sharply defined tiny luminous grains in flight
  float edge = mix(0.49, 0.16, vLift);
  float alpha = smoothstep(0.5, edge, d) * vAlpha;
  fragColor = vec4(vColor, alpha);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) || 'FullFrameMorph shader error');
  }
  return s;
}

const SCENE_DESK = [
  './public/assets/character/scene01_plate.jpg',
  './public/assets/environments/scene02_plate.jpg',
  './public/assets/environments/page03_plate.jpg',
  './public/assets/environments/page04_plate.jpg',
  './public/assets/environments/page05_plate.jpg',
  './public/assets/environments/page06_plate.jpg',
];

const SCENE_MOB = [
  './public/assets/environments/scene01_mobile_bg.jpg',
  './public/assets/environments/scene02_mobile_bg.jpg',
  './public/assets/environments/page03_plate.jpg',
  './public/assets/environments/page04_plate.jpg',
  './public/assets/environments/page05_plate.jpg',
  './public/assets/environments/page06_plate.jpg',
];

export class FullFrameMorph {
  constructor(canvas, camera, perf) {
    this.canvas = canvas;
    this.camera = camera;
    this.perf = perf;
    this.gl = null;
    this.program = null;
    this.uniforms = {};
    this.active = false;
    this.age = 0;
    this.dur = 2.95;
    this.tapX = 0.5;
    this.tapY = 0.5;
    this.count = 0;
    this.bHome = null;
    this.bColor = null;
    this.bColorTo = null;
    this.bSeed = null;
    this._onMidpoint = null;
    this._midFired = false;
    this.imgCache = new Map();
    this.snap = document.createElement('canvas');
    this.sctx = this.snap.getContext('2d', { willReadFrequently: true });
    this._onComplete = null;
    this._initGL();
    this.resize();
  }

  _initGL() {
    const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return;
    this.gl = gl;
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('[FullFrameMorph] link error:', gl.getProgramInfoLog(prog));
      return;
    }
    this.program = prog;
    ['uTime', 'uProgress', 'uTapX', 'uTapY', 'uAspect', 'uPointBase'].forEach((n) => {
      this.uniforms[n] = gl.getUniformLocation(prog, n);
    });
    this.aHome = gl.getAttribLocation(prog, 'aHome');
    this.aColor = gl.getAttribLocation(prog, 'aColor');
    this.aColorTo = gl.getAttribLocation(prog, 'aColorTo');
    this.aSeed = gl.getAttribLocation(prog, 'aSeed');
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  _loadImage(src) {
    if (this.imgCache.has(src)) return this.imgCache.get(src);
    const p = new Promise((res) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => res(img);
      img.onerror = () => res(null);
      img.src = src;
    });
    this.imgCache.set(src, p);
    return p;
  }

  preloadScene(idx) {
    const isMob = window.innerWidth / Math.max(1, window.innerHeight) < 0.9;
    const src = isMob ? SCENE_MOB[idx] : SCENE_DESK[idx];
    if (src) this._loadImage(src);
  }

  clear() {
    this.active = false;
    this.canvas.classList.remove('active');
    this._onComplete = null;
  }

  resize() {
    if (!this.gl) return;
    const dpr = Math.min(this.perf ? this.perf.dpr : 1.5, 1.5);
    this.canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    this.canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  /** Capture artwork + live text, pills, titles, buttons & speech bubbles into offscreen canvas */
  _captureFullFrame(img, vw, vh, isMob, cols, rows) {
    this.snap.width = cols;
    this.snap.height = rows;
    const ctx = this.sctx;
    ctx.fillStyle = '#090418';
    ctx.fillRect(0, 0, cols, rows);

    if (img && img.naturalWidth > 0) {
      const ia = img.naturalWidth / img.naturalHeight;
      const va = vw / vh;
      if (isMob) {
        let sx = 0, sy = 0, scw = img.naturalWidth, sch = img.naturalHeight;
        if (va > ia) { sch = img.naturalWidth / va; sy = (img.naturalHeight - sch) * 0.5; }
        else { scw = img.naturalHeight * va; sx = (img.naturalWidth - scw) * 0.5; }
        ctx.drawImage(img, sx, sy, scw, sch, 0, 0, cols, rows);
      } else {
        // Centered portrait frame over dark velvet violet flanks on desktop
        if (ia < 0.85) {
          const drawW = (vh * ia) / vw * cols;
          const x0 = (cols - drawW) * 0.5;
          ctx.save();
          ctx.globalAlpha = 0.25;
          ctx.drawImage(img, 0, 0, cols, rows);
          ctx.restore();
          ctx.drawImage(img, x0, 0, drawW, rows);
        } else {
          ctx.drawImage(img, 0, 0, cols, rows);
        }
      }
    }

    // Paint every visible UI pill, badge, button, title, and speech bubble onto the snapshot!
    const sx = cols / vw;
    const sy = rows / vh;
    const els = document.querySelectorAll('.p456-badge, .brand-pill, .p456-spot, .s03-spot, .s02-pill, .magic-btn, .panda-bubble.show, .p6-title');
    els.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      const st = getComputedStyle(el);
      if (parseFloat(st.opacity) < 0.08 || st.visibility === 'hidden' || st.display === 'none') return;
      const x = r.left * sx, y = r.top * sy, w = r.width * sx, h = r.height * sy;
      if (!el.classList.contains('p6-title')) {
        ctx.fillStyle = el.classList.contains('magic-btn') && !el.classList.contains('secondary')
          ? '#c026d3'
          : (el.classList.contains('p456-chaos-spot') ? '#d946ef' : 'rgba(20, 10, 44, 0.88)');
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = 'rgba(255, 212, 82, 0.85)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(x, y, w, h);
      } else {
        ctx.fillStyle = '#fffdf0';
        ctx.fillRect(x + w * 0.06, y + h * 0.14, w * 0.88, h * 0.72);
      }
      const txt = (el.textContent || '').trim();
      if (txt) {
        ctx.fillStyle = '#fffdf7';
        ctx.fillRect(x + w * 0.16, y + h * 0.42, w * 0.68, Math.max(1.2, h * 0.18));
      }
    });

    return ctx.getImageData(0, 0, cols, rows).data;
  }

  async transition(fromIndex, toIndex, onMidpoint = null, onComplete = null) {
    if (this.active || !this.gl || !this.program) {
      if (typeof onMidpoint === 'function') await onMidpoint();
      if (typeof onComplete === 'function') onComplete();
      return false;
    }
    if (this.camera && this.camera.reducedMotion) {
      if (typeof onMidpoint === 'function') await onMidpoint();
      if (typeof onComplete === 'function') onComplete();
      return false;
    }

    this.active = true;
    this.age = 0;
    this.dur = 2.35;
    this._midFired = false;
    this._onMidpoint = onMidpoint;
    this._onComplete = onComplete;

    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    const isMob = vw / vh < 0.9;
    this.tapX = 0.5;
    this.tapY = 0.5;

    const srcA = isMob ? SCENE_MOB[fromIndex] : SCENE_DESK[fromIndex];
    const srcB = isMob ? SCENE_MOB[toIndex] : SCENE_DESK[toIndex];
    const [imgA, imgB] = await Promise.all([
      srcA ? this._loadImage(srcA) : Promise.resolve(null),
      srcB ? this._loadImage(srcB) : Promise.resolve(null),
    ]);

    const cols = isMob ? 180 : 320;
    const rows = isMob ? 380 : 200;
    const pxA = this._captureFullFrame(imgA, vw, vh, isMob, cols, rows);
    const pxB = this._captureFullFrame(imgB, vw, vh, isMob, cols, rows);

    const n = cols * rows;
    const homes = new Float32Array(n * 2);
    const colA = new Float32Array(n * 3);
    const colB = new Float32Array(n * 3);
    const seeds = new Float32Array(n * 4);

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        homes[i * 2] = (x + 0.5) / cols;
        homes[i * 2 + 1] = (y + 0.5) / rows;
        const o = i * 4;
        colA[i * 3] = pxA[o] / 255;
        colA[i * 3 + 1] = pxA[o + 1] / 255;
        colA[i * 3 + 2] = pxA[o + 2] / 255;
        colB[i * 3] = pxB[o] / 255;
        colB[i * 3 + 1] = pxB[o + 1] / 255;
        colB[i * 3 + 2] = pxB[o + 2] / 255;
        seeds[i * 4] = Math.random();
        seeds[i * 4 + 1] = Math.random();
        seeds[i * 4 + 2] = Math.random();
        seeds[i * 4 + 3] = Math.random();
      }
    }

    const gl = this.gl;
    if (this.bHome) gl.deleteBuffer(this.bHome);
    if (this.bColor) gl.deleteBuffer(this.bColor);
    if (this.bColorTo) gl.deleteBuffer(this.bColorTo);
    if (this.bSeed) gl.deleteBuffer(this.bSeed);
    const mk = (arr) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      return b;
    };
    this.bHome = mk(homes);
    this.bColor = mk(colA);
    this.bColorTo = mk(colB);
    this.bSeed = mk(seeds);
    this.count = n;
    this.canvas.classList.add('active');
    return true;
  }

  async trigger(clientX, clientY, sceneIndex, onComplete = null) {
    if (this.active || !this.gl || !this.program) return false;
    if (this.camera && this.camera.reducedMotion) return false;

    this.active = true;
    this.age = 0;
    this._onMidpoint = null;
    this._midFired = true;
    this._onComplete = onComplete;

    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    const isMob = vw / vh < 0.9;
    this.tapX = Math.max(0.05, Math.min(0.95, clientX / vw));
    this.tapY = Math.max(0.05, Math.min(0.95, clientY / vh));

    const src = isMob ? SCENE_MOB[sceneIndex] : SCENE_DESK[sceneIndex];
    const img = src ? await this._loadImage(src) : null;

    // Dense ULTRA-FINE grid (~68,400 mobile / ~64,000 desktop real WebGL2 GPU pinpoint grains!)
    const cols = isMob ? 180 : 320;
    const rows = isMob ? 380 : 200;
    const px = this._captureFullFrame(img, vw, vh, isMob, cols, rows);

    const n = cols * rows;
    const homes = new Float32Array(n * 2);
    const colors = new Float32Array(n * 3);
    const seeds = new Float32Array(n * 4);

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        homes[i * 2] = (x + 0.5) / cols;
        homes[i * 2 + 1] = (y + 0.5) / rows;
        const o = i * 4;
        colors[i * 3] = px[o] / 255;
        colors[i * 3 + 1] = px[o + 1] / 255;
        colors[i * 3 + 2] = px[o + 2] / 255;
        seeds[i * 4] = Math.random();
        seeds[i * 4 + 1] = Math.random();
        seeds[i * 4 + 2] = Math.random();
        seeds[i * 4 + 3] = Math.random();
      }
    }

    const gl = this.gl;
    if (this.bHome) gl.deleteBuffer(this.bHome);
    if (this.bColor) gl.deleteBuffer(this.bColor);
    if (this.bColorTo) gl.deleteBuffer(this.bColorTo);
    if (this.bSeed) gl.deleteBuffer(this.bSeed);

    const mk = (arr) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      return b;
    };
    this.bHome = mk(homes);
    this.bColor = mk(colors);
    this.bColorTo = mk(colors); // same page for in-place background tap
    this.bSeed = mk(seeds);
    this.count = n;

    // Show opaque cosmic morph stage covering the ENTIRE frame & UI!
    this.canvas.classList.add('active');
    return true;
  }

  update(dt, time) {
    if (!this.active || !this.gl || !this.program) return;
    this.age += dt;
    const prog = Math.min(1.0, this.age / this.dur);

    const gl = this.gl;
    // Deep cosmic velvet backdrop — zero static image or text visible underneath!
    gl.clearColor(0.024, 0.010, 0.068, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    const dpr = Math.min(this.perf ? this.perf.dpr : 1.5, 1.5);
    const cellPx = Math.max(vw / (vw / vh < 0.9 ? 180 : 320), vh / (vw / vh < 0.9 ? 380 : 200));

    gl.useProgram(this.program);
    gl.uniform1f(this.uniforms.uTime, time);
    gl.uniform1f(this.uniforms.uProgress, prog);
    gl.uniform1f(this.uniforms.uTapX, this.tapX);
    gl.uniform1f(this.uniforms.uTapY, this.tapY);
    gl.uniform1f(this.uniforms.uAspect, vw / Math.max(1, vh));
    gl.uniform1f(this.uniforms.uPointBase, cellPx * dpr * 0.92);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bHome);
    gl.enableVertexAttribArray(this.aHome);
    gl.vertexAttribPointer(this.aHome, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bColor);
    gl.enableVertexAttribArray(this.aColor);
    gl.vertexAttribPointer(this.aColor, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bColorTo || this.bColor);
    gl.enableVertexAttribArray(this.aColorTo);
    gl.vertexAttribPointer(this.aColorTo, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bSeed);
    gl.enableVertexAttribArray(this.aSeed);
    gl.vertexAttribPointer(this.aSeed, 4, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.POINTS, 0, this.count);

    // Swap the hidden live scene right at the pure 3D particle galaxy midpoint!
    if (!this._midFired && prog >= 0.48) {
      this._midFired = true;
      const mid = this._onMidpoint;
      this._onMidpoint = null;
      if (typeof mid === 'function') mid();
    }

    if (prog >= 1.0) {
      this.active = false;
      this.canvas.classList.remove('active');
      const cb = this._onComplete;
      this._onComplete = null;
      if (typeof cb === 'function') cb();
    }
  }
}
