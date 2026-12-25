/**
 * Mobile-First Synced Audio Manager ("để dành cho em — Dangrangto")
 *
 * Built specifically for rock-solid iOS Safari & Android Chrome autoplay:
 * 1. Maintains ONE persistent `<audio preload="auto" playsinline>` element (never recreated on tap).
 * 2. Direct HTMLAudioElement output (NO `createMediaElementSource` on mobile so iOS silent-switch
 *    or suspended AudioContext never mutes playback).
 * 3. Synchronous Mute-Unlock in Intro `onPointerDown` / `onTouchStart`:
 *    `audio.muted = true; audio.play()` captures playback permission immediately;
 *    upon 100% hold ignite, seeks to 80.0s (when `readyState >= 1`) and sets `audio.muted = false`.
 * 4. 100% fallback safety net: if `audio.paused` is still true after entering 3D while
 *    `userWantsMusic === true`, any first tap (`pointerdown` / `touchstart` / `click`) starts playback
 *    synchronously and unregisters itself once playing.
 * 5. True speaker state sync: listens to native `<audio>` `play` / `playing` / `pause` / `volumechange`
 *    events so the HUD speaker icon reflects real audible playback (never false-positive).
 */

export type AudioMood = 'chorus' | 'outro';
export const TRACK_LABEL = '♪ để dành cho em — Dangrangto';

type Mode = 'idle' | 'file' | 'synth';
type Listener = (muted: boolean) => void;

const BGM_SOURCES = ['/music/bgm.m4a', '/music/bgm.mp3'] as const;
const FILE_VOLUME = 0.56;
const SYNTH_VOLUME = 0.34;

// Exact phrase timestamps in `/music/bgm.m4a` (duration ~293.1s / 04:53)
const CHORUS_1_START = 80.0;
const CHORUS_1_END = 142.5;
const CHORUS_2_START = 194.0;
const CHORUS_2_END = 259.0;
const OUTRO_START = 259.0;

/* ---------- Fallback Lo-fi Rhodes Synth (ONLY on media error) -------- */
interface BarScore {
  chord: number[];
  melody: [number, number, number][];
}

const LOFI_PROGRESSION: BarScore[] = [
  { chord: [53, 57, 60, 64, 67], melody: [[0.5, 76, 1.4], [2.25, 74, 0.9], [3.25, 72, 1.1]] },
  { chord: [52, 55, 59, 62, 67], melody: [[0.75, 71, 1.5], [2.5, 74, 1.3]] },
  { chord: [50, 53, 57, 60, 64], melody: [[0.5, 72, 1.2], [2.0, 69, 1.0], [3.25, 71, 0.9]] },
  { chord: [48, 55, 59, 62, 64], melody: [[0.5, 74, 1.8], [2.75, 72, 1.2]] },
  { chord: [46, 53, 57, 62, 65], melody: [[0.5, 77, 1.3], [2.0, 76, 1.1], [3.25, 74, 0.9]] },
  { chord: [45, 52, 55, 59, 64], melody: [[0.5, 72, 1.7], [2.5, 71, 1.3]] },
  { chord: [43, 53, 57, 58, 62], melody: [[0.5, 74, 1.2], [2.0, 72, 1.0], [3.15, 69, 1.0]] },
  { chord: [48, 55, 58, 62, 65], melody: [[0.5, 72, 1.4], [2.25, 74, 1.6]] },
];

interface ScheduledEvent {
  time: number;
  kind: 'chord' | 'note';
  notes: number[];
  dur: number;
}

const BEAT_SEC = 0.86;

function buildLofiScore(): { events: ScheduledEvent[]; length: number } {
  const events: ScheduledEvent[] = [];
  let t = 0;
  for (const bar of LOFI_PROGRESSION) {
    events.push({ time: t, kind: 'chord', notes: bar.chord, dur: BEAT_SEC * 3.7 });
    events.push({ time: t + BEAT_SEC * 2.5, kind: 'chord', notes: bar.chord.slice(1), dur: BEAT_SEC * 1.4 });
    for (const [offset, midi, durBeats] of bar.melody) {
      events.push({ time: t + offset * BEAT_SEC, kind: 'note', notes: [midi], dur: durBeats * BEAT_SEC });
    }
    t += BEAT_SEC * 4;
  }
  events.sort((a, b) => a.time - b.time);
  return { events, length: t };
}

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class AudioManager {
  private mode: Mode = 'idle';
  private mood: AudioMood = 'chorus';
  private userWantsMusic = true;
  private hasIgnited = false;
  private outroPlayedOnce = false;

  // Single persistent HTMLAudioElement (direct output, NO createMediaElementSource)
  private audio: HTMLAudioElement | null = null;
  private sourceIndex = 0;
  private pendingSeek: number | null = CHORUS_1_START;
  private watchTimer: number | null = null;

  // Global first-tap fallback listener if playback was blocked on ignite
  private fallbackArmed = false;
  private readonly onFallbackGesture = () => {
    if (!this.userWantsMusic || !this.hasIgnited) {
      this.disarmGlobalFallback();
      return;
    }
    if (this.mode === 'synth') {
      if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
      this.disarmGlobalFallback();
      this.emitState();
      return;
    }
    const a = this.ensureAudio();
    if (!a) return;
    if (!a.paused && !a.muted) {
      this.disarmGlobalFallback();
      this.emitState();
      return;
    }
    // Synchronous play inside tap gesture
    a.muted = false;
    this.trySetVolume(a, FILE_VOLUME);
    this.seekIfReady(a, this.pendingSeek ?? (this.mood === 'outro' ? OUTRO_START : CHORUS_1_START));
    const p = a.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        if (!a.paused && !a.muted) this.disarmGlobalFallback();
        this.emitState();
      }).catch(() => {
        this.emitState();
      });
    }
    this.emitState();
  };

  // Fallback Web Audio Lo-fi synth (ONLY created if all audio files emit `error`)
  private ctx: AudioContext | null = null;
  private synthMaster: GainNode | null = null;
  private synthBus: GainNode | null = null;
  private schedulerId: number | null = null;
  private synthMuted = false;
  private score = buildLofiScore();
  private cursor = 0;
  private loopStart = 0;

  private listeners = new Set<Listener>();
  private lastEmittedMuted: boolean | null = null;
  private visibilityBound = false;

  constructor() {
    // Pre-create the single `<audio>` element early on browser load so metadata buffers during Intro
    if (typeof document !== 'undefined') {
      this.ensureAudio();
    }
  }

  /**
   * Call SYNCHRONOUSLY as the first line of `onPointerDown` / `onTouchStart` on the Intro Heart button.
   * Uses Way A (Mute-unlock): `audio.muted = true; audio.play()` grabs mobile playback permission immediately.
   */
  unlockAndPlayFromGesture() {
    this.bindVisibility();

    if (this.mode === 'synth') {
      if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
      this.emitState();
      return;
    }

    const a = this.ensureAudio();
    if (!a) return;

    if (!this.hasIgnited) {
      // Way A: silent unlock while finger is holding the heart ring
      a.muted = true;
      if (a.readyState >= 1) {
        if (a.currentTime < CHORUS_1_START - 2 || a.currentTime >= CHORUS_2_END) {
          this.safeSeek(a, CHORUS_1_START);
        }
        this.pendingSeek = null;
      } else {
        this.pendingSeek = CHORUS_1_START;
      }

      if (a.paused) {
        try {
          const p = a.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch {
          /* handled by fallback on ignite */
        }
      }
      return;
    }

    // Already ignited and user wants music: synchronously resume if paused
    if (this.userWantsMusic) {
      a.muted = false;
      this.trySetVolume(a, FILE_VOLUME);
      if (a.paused) {
        try {
          const p = a.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch {
          /* noop */
        }
      }
      this.emitState();
    }
  }

  /** Called if user lifts their finger from the Intro Heart BEFORE reaching 100%. */
  cancelUnlockHold() {
    if (this.hasIgnited) return;
    if (this.audio && !this.audio.paused) {
      try {
        this.audio.pause();
      } catch {
        /* noop */
      }
    }
    this.emitState();
  }

  /**
   * Called at 100% Intro Heart ignite when transitioning into the 3D Christmas Tree.
   * Unmutes the already-unlocked `<audio>`, seeks to 80.0s (once `readyState >= 1`), and arms
   * the global first-tap safety net if the browser still kept `<audio>` paused.
   */
  revealPlaybackAfterIgnite() {
    this.hasIgnited = true;
    this.userWantsMusic = true;
    this.bindVisibility();

    if (this.mode === 'synth') {
      this.synthMuted = false;
      if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
      if (this.synthMaster && this.ctx) {
        this.synthMaster.gain.setTargetAtTime(SYNTH_VOLUME, this.ctx.currentTime, 0.12);
      }
      this.emitState();
      return;
    }

    const a = this.ensureAudio();
    if (!a) return;

    this.trySetVolume(a, FILE_VOLUME);
    this.seekIfReady(a, CHORUS_1_START);
    a.muted = false;

    if (a.paused) {
      try {
        const p = a.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (!a.paused && !a.muted) this.disarmGlobalFallback();
            this.emitState();
          }).catch(() => {
            this.armGlobalFallback();
            this.emitState();
          });
        }
      } catch {
        this.armGlobalFallback();
      }
      // Also arm fallback immediately if still paused synchronously
      if (a.paused) this.armGlobalFallback();
    } else {
      this.disarmGlobalFallback();
    }

    this.emitState();
  }

  /** Backward-compatible alias */
  start() {
    this.unlockAndPlayFromGesture();
  }

  /** Switches mood between `chorus` (80s->142.5s->194s->259s) and `outro` (259s->end). */
  setAudioMood(nextMood: AudioMood, force = false) {
    if (nextMood === 'outro') {
      if (this.outroPlayedOnce && !force) return;
      this.outroPlayedOnce = true;
      this.mood = 'outro';
      if (this.audio && this.mode === 'file') {
        this.seekIfReady(this.audio, OUTRO_START);
      } else {
        this.pendingSeek = OUTRO_START;
      }
      return;
    }

    this.mood = 'chorus';
    if (this.audio && this.mode === 'file') {
      const t = this.audio.currentTime;
      if (this.audio.readyState < 1 || t < CHORUS_1_START || t >= CHORUS_2_END || (t >= CHORUS_1_END && t < CHORUS_2_START)) {
        this.seekIfReady(this.audio, CHORUS_1_START);
      }
    } else {
      this.pendingSeek = CHORUS_1_START;
    }
  }

  /** Triggered automatically ONCE on Chapter 6, 3D Heart mode, or Finale. */
  switchToOutroMoment(force = false) {
    this.setAudioMood('outro', force);
  }

  /**
   * True speaker button toggle (synchronous inside click handler):
   * - If currently audibly playing -> user actively turns off (`userWantsMusic = false`, pause & mute).
   * - If currently silent/blocked -> user actively turns on (`userWantsMusic = true`, unmute & play).
   */
  toggleMute(): boolean {
    this.bindVisibility();
    const currentlySilent = this.isMuted();

    if (this.mode === 'synth') {
      const nextMuted = !currentlySilent;
      this.userWantsMusic = !nextMuted;
      this.synthMuted = nextMuted;
      if (!nextMuted && this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      if (this.synthMaster && this.ctx) {
        const now = this.ctx.currentTime;
        this.synthMaster.gain.cancelScheduledValues(now);
        this.synthMaster.gain.setTargetAtTime(nextMuted ? 0 : SYNTH_VOLUME, now, 0.14);
      }
      this.emitState();
      return this.isMuted();
    }

    const a = this.ensureAudio();
    if (!a) return true;

    if (!currentlySilent) {
      // User explicitly mutes music
      this.userWantsMusic = false;
      this.disarmGlobalFallback();
      a.muted = true;
      try {
        a.pause();
      } catch {
        /* noop */
      }
      this.emitState();
      return this.isMuted();
    }

    // User explicitly turns music ON (synchronous play inside button click!)
    this.hasIgnited = true;
    this.userWantsMusic = true;
    a.muted = false;
    this.trySetVolume(a, FILE_VOLUME);

    const target = this.mood === 'outro' ? OUTRO_START : CHORUS_1_START;
    if (a.readyState >= 1) {
      if (
        this.pendingSeek !== null ||
        (this.mood === 'chorus' && (a.currentTime < CHORUS_1_START - 1 || a.currentTime >= CHORUS_2_END))
      ) {
        this.safeSeek(a, this.pendingSeek ?? target);
        this.pendingSeek = null;
      }
    } else {
      this.pendingSeek = target;
    }

    try {
      const p = a.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (!a.paused && !a.muted) this.disarmGlobalFallback();
          this.emitState();
        }).catch(() => {
          this.armGlobalFallback();
          this.emitState();
        });
      }
    } catch {
      this.armGlobalFallback();
    }

    this.emitState();
    return this.isMuted();
  }

  /**
   * Reflects REAL playback state:
   * Returns `false` (speaker ON) ONLY when audio is genuinely running audibly (`!paused && !muted`).
   */
  isMuted(): boolean {
    if (this.mode === 'synth') {
      return this.synthMuted || !this.userWantsMusic;
    }
    if (this.mode === 'file' && this.audio) {
      return this.audio.paused || this.audio.muted || !this.userWantsMusic;
    }
    return true;
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    // Sync subscriber immediately with real state
    fn(this.isMuted());
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emitState() {
    const mutedNow = this.isMuted();
    if (this.lastEmittedMuted === mutedNow) return;
    this.lastEmittedMuted = mutedNow;
    this.listeners.forEach((fn) => fn(mutedNow));
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof document === 'undefined') return null;
    if (this.audio) return this.audio;
    if (this.mode === 'synth') return null;

    this.mode = 'file';
    this.sourceIndex = 0;

    const a = document.createElement('audio');
    a.preload = 'auto';
    a.loop = false;
    a.muted = true; // Starts muted until ignited so mute-unlock never leaks sound early
    a.setAttribute('playsinline', '');
    a.setAttribute('webkit-playsinline', '');
    this.trySetVolume(a, FILE_VOLUME);

    const handleReadyForSeek = () => {
      if (this.audio !== a) return;
      if (this.pendingSeek !== null) {
        const target = this.pendingSeek;
        this.pendingSeek = null;
        this.safeSeek(a, target);
      }
    };

    a.addEventListener('loadedmetadata', handleReadyForSeek);
    a.addEventListener('canplay', handleReadyForSeek);
    a.addEventListener('timeupdate', () => this.checkPhraseBoundary());

    // Keep speaker icon 100% truthful with native playback events
    a.addEventListener('play', () => this.emitState());
    a.addEventListener('playing', () => {
      if (!a.muted && this.hasIgnited) this.disarmGlobalFallback();
      this.emitState();
    });
    a.addEventListener('pause', () => {
      if (this.hasIgnited && this.userWantsMusic && !document.hidden) {
        this.armGlobalFallback();
      }
      this.emitState();
    });
    a.addEventListener('volumechange', () => this.emitState());

    a.addEventListener('ended', () => {
      if (this.audio !== a) return;
      // After outro monologue ends (~04:53), return smoothly to chorus (01:20)
      this.mood = 'chorus';
      this.safeSeek(a, CHORUS_1_START);
      if (this.userWantsMusic && this.hasIgnited) {
        a.muted = false;
        void a.play().catch(() => this.armGlobalFallback());
      }
      this.emitState();
    });

    // ONLY fall back to next file / Web Audio synth on genuine media `error`
    a.addEventListener('error', () => {
      if (this.audio !== a) return;
      const nextIdx = this.sourceIndex + 1;
      if (nextIdx < BGM_SOURCES.length) {
        this.sourceIndex = nextIdx;
        this.pendingSeek = this.mood === 'outro' ? OUTRO_START : CHORUS_1_START;
        a.src = BGM_SOURCES[nextIdx];
        a.load();
        if (this.hasIgnited && this.userWantsMusic) {
          a.muted = false;
          void a.play().catch(() => this.armGlobalFallback());
        }
        return;
      }
      this.teardownAudioElement();
      this.startSynth();
    });

    a.src = BGM_SOURCES[0];
    this.audio = a;

    if (this.watchTimer !== null) window.clearInterval(this.watchTimer);
    this.watchTimer = window.setInterval(() => this.checkPhraseBoundary(), 200);

    return a;
  }

  private teardownAudioElement() {
    if (this.watchTimer !== null) {
      window.clearInterval(this.watchTimer);
      this.watchTimer = null;
    }
    this.disarmGlobalFallback();
    try {
      this.audio?.pause();
      this.audio?.removeAttribute('src');
      this.audio?.load();
    } catch {
      /* noop */
    }
    this.audio = null;
  }

  private trySetVolume(a: HTMLAudioElement, vol: number) {
    try {
      a.volume = vol;
    } catch {
      /* iOS Safari keeps audio.volume read-only */
    }
  }

  private safeSeek(a: HTMLAudioElement, targetSec: number) {
    try {
      const dur = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : 293;
      const clamped = Math.max(0, Math.min(targetSec, Math.max(0, dur - 0.5)));
      a.currentTime = clamped;
    } catch {
      this.pendingSeek = targetSec;
    }
  }

  private seekIfReady(a: HTMLAudioElement, targetSec: number) {
    if (a.readyState >= 1) {
      this.pendingSeek = null;
      this.safeSeek(a, targetSec);
    } else {
      this.pendingSeek = targetSec;
    }
  }

  private checkPhraseBoundary() {
    const a = this.audio;
    if (!a || this.mode !== 'file' || a.paused || a.readyState < 1) return;

    const t = a.currentTime;
    if (this.mood === 'chorus') {
      // Skip middle fast-rap verse: 02:22.5 -> 03:14.0
      if (t >= CHORUS_1_END && t < CHORUS_2_START - 2) {
        this.safeSeek(a, CHORUS_2_START);
        return;
      }
      // Loop back before outro monologue: 04:19.0 -> 01:20.0
      if (t >= CHORUS_2_END) {
        this.safeSeek(a, CHORUS_1_START);
      }
    }
  }

  private armGlobalFallback() {
    if (this.fallbackArmed || typeof window === 'undefined') return;
    if (!this.userWantsMusic || !this.hasIgnited) return;
    this.fallbackArmed = true;
    window.addEventListener('pointerdown', this.onFallbackGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', this.onFallbackGesture, { capture: true, passive: true });
    window.addEventListener('click', this.onFallbackGesture, { capture: true });
  }

  private disarmGlobalFallback() {
    if (!this.fallbackArmed || typeof window === 'undefined') return;
    this.fallbackArmed = false;
    window.removeEventListener('pointerdown', this.onFallbackGesture, { capture: true });
    window.removeEventListener('touchstart', this.onFallbackGesture, { capture: true });
    window.removeEventListener('click', this.onFallbackGesture, { capture: true });
  }

  /* ---------- Fallback Lo-fi Rhodes Web Audio Synth (error only) ------- */
  private startSynth() {
    if (this.mode === 'synth' || this.schedulerId !== null) return;
    this.mode = 'synth';
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;

    try {
      this.ctx = this.ctx ?? new Ctor();
      const ctx = this.ctx;
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});

      this.synthMuted = !this.userWantsMusic || !this.hasIgnited;
      this.synthMaster = ctx.createGain();
      this.synthMaster.gain.value = this.synthMuted ? 0 : SYNTH_VOLUME;
      this.synthMaster.connect(ctx.destination);

      const warmthFilter = ctx.createBiquadFilter();
      warmthFilter.type = 'lowpass';
      warmthFilter.frequency.value = 1950;
      warmthFilter.connect(this.synthMaster);

      this.synthBus = ctx.createGain();
      this.synthBus.gain.value = 1;
      this.synthBus.connect(warmthFilter);

      this.cursor = 0;
      this.loopStart = ctx.currentTime + 0.18;
      this.schedulerId = window.setInterval(() => this.scheduleSynth(), 140);
      this.scheduleSynth();
      this.emitState();
    } catch {
      /* audio is optional */
    }
  }

  private scheduleSynth() {
    const ctx = this.ctx;
    if (!ctx || !this.synthBus) return;
    const ahead = ctx.currentTime + 0.75;
    const { events, length } = this.score;

    if (this.loopStart + (events[this.cursor]?.time ?? 0) < ctx.currentTime - 1.2) {
      this.loopStart = ctx.currentTime + 0.12;
      this.cursor = 0;
    }

    while (true) {
      if (this.cursor >= events.length) {
        this.cursor = 0;
        this.loopStart += length;
      }
      const ev = events[this.cursor];
      const t = this.loopStart + ev.time;
      if (t > ahead) break;
      if (t >= ctx.currentTime - 0.05) {
        if (ev.kind === 'chord') {
          const isGhost = ev.notes.length <= 4;
          ev.notes.forEach((midi, idx) => {
            const strumDelay = idx * 0.024;
            const velocity = isGhost ? 0.065 : idx === 0 ? 0.13 : 0.095;
            this.playRhodesKey(t + strumDelay, midiToFreq(midi), ev.dur, velocity);
          });
        } else {
          this.playRhodesKey(t, midiToFreq(ev.notes[0]), ev.dur, 0.115);
        }
      }
      this.cursor++;
    }
  }

  private playRhodesKey(t: number, freq: number, dur: number, peak: number) {
    const ctx = this.ctx!;
    const out = ctx.createGain();
    out.gain.value = 1;
    out.connect(this.synthBus!);

    const release = Math.max(1.5, dur + 0.9);
    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.value = freq;

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, t);
    bodyGain.gain.exponentialRampToValueAtTime(peak, t + 0.018);
    bodyGain.gain.exponentialRampToValueAtTime(peak * 0.45, t + dur * 0.65);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + release);

    body.connect(bodyGain);
    bodyGain.connect(out);
    body.start(t);
    body.stop(t + release + 0.06);

    const cleanupMs = (t - ctx.currentTime + release + 0.4) * 1000;
    window.setTimeout(() => {
      try {
        body.disconnect();
        bodyGain.disconnect();
        out.disconnect();
      } catch {
        /* noop */
      }
    }, Math.max(100, cleanupMs));
  }

  private bindVisibility() {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      try {
        if (document.hidden) {
          this.audio?.pause();
          if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend().catch(() => {});
        } else {
          if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
          if (this.mode === 'file' && this.audio && this.hasIgnited && this.userWantsMusic) {
            this.audio.muted = false;
            void this.audio.play().catch(() => this.armGlobalFallback());
          }
        }
      } catch {
        /* noop */
      }
    });
  }
}

export const audioManager = new AudioManager();

export function switchToOutroMoment(force = false) {
  audioManager.switchToOutroMoment(force);
}

export function setAudioMood(mood: AudioMood, force = false) {
  audioManager.setAudioMood(mood, force);
}
