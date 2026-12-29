/**
 * Unified Scene Manager for all 6 chapters of MISSWISS: The Moonlit Realm.
 */
export const SCENE_META = [
  { id: 0, code: '01', title: 'The Entrance' },
  { id: 1, code: '02', title: 'The World Builder' },
  { id: 2, code: '03', title: 'The Exploration' },
  { id: 3, code: '04', title: 'The Mischief' },
  { id: 4, code: '05', title: 'The Appreciation Chapter' },
  { id: 5, code: '06', title: 'The Birthday Finale' },
];

export class SceneManager {
  constructor({ transitions, navEl, brandPill, announcer, morph }) {
    this.transitions = transitions;
    this.navEl = navEl;
    this.brandPill = brandPill;
    this.announcer = announcer;
    this.morph = morph || null;
    this.scenes = [];
    this.activeIndex = -1;
    this._dots = [];
    this._buildNav();
  }

  _buildNav() {
    this.navEl.innerHTML = '';
    this._dots = SCENE_META.map((meta, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'constellation-dot';
      btn.title = `${meta.code} — ${meta.title}`;
      btn.setAttribute('aria-label', `Go to scene ${meta.code}: ${meta.title}`);
      btn.addEventListener('click', () => this.goTo(idx));
      this.navEl.appendChild(btn);
      return btn;
    });
  }

  register(index, scene) {
    this.scenes[index] = scene;
  }

  get activeScene() {
    return this.scenes[this.activeIndex] || null;
  }

  async start(initialIndex = 0) {
    this.activeIndex = initialIndex;
    if (this.morph) { this.morph.clear(); this.morph.preloadScene(initialIndex); }
    if (this.transitions && this.transitions.sparks && this.transitions.sparks.setSceneMood) {
      this.transitions.sparks.setSceneMood(initialIndex);
    }
    const s = this.scenes[initialIndex];
    if (s) {
      if (s.init && !s.ready) await s.init();
      s.mount();
    }
    this._syncHud();
  }

  async goTo(index) {
    if (index < 0 || index >= SCENE_META.length) return;
    if (index === this.activeIndex) return;
    const target = this.scenes[index];
    if (!target) return;
    const prevIdx = this.activeIndex;

    // True IGLOO-style Page A -> 68,400 tiny particles -> Page B morph across EVERY route!
    if (this.morph && typeof this.morph.transition === 'function') {
      if (this.morph.active) return;
      if (this.transitions && this.transitions.sound) this.transitions.sound.playPortalWhoosh();
      await this.morph.transition(prevIdx, index, async () => {
        const prev = this.scenes[this.activeIndex];
        if (prev && prev.unmount) prev.unmount();
        if (target.init && !target.ready) await target.init();
        this.activeIndex = index;
        if (this.transitions && this.transitions.sparks && this.transitions.sparks.setSceneMood) {
          this.transitions.sparks.setSceneMood(index);
        }
        target.mount();
        this._syncHud();
      });
      return;
    }

    await this.transitions.run(async () => {
      const prev = this.scenes[this.activeIndex];
      if (prev && prev.unmount) prev.unmount();

      if (target.init && !target.ready) await target.init();
      this.activeIndex = index;
      if (this.transitions && this.transitions.sparks && this.transitions.sparks.setSceneMood) {
        this.transitions.sparks.setSceneMood(index);
      }
      target.mount();
      this._syncHud();
    });
  }

  next() {
    if (this.activeIndex < SCENE_META.length - 1) {
      return this.goTo(this.activeIndex + 1);
    }
  }

  prev() {
    if (this.activeIndex > 0) {
      return this.goTo(this.activeIndex - 1);
    }
  }

  _syncHud() {
    const meta = SCENE_META[this.activeIndex];
    this._dots.forEach((dot, i) => {
      dot.classList.toggle('active', i === this.activeIndex);
      dot.setAttribute('aria-current', i === this.activeIndex ? 'step' : 'false');
    });
    if (this.brandPill && meta) {
      this.brandPill.title = `Scene ${meta.code} — ${meta.title}`;
      const isTx404 = this.activeIndex === 0;
      if (isTx404) {
        if (!this.brandPill.classList.contains('tx404-mode')) {
          this.brandPill.classList.add('tx404-mode');
          this.brandPill.setAttribute('aria-label', 'Incoming Transmission 404 — Live');
          this.brandPill.innerHTML =
            '<span class="tx404-scan" aria-hidden="true"></span>' +
            '<span class="tx404-top">' +
              '<span class="tx404-signal">' +
                '<span class="brand-dot tx404-dot"></span>' +
                '<span class="tx404-kicker">INCOMING TRANSMISSION</span>' +
              '</span>' +
              '<span class="tx404-live">LIVE</span>' +
            '</span>' +
            '<span class="tx404-main">TRANSMISSION <span class="tx404-code" data-code="404">404</span></span>' +
            '<span class="tx404-sub">SOURCE: UNKNOWN &middot; DESTINATION: MISSWISS</span>';
        }
      } else if (this.brandPill.classList.contains('tx404-mode')) {
        this.brandPill.classList.remove('tx404-mode');
        this.brandPill.removeAttribute('aria-label');
        this.brandPill.innerHTML =
          '<span class="brand-dot"></span>' +
          '<span class="brand-name">THE MOONLIT REALM</span>';
      }
      // Scenes 03–06 artworks already include the painted top-left pill
      this.brandPill.style.opacity = this.activeIndex >= 2 ? '0' : '1';
      this.brandPill.style.pointerEvents = this.activeIndex >= 2 ? 'none' : 'auto';
    }
    if (this.announcer && meta) {
      this.announcer.textContent = `Scene ${meta.code}: ${meta.title}`;
    }
  }

  resize() {
    const s = this.activeScene;
    if (s && s.resize) s.resize();
  }

  render(dt, time) {
    const s = this.activeScene;
    if (s && s.render) s.render(dt, time);
  }
}
