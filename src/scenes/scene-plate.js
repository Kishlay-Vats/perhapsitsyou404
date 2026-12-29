/**
 * Reusable WebGL2 2.5D Cinematic Plate Engine
 * Powers Scenes 03, 04, 05, and 06 with smooth camera parallax, focus push-ins,
 * subtle animated lantern/moon/portal/water luminescence, diamond star sparkles,
 * ambient fireworks (Scene 06), and aligned interactive hotspots.
 */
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
uniform float uTime;
uniform vec2 uParallax;
uniform float uZoom;
uniform float uScaleX;
uniform float uScaleY;
uniform float uReducedMotion;
uniform float uActiveGlow;
uniform vec2 uGlowPos;
uniform vec3 uGlowColor;
uniform float uPortalSpin;
uniform vec2 uPortalPos;
uniform float uCandleFlicker;
uniform vec2 uCandlePos;
uniform float uWaterShimmer;
uniform float uWaterY;

vec2 coverUv(vec2 uv) {
  vec2 c = (uv - 0.5) / uZoom;
  return vec2(c.x * uScaleX + 0.5, c.y * uScaleY + 0.5);
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  float motion = 1.0 - uReducedMotion;
  vec2 baseUv = coverUv(vUv);

  // Restrained organic camera drift + pointer parallax
  vec2 drift = vec2(sin(uTime * 0.28) * 0.0022, cos(uTime * 0.22) * 0.0014) * motion;
  vec2 uv = baseUv - (uParallax * 0.011 + drift) * motion;

  // Soft letterbox mask for portrait mobile contain framing
  float inX = smoothstep(-0.002, 0.006, uv.x) * smoothstep(1.002, 0.994, uv.x);
  float inY = smoothstep(-0.008, 0.018, uv.y) * smoothstep(1.008, 0.982, uv.y);
  float inside = inX * inY;

  vec2 cUv = clamp(uv, 0.002, 0.998);
  vec3 col = texture(uColor, cUv).rgb;

  // Subtle moonlight breathing vignette
  float mGlow = exp(-pow(length((cUv - vec2(0.55, 0.14)) * vec2(1.78, 1.0)) * 3.4, 2.0));
  col += vec3(0.70, 0.58, 1.0) * mGlow * (0.04 + 0.02 * sin(uTime * 0.9));

  // Optional swirling portal shimmer (Scene 03 Crystal Gate / Scene 04 door)
  if (uPortalSpin > 0.01) {
    vec2 pd = (cUv - uPortalPos) * vec2(1.78, 1.0);
    float r = length(pd);
    float ang = atan(pd.y, pd.x);
    float swirl = 0.5 + 0.5 * sin(ang * 5.0 - uTime * 3.2 + r * 26.0);
    col += vec3(0.88, 0.42, 1.0) * exp(-r * r * 26.0) * swirl * 0.22 * uPortalSpin * motion;
  }

  // Optional warm candle/lantern flicker
  if (uCandleFlicker > 0.01) {
    float flk = 0.86 + 0.14 * sin(uTime * 7.8) + 0.07 * sin(uTime * 14.3);
    float cd = length((cUv - uCandlePos) * vec2(1.78, 1.0));
    col += vec3(1.0, 0.78, 0.30) * exp(-cd * cd * 28.0) * 0.18 * flk * uCandleFlicker;
  }

  // Optional gentle reflecting water shimmer (Scene 06 pond / Scene 04 stream)
  if (uWaterShimmer > 0.01) {
    float wBand = smoothstep(uWaterY - 0.04, uWaterY + 0.04, cUv.y) * smoothstep(1.0, uWaterY + 0.12, cUv.y);
    float rip = 0.5 + 0.5 * sin(cUv.x * 65.0 + uTime * 2.1 + sin(cUv.y * 90.0 - uTime * 1.4));
    col += vec3(0.75, 0.65, 1.0) * wBand * rip * 0.06 * uWaterShimmer * motion;
  }

  // Interactive hover/click radiant highlight
  if (uActiveGlow > 0.01) {
    float gd = length((cUv - uGlowPos) * vec2(1.78, 1.0));
    col += uGlowColor * exp(-gd * gd * 38.0) * 0.28 * uActiveGlow;
  }

  // Portrait starry midnight-violet backdrop
  vec3 bg = mix(vec3(0.04, 0.02, 0.12), vec3(0.15, 0.07, 0.30), smoothstep(1.0, 0.0, vUv.y));
  bg += vec3(0.42, 0.20, 0.68) * exp(-pow((vUv.y - 0.48) * 3.8, 2.0)) * 0.32;
  vec2 sg = vUv * vec2(26.0, 52.0);
  vec2 sid = floor(sg);
  vec2 sf = fract(sg) - 0.5;
  float sr = hash(sid);
  float star = smoothstep(0.07, 0.01, length(sf - (vec2(hash(sid + 2.1), hash(sid + 7.3)) - 0.5) * 0.5)) * step(0.84, sr);
  bg += vec3(0.95, 0.90, 1.0) * star * (0.5 + 0.5 * sin(uTime * 2.3 + sr * 22.0)) * 0.85;

  float vig = smoothstep(1.0, 0.36, length((vUv - 0.5) * vec2(1.12, 1.0)));
  col *= mix(0.90, 1.03, vig);
  fragColor = vec4(mix(bg, col, inside), 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) || 'Plate shader error');
  }
  return s;
}

export class CinematicPlateScene {
  constructor(config) {
    this.id = config.id;
    this.title = config.title;
    this.imageSrc = config.imageSrc;
    this.overlay = config.overlay;
    this.camera = config.camera;
    this.sound = config.sound;
    this.sparks = config.sparks;
    this.perf = config.perf;
    this.onNavigate = config.onNavigate;
    this.backIdx = config.backIdx;
    this.nextIdx = config.nextIdx;
    this.backLabel = config.backLabel || '← BACK';
    this.nextLabel = config.nextLabel || 'NEXT →';
    this.hotspotsConfig = config.hotspots || [];
    this.fx = config.fx || {};
    this.autoFireworks = Boolean(config.autoFireworks);
    this.hintText = config.hintText || '';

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
    this.hotspotEls = [];
    this.activeGlow = 0;
    this.glowTarget = 0;
    this.glowPos = [0.5, 0.5];
    this.glowColor = [1.0, 0.85, 0.38];
    this.bubbleEl = null;
    this.bubbleTimer = null;
    this.fwTimer = 0.8;
    this._mounted = false;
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
      throw new Error(gl.getProgramInfoLog(prog) || 'Plate link error');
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
      'uColor', 'uTime', 'uParallax', 'uZoom', 'uScaleX', 'uScaleY', 'uReducedMotion',
      'uActiveGlow', 'uGlowPos', 'uGlowColor', 'uPortalSpin', 'uPortalPos',
      'uCandleFlicker', 'uCandlePos', 'uWaterShimmer', 'uWaterY',
    ];
    names.forEach((n) => { this.uniforms[n] = gl.getUniformLocation(prog, n); });

    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error(`Failed to load ${this.imageSrc}`));
      i.src = this.imageSrc;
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
    const viewAspect = vw / vh;
    if (viewAspect < 0.90) {
      // Portrait mobile: contain full 16:9 artwork cleanly so ALL baked text & Panda stay readable
      return { scaleX: 1.0, scaleY: IMG_ASPECT / viewAspect, vw, vh };
    }
    if (viewAspect > IMG_ASPECT) {
      return { scaleX: 1.0, scaleY: IMG_ASPECT / viewAspect, vw, vh };
    }
    return { scaleX: viewAspect / IMG_ASPECT, scaleY: 1.0, vw, vh };
  }

  _uvToScreen(u, v) {
    const { scaleX, scaleY, vw, vh } = this._computeScales();
    const zoom = this.camera ? this.camera.zoom : 1.0;
    return {
      x: (((u - 0.5) / scaleX) * zoom + 0.5) * vw,
      y: (((v - 0.5) / scaleY) * zoom + 0.5) * vh,
    };
  }

  mount() {
    this._mounted = true;
    this.canvas.classList.remove('hidden');
    this.camera.resetFocus();
    if (!this.camera.reducedMotion) this.camera.zoom = 1.04;
    if (this.autoFireworks) {
      this.fwTimer = 0.6;
      this.sparks.spawnFirework(0.58, 0.24, 38);
    }
    this._buildOverlay();
    this.resize();
  }

  unmount() {
    this._mounted = false;
    this.canvas.classList.add('hidden');
    this.overlay.innerHTML = '';
    this.hotspotEls = [];
    if (this.bubbleTimer) clearTimeout(this.bubbleTimer);
    this.camera.resetFocus();
  }

  _showBubble(text, xPx, yPx, duration = 2900) {
    if (!this.bubbleEl) return;
    const padX = Math.min(140, window.innerWidth * 0.36);
    const cx = Math.max(padX, Math.min(window.innerWidth - padX, xPx));
    const cy = Math.max(82, Math.min(window.innerHeight - 165, yPx));
    this.bubbleEl.textContent = text;
    this.bubbleEl.style.left = `${cx}px`;
    this.bubbleEl.style.top = `${cy}px`;
    this.bubbleEl.classList.remove('show');
    void this.bubbleEl.offsetWidth;
    this.bubbleEl.classList.add('show');
    if (this.bubbleTimer) clearTimeout(this.bubbleTimer);
    this.bubbleTimer = setTimeout(() => {
      if (this.bubbleEl) this.bubbleEl.classList.remove('show');
    }, duration);
  }

  _buildOverlay() {
    this.overlay.innerHTML = '';
    this.hotspotEls = [];

    if (this.hintText) {
      const hint = document.createElement('div');
      hint.className = 'plate-hint';
      hint.textContent = this.hintText;
      this.overlay.appendChild(hint);
    }

    this.hotspotsConfig.forEach((cfg) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `plate-hotspot ${cfg.className || ''}`.trim();
      b.setAttribute('aria-label', cfg.ariaLabel || cfg.label || 'Interact');
      if (cfg.showPill) {
        const sp = document.createElement('span');
        sp.className = 'plate-pill';
        sp.textContent = cfg.label;
        b.appendChild(sp);
      }

      b.addEventListener('pointerenter', () => {
        this.glowPos = [cfg.u, cfg.v];
        this.glowColor = cfg.glowColor || [1.0, 0.85, 0.38];
        this.glowTarget = 1;
      });
      b.addEventListener('pointerleave', () => { this.glowTarget = 0; });
      b.addEventListener('click', (e) => {
        this.sound.unlockFromGesture();
        this.glowPos = [cfg.u, cfg.v];
        this.glowColor = cfg.glowColor || [1.0, 0.85, 0.38];
        this.glowTarget = 1;
        setTimeout(() => { this.glowTarget = 0; }, 1100);

        const pt = this._uvToScreen(cfg.u, cfg.v);
        if (cfg.sound === 'boop') this.sound.playPandaBoop();
        else if (cfg.sound === 'firework') this.sound.playFireworkPop();
        else if (cfg.sound === 'glitch') this.sound.playMischiefGlitch();
        else this.sound.playChime(cfg.freq || 659.25, 0.55);

        if (cfg.burstFirework) {
          this.sparks.spawnFirework(0.25 + Math.random() * 0.5, 0.16 + Math.random() * 0.3, 46);
        } else {
          this.sparks.spawnBurst(e.clientX || pt.x, e.clientY || pt.y, 14, ['#fff6d6', '#ffd452', '#f5d0fe']);
        }
        if (cfg.focusZoom) {
          this.camera.focusTo(cfg.u, cfg.v, cfg.focusZoom, 1750);
        }
        if (cfg.message) {
          this._showBubble(cfg.message, cfg.bubbleX ? this._uvToScreen(cfg.bubbleX, cfg.bubbleY || cfg.v).x : pt.x, cfg.bubbleY ? this._uvToScreen(cfg.u, cfg.bubbleY).y : pt.y - 54);
        }
        if (typeof cfg.onSelect === 'function') {
          cfg.onSelect({ scene: this, button: b });
        }
        if (typeof cfg.goTo === 'number') {
          setTimeout(() => this.onNavigate(cfg.goTo), cfg.delayMs ?? 450);
        }
      });

      this.overlay.appendChild(b);
      this.hotspotEls.push({ el: b, cfg });
    });

    const row = document.createElement('div');
    row.className = 'scene-cta-row';
    if (typeof this.backIdx === 'number') {
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'magic-btn secondary';
      back.textContent = this.backLabel;
      back.addEventListener('click', () => this.onNavigate(this.backIdx));
      row.appendChild(back);
    }
    if (typeof this.nextIdx === 'number') {
      const next = document.createElement('button');
      next.type = 'button';
      next.className = 'magic-btn pulse';
      next.textContent = this.nextLabel;
      next.addEventListener('click', () => {
        if (this.autoFireworks && this.nextIdx === 0) {
          this.sparks.spawnFirework(0.5, 0.3, 44);
        }
        this.onNavigate(this.nextIdx);
      });
      row.appendChild(next);
    }
    this.overlay.appendChild(row);

    const bubble = document.createElement('div');
    bubble.className = 'panda-bubble';
    bubble.setAttribute('role', 'status');
    this.overlay.appendChild(bubble);
    this.bubbleEl = bubble;

    this._positionHotspots();
  }

  _positionHotspots() {
    this.hotspotEls.forEach(({ el, cfg }) => {
      const tl = this._uvToScreen(cfg.u - (cfg.hw || 0.06), cfg.v - (cfg.hh || 0.06));
      const br = this._uvToScreen(cfg.u + (cfg.hw || 0.06), cfg.v + (cfg.hh || 0.06));
      el.style.left = `${tl.x}px`;
      el.style.top = `${tl.y}px`;
      el.style.width = `${Math.max(36, br.x - tl.x)}px`;
      el.style.height = `${Math.max(36, br.y - tl.y)}px`;
    });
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

    this.activeGlow += (this.glowTarget - this.activeGlow) * Math.min(1, dt * 6);
    if (this.autoFireworks && !this.camera.reducedMotion) {
      this.fwTimer -= dt;
      if (this.fwTimer <= 0) {
        this.fwTimer = 2.1 + Math.random() * 1.6;
        this.sparks.spawnFirework(0.42 + Math.random() * 0.48, 0.14 + Math.random() * 0.24, 34);
      }
    }

    const { scaleX, scaleY } = this._computeScales();
    gl.useProgram(this.program);
    gl.uniform1f(this.uniforms.uTime, time);
    gl.uniform2f(this.uniforms.uParallax, this.camera.x, this.camera.y);
    gl.uniform1f(this.uniforms.uZoom, this.camera.zoom);
    gl.uniform1f(this.uniforms.uScaleX, scaleX);
    gl.uniform1f(this.uniforms.uScaleY, scaleY);
    gl.uniform1f(this.uniforms.uReducedMotion, this.camera.reducedMotion ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.uActiveGlow, this.activeGlow);
    gl.uniform2f(this.uniforms.uGlowPos, this.glowPos[0], this.glowPos[1]);
    gl.uniform3f(this.uniforms.uGlowColor, this.glowColor[0], this.glowColor[1], this.glowColor[2]);
    gl.uniform1f(this.uniforms.uPortalSpin, this.fx.portal ? 1.0 : 0.0);
    gl.uniform2f(this.uniforms.uPortalPos, this.fx.portalPos?.[0] ?? 0.68, this.fx.portalPos?.[1] ?? 0.34);
    gl.uniform1f(this.uniforms.uCandleFlicker, this.fx.candle ? 1.0 : 0.0);
    gl.uniform2f(this.uniforms.uCandlePos, this.fx.candlePos?.[0] ?? 0.72, this.fx.candlePos?.[1] ?? 0.76);
    gl.uniform1f(this.uniforms.uWaterShimmer, this.fx.water ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.uWaterY, this.fx.waterY ?? 0.66);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
