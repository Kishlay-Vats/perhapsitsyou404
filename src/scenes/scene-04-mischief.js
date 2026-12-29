import { createProgram, createFullscreenQuad, FULLSCREEN_VS } from '../core/gl-utils.js';

const SCENE4_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform vec2 uResolution;
uniform float uTime;
uniform float uChaos;
uniform vec2 uOrbPos;
uniform float uWarp;

float hash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 41.2);
  return fract(p.x * p.y);
}

void main() {
  vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
  vec2 uv = vUv;
  if (uWarp > 0.001) {
    vec2 dp = uv - 0.5;
    float a = uWarp * 1.6;
    uv = 0.5 + mat2(cos(a), -sin(a), sin(a), cos(a)) * dp * (1.0 - uWarp * 0.48);
  }

  // Playful electric violet & magenta mischief backdrop
  vec3 col = mix(vec3(0.05, 0.015, 0.16), vec3(0.24, 0.04, 0.36), sin(uv.y * 3.14 + uChaos * 2.0) * 0.5 + 0.5);
  col += vec3(0.45, 0.08, 0.65) * exp(-length((uv - vec2(0.5, 0.45)) * aspect) * 2.1) * 0.45;

  // Cheeky spinning neon sparkles & confetti bursts triggered by uChaos
  for (int i = 0; i < 30; i++) {
    float fi = float(i);
    float ang = uTime * (0.6 + uChaos * 1.8) + fi * 2.399;
    float rad = 0.12 + mod(fi * 0.071, 0.42) + sin(uTime * 2.4 + fi) * 0.04;
    vec2 pt = vec2(0.5, 0.46) + vec2(cos(ang), sin(ang) * 0.72) * rad;
    float d = length((uv - pt) * aspect);
    vec3 pCol = mod(fi, 3.0) < 1.0
      ? vec3(0.80, 1.0, 0.22)
      : (mod(fi, 3.0) < 2.0 ? vec3(1.0, 0.32, 0.86) : vec3(1.0, 0.84, 0.28));
    col += pCol * exp(-d / (0.008 + uChaos * 0.006)) * (0.7 + 0.3 * sin(uTime * 5.0 + fi));
  }

  // Glowing stolen star-orb halo
  float od = length((uv - uOrbPos) * aspect);
  col += vec3(1.0, 0.88, 0.32) * exp(-od * 12.0) * 0.95;
  col += vec3(0.82, 1.0, 0.24) * exp(-abs(od - 0.075) * 42.0) * 0.65;

  // Subtle glitter sneeze flash
  col += vec3(1.0, 0.65, 0.95) * uChaos * 0.18;

  col = mix(col, vec3(0.95, 0.86, 1.0), smoothstep(0.55, 1.0, uWarp) * 0.85);
  fragColor = vec4(col, 1.0);
}
`;

const MISCHIEF_LINES = [
  'Yoink! That star is mine now 😜',
  'Haha! Missed me! Try again!',
  'ACHHOO!! ✨ Glitter sneeze!',
  'Okay okay… you caught the boss panda!',
];

export class Scene04Mischief {
  constructor(app) {
    this.app = app;
    this.gl = app.gl;
    this.id = 3;
    this.name = 'THE MISCHIEF';
    this.program = null;
    this.quad = null;
    this.uniforms = {};
    this.uiRoot = null;
    this.dodges = 0;
    this.chaos = 0;
    this.orbPos = { x: 0.56, y: 0.38 };
  }

  async init() {
    if (!this.gl) return;
    this.program = createProgram(this.gl, FULLSCREEN_VS, SCENE4_FS);
    this.quad = createFullscreenQuad(this.gl);
    ['uResolution', 'uTime', 'uChaos', 'uOrbPos', 'uWarp'].forEach((n) => {
      this.uniforms[n] = this.gl.getUniformLocation(this.program, n);
    });
  }

  mount(uiContainer) {
    const layer = document.createElement('div');
    layer.className = 'scene-overlay';
    layer.innerHTML = `
      <div class="panda-guide-dock mischief" id="s4-panda" role="button" tabindex="0" aria-label="Mischievous panda">
        <div class="panda-guide-ring">
          <img class="panda-guide-img" src="./public/assets/character/page1-hero.jpg" alt="Panda grinning" />
        </div>
      </div>

      <button class="world-node" id="s4-orb" style="left:56%;top:38%;width:78px;height:78px;" type="button" aria-label="Catch the stolen star-orb">
        <span style="font-size:26px;">⭐</span>
        <span class="world-node-label">Catch Me</span>
      </button>

      <div class="cinema-caption">
        <span class="cinema-kicker">Chapter IV · Pure Chaos</span>
        <h2 class="cinema-title">Who Stole the Star?!</h2>
        <p class="cinema-sub" id="s4-status">${MISCHIEF_LINES[0]}</p>
      </div>
      <div class="cinema-actions">
        <button class="magic-btn" id="s4-sneeze" type="button">Trigger Glitter Sneeze</button>
        <button class="magic-btn secondary" id="s4-next" type="button">Open Mystery Rift →</button>
      </div>
    `;
    uiContainer.appendChild(layer);
    this.uiRoot = layer;

    const orb = layer.querySelector('#s4-orb');
    const panda = layer.querySelector('#s4-panda');
    const status = layer.querySelector('#s4-status');

    const triggerChaos = (line) => {
      this.chaos = 1.0;
      this.app.camera.impulse(0.45);
      panda.classList.remove('mischief');
      void panda.offsetWidth;
      panda.classList.add('mischief');
      status.textContent = line;
      this.app.audio.enable().then(() => {
        this.app.syncAudioButton();
        this.app.audio.playPandaChirp();
      });
    };

    const dodgeSpots = [
      { x: 0.30, y: 0.32 },
      { x: 0.72, y: 0.36 },
      { x: 0.50, y: 0.42 },
    ];

    orb.addEventListener('click', () => {
      if (this.dodges < 2) {
        const spot = dodgeSpots[this.dodges];
        this.dodges++;
        this.orbPos = spot;
        orb.style.left = `${spot.x * 100}%`;
        orb.style.top = `${spot.y * 100}%`;
        triggerChaos(MISCHIEF_LINES[1]);
      } else {
        orb.classList.add('activated');
        orb.style.left = '50%';
        orb.style.top = '40%';
        this.orbPos = { x: 0.5, y: 0.4 };
        triggerChaos(MISCHIEF_LINES[3]);
        this.app.audio.playChime(5);
      }
    });

    layer.querySelector('#s4-sneeze').addEventListener('click', () => {
      triggerChaos(MISCHIEF_LINES[2]);
      this.app.audio.playFirework();
    });

    panda.addEventListener('click', () => triggerChaos('Hey! Watch the gold chain! 😎'));
    layer.querySelector('#s4-next').addEventListener('click', () => this.app.goToScene(4));
  }

  update(dt) {
    this.chaos = Math.max(0, this.chaos - dt * 1.15);
  }

  render(time, warp = 0) {
    const gl = this.gl;
    if (!gl || !this.program) return;
    gl.useProgram(this.program);
    gl.bindVertexArray(this.quad.vao);
    gl.uniform2f(this.uniforms.uResolution, gl.canvas.width, gl.canvas.height);
    gl.uniform1f(this.uniforms.uTime, time);
    gl.uniform1f(this.uniforms.uChaos, this.chaos);
    gl.uniform2f(this.uniforms.uOrbPos, this.orbPos.x, this.orbPos.y);
    gl.uniform1f(this.uniforms.uWarp, warp);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }

  unmount() {
    this.uiRoot?.remove();
    this.uiRoot = null;
  }
}
