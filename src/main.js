/**
 * Main Application Entry — MISSWISS: The Moonlit Realm
 * Scenes 01–02 locked & approved. Scenes 03–06 vertical-first K-drama cinematic rebuild.
 */
import { CameraController } from './core/camera-controller.js';
import { PerformanceManager } from './core/performance-manager.js';
import { SoundEngine } from './audio/sound-engine.js?v=solo1';
import { SparkOverlay } from './effects/spark-overlay.js';
import { FullFrameMorph } from './effects/full-frame-morph.js';
import { TransitionController } from './core/transition-controller.js';
import { SceneManager } from './core/scene-manager.js?v=tx404';
import { Scene01Entrance } from './scenes/scene-01-entrance.js';
import { Scene02WorldBuilder } from './scenes/scene-02-world-builder.js';
import { Scene03Exploration } from './scenes/scene-03-exploration.js';
import {
  Scene04MischiefPage,
  Scene05AppreciationPage,
  Scene06FinalePage,
} from './scenes/scene-04-05-06.js';

const stage01 = document.getElementById('scene01-canvas');
const worldCanvas = document.getElementById('world3d-canvas');
const fxCanvas = document.getElementById('fx-canvas');
const fullMorphCanvas = document.getElementById('full-morph-canvas');
const overlay = document.getElementById('scene-overlay');
const veil = document.getElementById('transition-veil');
const loadingScreen = document.getElementById('loading-screen');
const audioBtn = document.getElementById('audio-toggle');
const navEl = document.getElementById('constellation-nav');
const brandPill = document.getElementById('brand-pill');
const announcer = document.getElementById('sr-announcer');
const cursorOrb = document.getElementById('cursor-orb');

const perf = new PerformanceManager();
const camera = new CameraController();
const sound = new SoundEngine();
const sparks = new SparkOverlay(fxCanvas, camera, perf);
const fullMorph = new FullFrameMorph(fullMorphCanvas, camera, perf);
const transitions = new TransitionController(veil, sound, sparks);
const manager = new SceneManager({ transitions, navEl, brandPill, announcer, morph: fullMorph });
const go = (idx) => manager.goTo(idx);
const shared = { overlay, camera, sound, sparks, perf, onNavigate: go };

// Scenes 01–02 (locked & approved)
manager.register(0, new Scene01Entrance({ canvas: stage01, overlay, camera, sound, sparks, perf, onEnterWorld: () => go(1) }));
manager.register(1, new Scene02WorldBuilder(shared));

// Scene 03 — The Exploration (native Page 03 vertical portrait masterpiece)
manager.register(2, new Scene03Exploration(shared));
// Scenes 04–06 (native portrait Page 04, 05 & 06 masterpieces)
manager.register(3, new Scene04MischiefPage(shared));
manager.register(4, new Scene05AppreciationPage(shared));
manager.register(5, new Scene06FinalePage(shared));

sound.onChange((musicOn) => {
  if (audioBtn) audioBtn.setAttribute('aria-pressed', String(Boolean(musicOn)));
});

audioBtn.addEventListener('click', () => {
  const on = sound.toggle();
  audioBtn.setAttribute('aria-pressed', String(on));
});

// Respect browser autoplay policies: start music once on the first user gesture
const unlockOnce = (e) => {
  if (e?.target?.closest?.('#audio-toggle')) return;
  sound.unlockFromGesture();
  window.removeEventListener('pointerdown', unlockOnce, true);
  window.removeEventListener('keydown', unlockOnce, true);
};
window.addEventListener('pointerdown', unlockOnce, { capture: true, passive: true });
window.addEventListener('keydown', unlockOnce, { capture: true });

brandPill.addEventListener('click', () => manager.goTo(0));

window.addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') {
    const on = sound.toggle();
    audioBtn.setAttribute('aria-pressed', String(on));
  } else if (e.key === 'ArrowRight') {
    manager.next();
  } else if (e.key === 'ArrowLeft') {
    manager.prev();
  } else if (['1', '2', '3', '4', '5', '6'].includes(e.key)) {
    manager.goTo(parseInt(e.key, 10) - 1);
  }
});

window.addEventListener('pointermove', (e) => {
  cursorOrb.classList.add('visible');
  cursorOrb.style.left = `${e.clientX}px`;
  cursorOrb.style.top = `${e.clientY}px`;
  cursorOrb.classList.toggle('active', Boolean(e.target.closest('button, a')));
  sparks.setPointer(e.clientX, e.clientY);
}, { passive: true });
document.addEventListener('pointerleave', () => cursorOrb.classList.remove('visible'));

// Full-frame ULTRA-FINE (68,400+ pinpoint grains) particle disintegration on background taps
// (leaves navigation buttons, constellation dots, audio toggle & Celebrate responsive)
document.addEventListener('click', (e) => {
  if (fullMorph.active) return;
  if (e.target.closest('button, a, #brand-pill, .hud-top, #audio-toggle, #constellation-nav, .p456-celebrate-spot, .magic-btn, .hotspot-portal, .s01-mobile-cta, .scene-cta-row')) return;
  sound.unlockFromGesture();
  fullMorph.trigger(e.clientX || window.innerWidth * 0.5, e.clientY || window.innerHeight * 0.5, manager.activeIndex);
}, { passive: true });

let resizeRaf = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    sparks.resize();
    fullMorph.resize();
    manager.resize();
  });
});

window.__MOONLIT__ = { manager, camera, sound, perf, worldCanvas, fullMorph };

let last = performance.now();
let elapsed = 0;
let pageHidden = document.hidden;
document.addEventListener('visibilitychange', () => {
  pageHidden = document.hidden;
  if (!pageHidden) last = performance.now();
});

function loop(now) {
  requestAnimationFrame(loop);
  if (pageHidden) return;
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  elapsed += dt;
  perf.sample(dt);
  camera.update(dt);
  manager.render(dt, elapsed);
  sparks.update(dt, elapsed);
  fullMorph.update(dt, elapsed);
}

async function boot() {
  try {
    sound.preload?.();
    await manager.start(0);
    loadingScreen.classList.add('fade-out');
    requestAnimationFrame(loop);
  } catch (err) {
    console.error('[Moonlit Realm] Boot error:', err);
    loadingScreen.querySelector('.loader-sub').textContent = err?.message || 'Unable to initialize scene — please hard-refresh (Ctrl+Shift+R).';
  }
}

boot();
