/**
 * Lost Empires-Inspired WebGL2 3D Pixel-Sampled Particle Formation Engine
 *
 * Samples thousands of REAL RGB pixels from the active scene's artwork around the
 * tapped object or Panda character, projects them as genuine 3D GPU particles
 * (gl.POINTS with perspective depth, vortex swirl, warm light scatter), and
 * smoothly reassembles them back into the exact recognizable silhouette.
 *
 * Zero dependencies · WebGL2 · Smooth on mobile & desktop · Respects reduced-motion
 */

const VERT = `#version 300 es
precision highp float;

in vec2 aHome;      // Normalized screen coords [0..1, 0..1]
in vec3 aColor;     // Exact sampled RGB from Panda / object artwork
in vec3 aSeed;      // x: phase, y: zSpeed, z: sizeSeed

uniform float uTime;
uniform float uProgress;   // 0 = intact, peak ~0.48 = fully dispersed in 3D, 1 = reassembled
uniform float uCenterX;
uniform float uCenterY;
uniform float uAspect;
uniform float uPointBase;
uniform float uMode;       // 0 = vortex, 1 = rise, 2 = burst

out vec3 vColor;
out float vAlpha;
out float vLift;

void main() {
  // Smooth bell envelope: 0 -> 1 (disintegrate & swirl) -> 0 (elastic spring reassemble)
  float env = sin(uProgress * 3.14159265);
  float scatter = pow(env, 0.85);

  vec2 rel = aHome - vec2(uCenterX, uCenterY);
  float dist = length(vec2(rel.x * uAspect, rel.y)) + 0.0001;
  vec2 dir = rel / dist;

  // Radial organic curl / vortex swirl in 3D space
  float ang = (1.6 + aSeed.x * 2.4) * scatter * (uMode > 1.5 ? 1.45 : 1.0);
  if (aSeed.y > 0.5) ang = -ang;
  float ca = cos(ang);
  float sa = sin(ang);
  vec2 swirled = vec2(rel.x * ca - rel.y * sa, rel.x * sa + rel.y * ca);

  // Genuine 3D Z displacement — grains fly TOWARDS (+) and AWAY (-) from the camera
  float zDir = (aSeed.y * 2.0 - 1.0) * 0.72 + (aSeed.z * 0.35);
  float z = zDir * scatter * 1.15;

  // Outward drift + organic turbulence
  float wave = sin(uTime * 3.6 + aSeed.x * 18.0 + dist * 9.0) * 0.028 * scatter;
  float radialPush = (0.045 + aSeed.z * 0.145) * scatter;
  float rise = (uMode > 0.5 && uMode < 1.5) ? -0.14 * scatter * (0.4 + aSeed.z) : 0.0;

  vec2 pos = vec2(uCenterX, uCenterY) + swirled + dir * radialPush + vec2(wave, wave * 0.8 + rise);

  // Convert [0..1] to clip space with real 3D perspective division
  vec2 ndc = vec2(pos.x * 2.0 - 1.0, 1.0 - pos.y * 2.0);
  float persp = 1.0 / max(0.32, 1.0 - z * 0.48);
  gl_Position = vec4(ndc * mix(1.0, persp, scatter * 0.65), 0.0, 1.0);

  // Depth-scaled grain size
  float grain = (0.72 + aSeed.z * 0.95) * persp * uPointBase;
  gl_PointSize = clamp(grain * (0.85 + 0.55 * scatter), 1.8, 12.0);

  // Luminous Lost Empires stardust shift — lifts dark fur/hoodie pixels into rich violet-gold grains
  vec3 lifted = max(aColor, vec3(0.46, 0.30, 0.68));
  vec3 warmLift = mix(lifted, vec3(1.0, 0.88, 0.58), 0.56);
  vColor = mix(lifted, warmLift, scatter * (0.48 + 0.45 * aSeed.z));
  vLift = scatter;

  // Crisp fade-in at start & seamless dissolve back into artwork at completion
  float edgeFade = smoothstep(0.0, 0.12, env);
  vAlpha = edgeFade * (0.58 + 0.34 * aSeed.z);
}`;

const FRAG = `#version 300 es
precision highp float;

in vec3 vColor;
in float vAlpha;
in float vLift;
out vec4 fragColor;

void main() {
  vec2 p = gl_PointCoord - 0.5;
  float d = length(p);
  if (d > 0.5) discard;
  // Soft luminous grain core with organic matte-to-bright falloff
  float core = smoothstep(0.5, 0.06, d);
  vec3 col = vColor + vec3(0.18, 0.14, 0.22) * pow(core, 3.0) * vLift;
  fragColor = vec4(col, core * vAlpha);
}`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) || 'ParticleMorph shader error');
  }
  return s;
}

const SCENE_IMAGE_MAP = [
  './public/assets/character/scene01_plate.jpg',
  './public/assets/environments/scene02_plate.jpg',
  './public/assets/environments/page03_plate.jpg',
  './public/assets/environments/page04_plate.jpg',
  './public/assets/environments/page05_plate.jpg',
  './public/assets/environments/page06_plate.jpg',
];

const SCENE_MOBILE_MAP = [
  './public/assets/environments/scene01_mobile_bg.jpg',
  './public/assets/environments/scene02_mobile_bg.jpg',
  './public/assets/environments/page03_plate.jpg',
  './public/assets/environments/page04_plate.jpg',
  './public/assets/environments/page05_plate.jpg',
  './public/assets/environments/page06_plate.jpg',
];

export class ParticleMorphFX {
  constructor(canvas, camera, perf) {
    this.canvas = canvas;
    this.camera = camera;
    this.perf = perf;
    this.gl = null;
    this.program = null;
    this.uniforms = {};
    this.effects = []; // active GPU particle bursts
    this.imgCache = new Map();
    this.sampler = document.createElement('canvas');
    this.sampler.width = 160;
    this.sampler.height = 160;
    this.sctx = this.sampler.getContext('2d', { willReadFrequently: true });
    this._initGL();
    this.resize();
  }

  _initGL() {
    const gl = this.canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: false, powerPreference: 'high-performance' });
    if (!gl) return;
    this.gl = gl;
    const prog = gl.createProgram();
    gl.attachShader(prog, compileShader(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compileShader(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('[ParticleMorphFX] link error:', gl.getProgramInfoLog(prog));
      return;
    }
    this.program = prog;
    ['uTime', 'uProgress', 'uCenterX', 'uCenterY', 'uAspect', 'uPointBase', 'uMode'].forEach((n) => {
      this.uniforms[n] = gl.getUniformLocation(prog, n);
    });
    this.aHome = gl.getAttribLocation(prog, 'aHome');
    this.aColor = gl.getAttribLocation(prog, 'aColor');
    this.aSeed = gl.getAttribLocation(prog, 'aSeed');
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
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
    const src = isMob ? SCENE_MOBILE_MAP[idx] : SCENE_IMAGE_MAP[idx];
    if (src) this._loadImage(src);
  }

  clear() {
    if (!this.gl) return;
    this.effects.forEach((e) => {
      this.gl.deleteBuffer(e.bHome);
      this.gl.deleteBuffer(e.bColor);
      this.gl.deleteBuffer(e.bSeed);
    });
    this.effects = [];
    this.gl.clearColor(0, 0, 0, 0);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  }

  resize() {
    if (!this.gl) return;
    const dpr = Math.min(this.perf ? this.perf.dpr : 1.5, 1.75);
    this.canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    this.canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Sample real RGB pixels from the active scene artwork around (clientX, clientY)
   * and launch a true 3D GPU disintegration -> swirl -> reassembly cloud.
   */
  async trigger(clientX, clientY, sceneIndex, options = {}) {
    if (!this.gl || !this.program) return;
    if (this.camera && this.camera.reducedMotion) return;

    const isMob = window.innerWidth / Math.max(1, window.innerHeight) < 0.9;
    const src = isMob ? SCENE_MOBILE_MAP[sceneIndex] : SCENE_IMAGE_MAP[sceneIndex];
    const img = src ? await this._loadImage(src) : null;

    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    const cx = clientX / vw;
    const cy = clientY / vh;

    const radiusPx = options.radiusPx || (options.isPanda ? 132 : 96);
    const grid = options.isPanda ? 56 : 44; // ~3100 grains for Panda, ~1900 for objects
    const dur = options.duration || (options.isPanda ? 2.55 : 2.15);
    const mode = options.mode === 'rise' ? 1.0 : options.mode === 'burst' ? 2.0 : 0.0;

    // Draw full image aspect-covered into sampler canvas to match screen coords
    const sw = this.sampler.width;
    const sh = this.sampler.height;
    this.sctx.clearRect(0, 0, sw, sh);
    let hasPixels = false;
    if (img && img.naturalWidth > 0) {
      const ia = img.naturalWidth / img.naturalHeight;
      const va = vw / vh;
      let sx = 0, sy = 0, scw = img.naturalWidth, sch = img.naturalHeight;
      if (isMob) {
        if (va > ia) { sch = img.naturalWidth / va; sy = (img.naturalHeight - sch) * 0.5; }
        else { scw = img.naturalHeight * va; sx = (img.naturalWidth - scw) * 0.5; }
      }
      this.sctx.drawImage(img, sx, sy, scw, sch, 0, 0, sw, sh);
      hasPixels = true;
    }

    const pxData = hasPixels ? this.sctx.getImageData(0, 0, sw, sh).data : null;
    const homes = [];
    const colors = [];
    const seeds = [];
    const rx = radiusPx / vw;
    const ry = radiusPx / vh;

    for (let gy = 0; gy < grid; gy++) {
      for (let gx = 0; gx < grid; gx++) {
        const u = (gx / (grid - 1)) * 2 - 1 + (Math.random() - 0.5) * 0.08;
        const v = (gy / (grid - 1)) * 2 - 1 + (Math.random() - 0.5) * 0.08;
        const d = Math.hypot(u, v);
        // Organic porous silhouette edge (matches Lost Empires!)
        if (d > 1.0 - Math.random() * 0.24) continue;

        const hx = cx + u * rx;
        const hy = cy + v * ry;
        if (hx < 0 || hx > 1 || hy < 0 || hy > 1) continue;

        let r = 0.92, g = 0.78, b = 0.98;
        if (pxData) {
          const ix = Math.max(0, Math.min(sw - 1, Math.floor(hx * sw)));
          const iy = Math.max(0, Math.min(sh - 1, Math.floor(hy * sh)));
          const o = (iy * sw + ix) * 4;
          r = pxData[o] / 255;
          g = pxData[o + 1] / 255;
          b = pxData[o + 2] / 255;
        }
        homes.push(hx, hy);
        colors.push(r, g, b);
        seeds.push(Math.random(), Math.random(), Math.random());
      }
    }

    const count = homes.length / 2;
    if (count < 20) return;

    const gl = this.gl;
    const makeBuf = (arr) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
      return b;
    };

    // Cap simultaneous active morph clouds at 3 for mobile smoothness
    if (this.effects.length >= 3) {
      const old = this.effects.shift();
      gl.deleteBuffer(old.bHome);
      gl.deleteBuffer(old.bColor);
      gl.deleteBuffer(old.bSeed);
    }

    this.effects.push({
      bHome: makeBuf(homes),
      bColor: makeBuf(colors),
      bSeed: makeBuf(seeds),
      count,
      cx,
      cy,
      age: 0,
      dur,
      mode,
      pointBase: options.isPanda ? 3.8 : 3.4,
    });
  }

  update(dt, time) {
    const gl = this.gl;
    if (!gl || !this.program) return;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (this.effects.length === 0) return;

    const dpr = Math.min(this.perf ? this.perf.dpr : 1.5, 1.75);
    const aspect = (window.innerWidth || 1) / Math.max(1, window.innerHeight || 1);
    gl.useProgram(this.program);
    gl.uniform1f(this.uniforms.uTime, time);
    gl.uniform1f(this.uniforms.uAspect, aspect);

    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.age += dt;
      if (e.age >= e.dur) {
        gl.deleteBuffer(e.bHome);
        gl.deleteBuffer(e.bColor);
        gl.deleteBuffer(e.bSeed);
        this.effects.splice(i, 1);
        continue;
      }
      const prog = e.age / e.dur;
      gl.uniform1f(this.uniforms.uProgress, prog);
      gl.uniform1f(this.uniforms.uCenterX, e.cx);
      gl.uniform1f(this.uniforms.uCenterY, e.cy);
      gl.uniform1f(this.uniforms.uPointBase, e.pointBase * dpr);
      gl.uniform1f(this.uniforms.uMode, e.mode);

      gl.bindBuffer(gl.ARRAY_BUFFER, e.bHome);
      gl.enableVertexAttribArray(this.aHome);
      gl.vertexAttribPointer(this.aHome, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, e.bColor);
      gl.enableVertexAttribArray(this.aColor);
      gl.vertexAttribPointer(this.aColor, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, e.bSeed);
      gl.enableVertexAttribArray(this.aSeed);
      gl.vertexAttribPointer(this.aSeed, 3, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.POINTS, 0, e.count);
    }
  }
}
