/**
 * Single-Source Continuous Background Music Engine
 * Plays ONLY the uploaded MP3 track (moonlit_bgm.mp3) with:
 * - Sample-accurate gapless looping via Web Audio API AudioBufferSourceNode
 *   (single-element HTMLAudioElement fallback if decode fails).
 * - Zero voiceovers, narration, generated music, SFX, or ambient sounds.
 * - Never restarts on scene changes; prevents duplicate audio instances.
 * - Starts automatically on the visitor's first user interaction.
 * - Simple mute/unmute toggle preserving playback position.
 */
const BGM_URL = './public/assets/audio/moonlit_bgm.mp3';

export class SoundEngine {
  constructor(options = {}) {
    this.bgmUrl = options.bgmUrl || BGM_URL;

    this.ctx = null;
    this.musicGain = null;

    this.enabled = true;
    this.musicVolume = 0.65;
    this._userMuted = false;

    this._rawBgmBytes = null;
    this._bgmBuffer = null;
    this._bgmLoadPromise = null;
    this._bgmSource = null;
    this._bgmStarted = false;
    this._bgmStartTime = 0;
    this._bgmOffset = 0;
    this._bgmFallbackEl = null;
    this._bgmMode = 'none'; // 'none' | 'webaudio' | 'htmlaudio'
    this._preloadPromise = null;
    this._listeners = new Set();
  }

  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  _emit() {
    const active = this.enabled && !this._userMuted;
    const status = this.getStatus();
    this._listeners.forEach((fn) => fn(active, status));
  }

  getStatus() {
    const dur = this._bgmBuffer
      ? this._bgmBuffer.duration
      : Number.isFinite(this._bgmFallbackEl?.duration)
        ? this._bgmFallbackEl.duration
        : 0;
    return {
      enabled: this.enabled && !this._userMuted,
      musicMode: this._bgmMode,
      musicStarted: this._bgmStarted,
      musicLoop: this._bgmSource ? Boolean(this._bgmSource.loop) : Boolean(this._bgmFallbackEl?.loop),
      musicDuration: dur,
      musicTime: this.getMusicTime(),
      contextState: this.ctx ? this.ctx.state : 'uninitialized',
      duplicateSources: this._bgmSource && this._bgmFallbackEl ? 2 : this._bgmStarted ? 1 : 0,
      hasAudioSourceOnly: true,
    };
  }

  getMusicTime() {
    if (this._bgmMode === 'webaudio' && this._bgmStarted && this.ctx && this._bgmBuffer) {
      const dur = this._bgmBuffer.duration || 1;
      const elapsed = Math.max(0, this.ctx.currentTime - this._bgmStartTime + this._bgmOffset);
      return elapsed % dur;
    }
    if (this._bgmMode === 'htmlaudio' && this._bgmFallbackEl) {
      return Number(this._bgmFallbackEl.currentTime || 0);
    }
    return 0;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.0001;
      this.musicGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  _applyMusicGain(rampSeconds = 0.25) {
    const active = this.enabled && !this._userMuted;
    const target = active ? this.musicVolume : 0.0001;

    if (this.ctx && this.musicGain) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(Math.max(0.0001, this.musicGain.gain.value), now);
      this.musicGain.gain.linearRampToValueAtTime(Math.max(0.0001, target), now + Math.max(0.04, rampSeconds));
    }

    if (this._bgmFallbackEl) {
      this._bgmFallbackEl.volume = active ? Math.min(1, Math.max(0, this.musicVolume)) : 0;
      if (active && this._bgmFallbackEl.paused && this._bgmStarted) {
        this._bgmFallbackEl.play().catch(() => {});
      } else if (!active && !this._bgmFallbackEl.paused) {
        this._bgmFallbackEl.pause();
      }
    }
  }

  preload() {
    if (this._preloadPromise) return this._preloadPromise;
    this._preloadPromise = (async () => {
      try {
        const res = await fetch(this.bgmUrl, { cache: 'force-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const arrayBuf = await res.arrayBuffer();
        this._rawBgmBytes = arrayBuf;
        if (this.ctx && !this._bgmBuffer) {
          this._bgmBuffer = await this.ctx.decodeAudioData(arrayBuf.slice(0));
        }
      } catch (err) {
        console.warn('[SoundEngine] BGM preload warning:', err?.message || err);
      }
    })();
    return this._preloadPromise;
  }

  async _ensureMusicStarted() {
    if (this._bgmStarted) return true;
    if (this._bgmLoadPromise) return this._bgmLoadPromise;

    this._bgmLoadPromise = (async () => {
      const hasCtx = this._ensureContext();
      if (hasCtx) {
        try {
          if (!this._bgmBuffer) {
            let bytes = this._rawBgmBytes;
            if (!bytes) {
              const res = await fetch(this.bgmUrl);
              if (!res.ok) throw new Error(`BGM HTTP ${res.status}`);
              bytes = await res.arrayBuffer();
              this._rawBgmBytes = bytes;
            }
            this._bgmBuffer = await this.ctx.decodeAudioData(bytes.slice(0));
          }

          if (this._bgmSource) {
            try { this._bgmSource.stop(); } catch {}
            this._bgmSource.disconnect();
            this._bgmSource = null;
          }

          const src = this.ctx.createBufferSource();
          src.buffer = this._bgmBuffer;
          src.loop = true; // Sample-accurate gapless looping
          src.loopStart = 0;
          src.loopEnd = this._bgmBuffer.duration;
          src.connect(this.musicGain);

          this._bgmStartTime = this.ctx.currentTime;
          this._bgmOffset = 0;
          src.start(0, 0);

          this._bgmSource = src;
          this._bgmMode = 'webaudio';
          this._bgmStarted = true;
          this._applyMusicGain(0.5);
          this._emit();
          return true;
        } catch (err) {
          console.warn('[SoundEngine] Web Audio decode fallback to HTMLAudio:', err?.message || err);
        }
      }

      // Single-element HTML5 Audio fallback (prevents duplicate instances)
      try {
        if (!this._bgmFallbackEl) {
          const el = new Audio(this.bgmUrl);
          el.loop = true;
          el.preload = 'auto';
          el.addEventListener('error', () => {
            console.warn('[SoundEngine] HTMLAudio BGM failed to load.');
          });
          this._bgmFallbackEl = el;
        }
        this._bgmFallbackEl.volume = !this._userMuted ? this.musicVolume : 0;
        this._bgmMode = 'htmlaudio';
        this._bgmStarted = true;
        await this._bgmFallbackEl.play();
        this._emit();
        return true;
      } catch (err) {
        console.warn('[SoundEngine] Autoplay blocked or failed:', err?.message || err);
        this._bgmStarted = false;
        this._bgmLoadPromise = null;
        return false;
      }
    })();

    return this._bgmLoadPromise;
  }

  unlockFromGesture() {
    if (this._userMuted) return;
    if (!this._ensureContext()) return;
    if (!this._bgmStarted) {
      this._ensureMusicStarted();
    } else {
      this._applyMusicGain(0.25);
    }
  }

  toggle() {
    this._ensureContext();
    if (!this._userMuted && this.enabled) {
      this._userMuted = true;
      this.enabled = false;
      this._applyMusicGain(0.2);
    } else {
      this._userMuted = false;
      this.enabled = true;
      if (!this._bgmStarted) {
        this._ensureMusicStarted();
      } else {
        this._applyMusicGain(0.3);
      }
    }
    this._emit();
    return this.enabled && !this._userMuted;
  }

  // Strictly NO-OP: the uploaded MP3 is the complete and ONLY audio source.
  playChime() {}
  playPandaBoop() {}
  playPortalWhoosh() {}
  playMischiefGlitch() {}
  playFireworkPop() {}
}
