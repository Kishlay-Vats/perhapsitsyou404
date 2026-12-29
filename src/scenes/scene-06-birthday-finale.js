import { createProgram, createFullscreenQuad, FULLSCREEN_VS } from '../core/gl-utils.js';

const SCENE6_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform vec2 uResolution;
uniform vec2 uParallax;
uniform float uTime;
uniform float uCandlesLit;
uniform float uMega;
uniform float uWarp;

float hash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

vec3 firework(vec2 uv, vec2 center, float phase, vec3 tint, vec2 aspect) {
  float t = fract(phase);
  vec2 d = (uv - center) * aspect;
  float r = length(d);
  float ang = atan(d.y, d.x);
  float spokes = pow(0.5 + 0.5 * cos(ang * 14.0), 6.0);
  float shellR = t * 0.28;
  float ring = exp(-pow((r - shellR) / 0.014, 2.0)) * (1.0 - t) * (0.45 + 0.55 * spokes);
  float core = exp(-r * 24.0) * smoothstep(0.18, 0.0, t);
  return tint * (ring * 1.45 + core * 1.2) * smoothstep(0.0, 0.05, t);
}

void main() {
  vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
  vec2 uv = vUv;

  // Grand celebration midnight sky
  vec3 col = mix(vec3(0.04, 0.018, 0.14), vec3(0.18, 0.05, 0.36), smoothstep(0.0, 0.85, uv.y));

  // Stars
  vec2 sg = floor((uv + uParallax * 0.004) * vec2(180.0, 100.0));
  col += vec3(0.95, 0.90, 1.0) * pow(hash(sg), 28.0) * (0.6 + 0.4 * sin(uTime * 2.5 + hash(sg + 2.0) * 6.28));

  // Giant golden-lavender moon behind cake
  vec2 mPos = vec2(0.5, 0.34) - uParallax * 0.005;
  float md = length((uv - mPos) * aspect);
  col += vec3(0.68, 0.42, 1.0) * exp(-md * 3.2) * 0.48;
  col = mix(col, vec3(1.0, 0.95, 0.86), smoothstep(0.185, 0.175, md) * 0.88);

  // Rhythmic celebratory fireworks!
  float speed = 0.28 + uMega * 0.22;
  col += firework(uv, vec2(0.22, 0.24), uTime * speed + 0.12, vec3(0.80, 1.0, 0.24), aspect);
  col += firework(uv, vec2(0.78, 0.22), uTime * speed + 0.46, vec3(1.0, 0.32, 0.86), aspect);
  col += firework(uv, vec2(0.36, 0.16), uTime * speed + 0.78, vec3(1.0, 0.82, 0.28), aspect);
  col += firework(uv, vec2(0.68, 0.30), uTime * speed + 0.92, vec3(0.42, 0.88, 1.0), aspect);
  if (uMega > 0.05) {
    col += firework(uv, vec2(0.50, 0.18), uTime * 0.55, vec3(1.0, 0.92, 0.45), aspect) * uMega;
    col += firework(uv, vec2(0.16, 0.40), uTime * 0.48 + 0.3, vec3(1.0, 0.38, 0.92), aspect) * uMega;
    col += firework(uv, vec2(0.84, 0.42), uTime * 0.52 + 0.6, vec3(0.78, 1.0, 0.24), aspect) * uMega;
  }

  // Procedural multi-tiered glowing birthday cake!
  vec2 cp = (uv - vec2(0.5, 0.52) + uParallax * 0.008) * aspect;
  // Soft warm plinth glow
  col += vec3(0.85, 0.42, 1.0) * exp(-length(cp - vec2(0.0, 0.14)) * 4.5) * 0.38;

  // Base tier
  if (sdBox(cp - vec2(0.0, 0.085), vec2(0.155, 0.052)) < 0.0) {
    col = mix(vec3(0.26, 0.09, 0.46), vec3(0.96, 0.34, 0.84), smoothstep(-0.05, 0.05, cp.y - 0.085));
  }
  // Base frosting rim
  if (sdBox(cp - vec2(0.0, 0.036), vec2(0.162, 0.011)) < 0.0) {
    col = vec3(1.0, 0.93, 0.82);
  }
  // Top tier
  if (sdBox(cp - vec2(0.0, -0.005), vec2(0.105, 0.042)) < 0.0) {
    col = mix(vec3(0.45, 0.18, 0.78), vec3(0.80, 1.0, 0.26), smoothstep(0.0, 0.042, cp.y + 0.005) * 0.35);
  }
  // Top frosting rim
  if (sdBox(cp - vec2(0.0, -0.046), vec2(0.112, 0.010)) < 0.0) {
    col = vec3(1.0, 0.96, 0.88);
  }

  // 3 Glowing Candles + Flickering Flames
  for (int i = -1; i <= 1; i++) {
    float fi = float(i);
    vec2 cand = vec2(fi * 0.048, -0.082);
    if (sdBox(cp - cand, vec2(0.007, 0.028)) < 0.0) {
      col = mix(vec3(1.0, 0.85, 0.34), vec3(1.0, 0.38, 0.86), 0.5 + 0.5 * fi);
    }
    if (uCandlesLit > 0.05) {
      float flick = 0.88 + 0.12 * sin(uTime * 14.0 + fi * 2.1);
      vec2 fp = cp - vec2(fi * 0.048, -0.122 + 0.004 * sin(uTime * 9.0 + fi));
      float fd = length(fp * vec2(1.4, 0.8));
      col += vec3(1.0, 0.78, 0.22) * exp(-fd * 52.0) * uCandlesLit * flick * 1.4;
      col += vec3(1.0, 0.52, 0.18) * exp(-fd * 14.0) * uCandlesLit * flick * 0.45;
    }
  }

  // Falling golden confetti / ember shower
  for (int i = 0; i < 24; i++) {
    float fi = float(i);
    vec2 pt = vec2(
      fract(hash(vec2(fi, 3.3)) + sin(uTime * 1.1 + fi) * 0.05),
      fract(hash(vec2(fi, 8.9)) + uTime * (0.08 + uMega * 0.06))
    );
    float d = length((uv - pt) * aspect);
    vec3 cc = mod(fi, 2.0) == 0.0 ? vec3(1.0, 0.85, 0.32) : vec3(0.82, 1.0, 0.26);
    col += cc * exp(-d / 0.0055) * 0.75;
  }

  col = mix(col, vec3(1.0, 0.94, 0.82), smoothstep(0.55, 1.0, uWarp) * 0.88);
  fragColor = vec4(col, 1.0);
}
`;

export class Scene06BirthdayFinale {
  constructor(app) {
    this.app = app;
    this.gl = app.gl;
    this.id = 5;
    this.name = 'THE BIRTHDAY FINALE';
    this.program = null;
    this.quad = null;
    this.uniforms = {};
    this.uiRoot = null;
    this.candlesLit = 1.0;
    this.mega = 0.0;
    this._fwInterval = null;
  }

  async init() {
    if (!this.gl) return;
    this.program = createProgram(this.gl, FULLSCREEN_VS, SCENE6_FS);
    this.quad = createFullscreenQuad(this.gl);
    ['uResolution', 'uParallax', 'uTime', 'uCandlesLit', 'uMega', 'uWarp'].forEach((n) => {
      this.uniforms[n] = this.gl.getUniformLocation(this.program, n);
    });
  }

  mount(uiContainer) {
    this.candlesLit = 1.0;
    this.mega = 0.2;

    const layer = document.createElement('div');
    layer.className = 'scene-overlay';
    layer.innerHTML = `
      <div class="panda-guide-dock celebrate" id="s6-panda" role="button" tabindex="0" aria-label="Celebrating panda">
        <div class="panda-guide-ring">
          <img class="panda-guide-img" src="./public/assets/character/page1-hero.jpg" alt="Panda celebrating" />
        </div>
      </div>

      <div class="cinema-caption">
        <span class="cinema-kicker">Chapter VI · Grand Finale</span>
        <h2 class="cinema-title">Happy Birthday! 🎉</h2>
        <p class="cinema-sub" id="s6-sub">To endless laughs, chaos, and moonlit adventures.</p>
      </div>
      <div class="cinema-actions">
        <button class="magic-btn" id="s6-wish" type="button">Make a Wish & Blow Candles</button>
        <button class="magic-btn secondary" id="s6-replay" type="button">Replay Journey ↺</button>
      </div>
    `;
    uiContainer.appendChild(layer);
    this.uiRoot = layer;

    const wishBtn = layer.querySelector('#s6-wish');
    const sub = layer.querySelector('#s6-sub');
    wishBtn.addEventListener('click', () => {
      if (this.candlesLit > 0.5) {
        this.candlesLit = 0.0;
        this.mega = 1.0;
        wishBtn.textContent = 'Relight Candles ✨';
        sub.textContent = 'Wish sent to the moon! Here’s to an unforgettable year ahead.';
        this.app.camera.impulse(0.35);
        this.app.audio.enable().then(() => {
          this.app.syncAudioButton();
          this.app.audio.playFirework();
          setTimeout(() => this.app.audio.playFirework(), 320);
          setTimeout(() => this.app.audio.playFirework(), 640);
        });
      } else {
        this.candlesLit = 1.0;
        this.mega = 0.35;
        wishBtn.textContent = 'Make a Wish & Blow Candles';
        sub.textContent = 'To endless laughs, chaos, and moonlit adventures.';
      }
    });

    layer.querySelector('#s6-replay').addEventListener('click', () => {
      this.app.goToScene(0);
    });

    // Occasional soft celebration pops if sound is enabled
    this._fwInterval = setInterval(() => {
      if (this.app.audio.enabled) this.app.audio.playFirework();
    }, 3400);
  }

  update(dt) {
    this.mega = Math.max(0.22, this.mega - dt * 0.08);
  }

  render(time, warp = 0) {
    const gl = this.gl;
    if (!gl || !this.program) return;
    gl.useProgram(this.program);
    gl.bindVertexArray(this.quad.vao);
    gl.uniform2f(this.uniforms.uResolution, gl.canvas.width, gl.canvas.height);
    gl.uniform2f(this.uniforms.uParallax, this.app.camera.x, this.app.camera.y);
    gl.uniform1f(this.uniforms.uTime, time);
    gl.uniform1f(this.uniforms.uCandlesLit, this.candlesLit);
    gl.uniform1f(this.uniforms.uMega, this.mega);
    gl.uniform1f(this.uniforms.uWarp, warp);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }

  unmount() {
    clearInterval(this._fwInterval);
    this.uiRoot?.remove();
    this.uiRoot = null;
  }
}
