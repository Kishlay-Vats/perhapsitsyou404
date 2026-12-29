/**
 * Volumetric Ring-Portal Transition Controller
 * Drives cinematic concentric ring bursts & mist dives between scenes.
 */
export class TransitionController {
  constructor(veilEl, sound, sparks) {
    this.veilEl = veilEl;
    this.sound = sound;
    this.sparks = sparks;
    this.busy = false;
  }

  async run(swapCallback) {
    if (this.busy) return;
    this.busy = true;
    this.sound.playPortalWhoosh();
    // Exact original line recovered from transcript_full.jsonl (step 39, 2026-12-28T17:49:14Z)
    // (large CSS rings/portal remain hidden in main.css per strict restriction)
    this.sparks.spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.5, 36, ['#f048e0', '#ffd452', '#a855f7', '#c8f92e']);

    await this._wait(440);
    if (typeof swapCallback === 'function') {
      await swapCallback();
    }
    await this._wait(260);
    await this._wait(350);
    this.busy = false;
  }

  _wait(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }
}
