import { createProgram, createFullscreenQuad, FULLSCREEN_VS } from '../core/gl-utils.js';

const SCENE5_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform vec2 uResolution;
uniform vec2 uParallax;
uniform float uTime;
uniform float uOpen;
uniform float uWarp;

void main() {
  vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
  vec2 p = (vUv - vec2(0.5, 0.43) + uParallax * 0.014) * aspect;
  float r = length(p);
  float ang = atan(p.y, p.x);

  // hushed cosmic indigo backdrop
  vec3 col = mix(vec3(0.015, 0.01, 0.07), vec3(0.09, 0.03, 0.22), smoothstep(0.0, 0.9, r));

  // Massive mysterious swirling portal ring (homage to motion reference's circular tunnel)
  float portalR = 0.20 + uOpen * 0.08 + 0.008 * sin(uTime * 2.0);
  float swirl = sin(ang * 8.0 + r * 26.0 - uTime * (2.6 + uOpen * 2.2)) * 0.5 + 0.5;
  float ring = exp(-pow((r - portalR) / (0.032 + uOpen * 0.018), 2.0));
  float innerVortex = smoothstep(portalR, 0.0, r);

  col += mix(vec3(0.52, 0.24, 0.98), vec3(1.0, 0.78, 0.34), swirl) * ring * (1.25 + uOpen * 0.6);
  col += vec3(0.76, 1.0, 0.28) * exp(-pow((r - portalR * 0.84) / 0.012, 2.0)) * (0.45 + uOpen * 0.65);

  // Warm friendship light core glowing from inside the portal
  vec3 coreGlow = mix(vec3(0.28, 0.14, 0.58), vec3(1.0, 0.86, 0.54), pow(innerVortex, 1.8));
  col += coreGlow * innerVortex * (0.42 + uOpen * 0.62);

  // Orbiting golden memory sparks pulled gently inward
  for (int i = 0; i < 20; i++) {
    float fi = float(i);
    float oa = ang + fi * 0.314 + uTime * (0.4 + mod(fi, 3.0) * 0.12);
    float rr = 0.26 + mod(fi * 0.043, 0.24) - uOpen * 0.06;
    vec2 sp = vec2(cos(fi * 1.9 + uTime * 0.45), sin(fi * 1.9 + uTime * 0.45)) * rr;
    float d = length(p - sp);
    col += mix(vec3(1.0, 0.85, 0.42), vec3(0.84, 0.66, 1.0), mod(fi, 2.0)) * exp(-d / 0.008) * 0.85;
  }

  col = mix(col, vec3(1.0, 0.94, 0.82), smoothstep(0.5, 1.0, uWarp) * 0.9);
  fragColor = vec4(col, 1.0);
}
`;

export class Scene05Unexpected {
  constructor(app) {
    this.app = app;
    this.gl = app.gl;
    this.id = 4;
    this.name = 'THE UNEXPECTED';
    this.program = null;
    this.quad = null;
    this.uniforms = {};
    this.uiRoot = null;
    this.open = 0.2;
    this.targetOpen = 0.25;
  }

  async init() {
    if (!this.gl) return;
    this.program = createProgram(this.gl, FULLSCREEN_VS, SCENE5_FS);
    this.quad = createFullscreenQuad(this.gl);
    ['uResolution', 'uParallax', 'uTime', 'uOpen', 'uWarp'].forEach((n) => {
      this.uniforms[n] = this.gl.getUniformLocation(this.program, n);
    });
  }

  mount(uiContainer) {
    const layer = document.createElement('div');
    layer.className = 'scene-overlay';
    layer.innerHTML = `
      <div class="panda-guide-dock" id="s5-panda" role="button" tabindex="0" aria-label="Panda discovering the portal">
        <div class="panda-guide-ring">
          <img class="panda-guide-img" src="./public/assets/character/page1-hero.jpg" alt="Panda guide" />
        </div>
      </div>

      <div class="cinema-caption">
        <span class="cinema-kicker">Chapter V · The Hidden Door</span>
        <h2 class="cinema-title">One Last Surprise Awaits…</h2>
        <p class="cinema-sub">Through the portal — a little gratitude for an unforgettable friendship.</p>
      </div>
      <div class="cinema-actions">
        <button class="magic-btn" id="s5-enter" type="button">Step Through Portal →</button>
      </div>
    `;
    uiContainer.appendChild(layer);
    this.uiRoot = layer;

    const btn = layer.querySelector('#s5-enter');
    btn.addEventListener('pointerenter', () => { this.targetOpen = 0.85; });
    btn.addEventListener('pointerleave', () => { this.targetOpen = 0.35; });
    btn.addEventListener('click', () => {
      this.targetOpen = 1.0;
      this.app.goToScene(5);
    });
  }

  update(dt) {
    this.open += (this.targetOpen - this.open) * (1 - Math.exp(-3.0 * dt));
  }

  render(time, warp = 0) {
    const gl = this.gl;
    if (!gl || !this.program) return;
    gl.useProgram(this.program);
    gl.bindVertexArray(this.quad.vao);
    gl.uniform2f(this.uniforms.uResolution, gl.canvas.width, gl.canvas.height);
    gl.uniform2f(this.uniforms.uParallax, this.app.camera.x, this.app.camera.y);
    gl.uniform1f(this.uniforms.uTime, time);
    gl.uniform1f(this.uniforms.uOpen, this.open);
    gl.uniform1f(this.uniforms.uWarp, warp);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }

  unmount() {
    this.uiRoot?.remove();
    this.uiRoot = null;
  }
}
