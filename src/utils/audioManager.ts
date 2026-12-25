/**
 * Synced Christmas Audio Manager ("để dành cho em — Dangrangto")
 * - Directly uses `<audio preload="auto" playsinline>` pointing to `/music/bgm.m4a`
 *   (no HEAD requests, never overlaps Web Audio synth while HTMLAudioElement is active).
 * - Only falls back to Lo-fi Electric Piano Web Audio when `<audio>` emits an actual `error`.
 * - Two synced musical moods for `/music/bgm.m4a` (00:00 - 04:53):
 *   * `chorus` (default, Chapters 1-5): starts at 80.0s (01:20) -> jumps 142.5s (02:22.5)
 *     to 194.0s (03:14) -> loops 259.0s (04:19) back to 80.0s.
 *   * `outro` (triggered once on Chapter 6, 3D Heart mode, or Finale): seeks smoothly
 *     to 259.0s (04:19) and plays the heartfelt monologue through the end (~293s), then
 *     gently returns to `chorus` (80.0s) on `ended`.
 * - iOS Safari safe: waits for `loadedmetadata` before initial seek; uses a single Web Audio
 *   `GainNode` via `createMediaElementSource` (if supported) for smooth volume dips.
 */

export type AudioMood = 'chorus' | 'outro';
export const TRACK_LABEL = '♪ để dành cho em — Dangrangto';

type Mode = 'idle' | 'file' | 'synth';
type Listener = (muted: boolean) => void;

const BGM_SOURCES = ['/music/bgm.m4a', '/music/bgm.mp3'] as const;
const FILE_VOLUME = 0.52;
const SYNTH_VOLUME = 0.34;

// Exact phrase timestamps in `/music/bgm.m4a` (total ~293s / 04:53)
const CHORUS_1_START = 80.0;
const CHORUS_1_END = 142.5;
const CHORUS_2_START = 194.0;
const CHORUS_2_END = 259.0;
const OUTRO_START = 259.0;

/* ---------- Fallback Lo-fi Rhodes Progression (~70 BPM) --------------- */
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
  private outroPlayedOnce = false;
  private muted = false;

  private audio: HTMLAudioElement | null = null;
  private sourceIndex = 0;
  private metadataLoaded = false;
  private pendingSeek: number | null = CHORUS_1_START;
  private isFadingJump = false;
  private fadeTimer: number | null = null;
  private watchTimer: number | null = null;

  // Optional single-init Web Audio gain node for smooth iOS-compatible fading
  private ctx: AudioContext | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private fileGain: GainNode | null = null;

  // Fallback Lo-fi synth nodes (ONLY initialized if all audio files emit `error`)
  private synthMaster: GainNode | null = null;
  private synthBus: GainNode | null = null;
  private schedulerId: number | null = null;
  private score = buildLofiScore();
  private cursor = 0;
  private loopStart = 0;

  private listeners = new Set<Listener>();
  private visibilityBound = false;

  /** Must be called from a user gesture (e.g., hold-to-ignite heart button). */
  start() {
    try {
      this.bindVisibility();
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }

      if (this.mode === 'synth') return;

      if (this.mode === 'file' && this.audio) {
        if (this.audio.paused && !this.muted) {
          void this.audio.play().catch(() => {});
        }
        return;
      }

      this.initHtmlAudio(0);
    } catch {
      this.startSynth();
    }
  }

  /** Switches mood between `chorus` and `outro`. Auto outro only fires once unless `force = true`. */
  setAudioMood(nextMood: AudioMood, force = false) {
    if (nextMood === 'outro') {
      if (this.outroPlayedOnce && !force) return;
      this.outroPlayedOnce = true;
      this.mood = 'outro';
      this.smoothSeekTo(OUTRO_START);
      return;
    }

    this.mood = 'chorus';
    if (this.audio && this.metadataLoaded) {
      const t = this.audio.currentTime;
      if (t < CHORUS_1_START || t >= CHORUS_2_END || (t >= CHORUS_1_END && t < CHORUS_2_START)) {
        this.smoothSeekTo(CHORUS_1_START);
      }
    } else {
      this.pendingSeek = CHORUS_1_START;
    }
  }

  /** Convenience helper for Chapter 6, 3D Heart mode, or Finale moment. */
  switchToOutroMoment(force = false) {
    this.setAudioMood('outro', force);
  }

  getMood(): AudioMood {
    return this.mood;
  }

  isUsingTrackFile(): boolean {
    return this.mode === 'file';
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private setMuted(m: boolean) {
    this.muted = m;
    try {
      if (this.ctx && !m && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      if (this.audio) {
        this.audio.muted = m;
        if (this.fileGain && this.ctx) {
          const now = this.ctx.currentTime;
          this.fileGain.gain.cancelScheduledValues(now);
          this.fileGain.gain.setTargetAtTime(m ? 0 : FILE_VOLUME, now, 0.14);
        } else {
          try {
            this.audio.volume = m ? 0 : FILE_VOLUME;
          } catch {
            /* iOS Safari treats audio.volume as read-only */
          }
        }
        if (!m && this.mode === 'file' && this.audio.paused) {
          void this.audio.play().catch(() => {});
        }
      }
      if (this.synthMaster && this.ctx) {
        const now = this.ctx.currentTime;
        this.synthMaster.gain.cancelScheduledValues(now);
        this.synthMaster.gain.setTargetAtTime(m ? 0 : SYNTH_VOLUME, now, 0.18);
      }
    } catch {
      /* noop */
    }
    this.listeners.forEach((fn) => fn(m));
  }

  private ensureContext() {
    if (this.ctx) return;
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
  }

  /** Directly initializes `<audio preload="auto" playsinline>` for `/music/bgm.m4a` -> `/music/bgm.mp3`. */
  private initHtmlAudio(index: number) {
    if (index >= BGM_SOURCES.length) {
      this.cleanupAudioElement();
      this.startSynth();
      return;
    }

    this.mode = 'file';
    this.sourceIndex = index;
    this.metadataLoaded = false;

    const a = document.createElement('audio');
    a.preload = 'auto';
    a.loop = false;
    a.muted = this.muted;
    a.setAttribute('playsinline', '');
    a.setAttribute('webkit-playsinline', '');
    try {
      a.volume = FILE_VOLUME;
    } catch {
      /* read-only on iOS Safari */
    }

    const applyInitialSeek = () => {
      if (this.audio !== a) return;
      this.metadataLoaded = true;
      const target = this.pendingSeek ?? (this.mood === 'outro' ? OUTRO_START : CHORUS_1_START);
      this.pendingSeek = null;
      this.safeSetCurrentTime(a, target);
    };

    a.addEventListener('loadedmetadata', applyInitialSeek, { once: true });
    a.addEventListener(
      'canplay',
      () => {
        if (this.audio !== a) return;
        if (!this.metadataLoaded) applyInitialSeek();
      },
      { once: true },
    );

    a.addEventListener('timeupdate', () => this.checkPhraseBoundary());

    a.addEventListener('ended', () => {
      if (this.audio !== a) return;
      // After the outro monologue finishes (~04:53), return smoothly to chorus (01:20)
      this.mood = 'chorus';
      this.safeSetCurrentTime(a, CHORUS_1_START);
      if (!this.muted) void a.play().catch(() => {});
    });

    // ONLY fall back to next file / Web Audio synth on actual media `error`
    a.addEventListener(
      'error',
      () => {
        if (this.audio !== a) return;
        this.cleanupAudioElement();
        this.initHtmlAudio(this.sourceIndex + 1);
      },
      { once: true },
    );

    a.src = BGM_SOURCES[index];
    this.audio = a;

    // Attach optional single-init Web Audio GainNode for smooth fades (even on iOS Safari)
    this.attachMediaGainNode(a);

    // Lightweight phrase watchdog (ensures crisp 142.5s -> 194.0s and 259.0s -> 80.0s transitions)
    if (this.watchTimer !== null) window.clearInterval(this.watchTimer);
    this.watchTimer = window.setInterval(() => this.checkPhraseBoundary(), 200);

    const playPromise = a.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Do NOT trigger synth here: if autoplay was blocked or interrupted, stay in `'file'` mode
        // so the next user gesture cleanly resumes `<audio>` without ever overlapping Web Audio!
      });
    }
  }

  private attachMediaGainNode(a: HTMLAudioElement) {
    try {
      this.ensureContext();
      const ctx = this.ctx;
      if (!ctx || typeof ctx.createMediaElementSource !== 'function') return;
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});

      const src = ctx.createMediaElementSource(a);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(this.muted ? 0 : FILE_VOLUME, ctx.currentTime);
      src.connect(gain);
      gain.connect(ctx.destination);
      this.mediaSource = src;
      this.fileGain = gain;
    } catch {
      // Fallback: let `<audio>` output directly to speakers without GainNode
      this.mediaSource = null;
      this.fileGain = null;
    }
  }

  private cleanupAudioElement() {
    if (this.watchTimer !== null) {
      window.clearInterval(this.watchTimer);
      this.watchTimer = null;
    }
    if (this.fadeTimer !== null) {
      window.clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }
    this.isFadingJump = false;
    try {
      this.audio?.pause();
      this.audio?.removeAttribute('src');
      this.audio?.load();
    } catch {
      /* noop */
    }
    try {
      this.mediaSource?.disconnect();
      this.fileGain?.disconnect();
    } catch {
      /* noop */
    }
    this.audio = null;
    this.mediaSource = null;
    this.fileGain = null;
    this.metadataLoaded = false;
  }

  private safeSetCurrentTime(a: HTMLAudioElement, targetSec: number) {
    try {
      const dur = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : 293;
      const clamped = Math.max(0, Math.min(targetSec, Math.max(0, dur - 0.5)));
      a.currentTime = clamped;
    } catch {
      this.pendingSeek = targetSec;
    }
  }

  private smoothSeekTo(targetSec: number) {
    const a = this.audio;
    if (!a || this.mode !== 'file') {
      this.pendingSeek = targetSec;
      return;
    }
    if (!this.metadataLoaded && a.readyState < 1) {
      this.pendingSeek = targetSec;
      return;
    }

    if (this.fadeTimer !== null) {
      window.clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }

    // If GainNode is available and AudioContext is active, perform a silky 320ms volume dip across the seek
    if (this.fileGain && this.ctx && this.ctx.state === 'running' && !this.muted) {
      this.isFadingJump = true;
      const now = this.ctx.currentTime;
      this.fileGain.gain.cancelScheduledValues(now);
      this.fileGain.gain.setValueAtTime(this.fileGain.gain.value, now);
      this.fileGain.gain.linearRampToValueAtTime(0.02, now + 0.28);

      this.fadeTimer = window.setTimeout(() => {
        if (this.audio === a) {
          this.safeSetCurrentTime(a, targetSec);
          if (this.fileGain && this.ctx && !this.muted) {
            const t = this.ctx.currentTime;
            this.fileGain.gain.cancelScheduledValues(t);
            this.fileGain.gain.setValueAtTime(0.02, t);
            this.fileGain.gain.linearRampToValueAtTime(FILE_VOLUME, t + 0.45);
          }
          if (a.paused && !this.muted) void a.play().catch(() => {});
        }
        this.isFadingJump = false;
        this.fadeTimer = null;
      }, 290);
      return;
    }

    // Clean direct seek at musical phrase rest (guaranteed never silent on restricted iOS WebKit)
    this.safeSetCurrentTime(a, targetSec);
    if (a.paused && !this.muted) void a.play().catch(() => {});
  }

  private checkPhraseBoundary() {
    const a = this.audio;
    if (!a || this.mode !== 'file' || !this.metadataLoaded || a.paused || this.isFadingJump) return;

    const t = a.currentTime;
    if (this.mood === 'chorus') {
      // Skip middle fast-rap verse: 02:22.5 -> 03:14.0
      if (t >= CHORUS_1_END && t < CHORUS_2_START - 2) {
        this.smoothSeekTo(CHORUS_2_START);
        return;
      }
      // Loop back before outro monologue: 04:19.0 -> 01:20.0
      if (t >= CHORUS_2_END) {
        this.smoothSeekTo(CHORUS_1_START);
      }
    }
  }

  /* ---------- Fallback Lo-fi Rhodes Web Audio Synth (error only) ------- */
  private startSynth() {
    if (this.mode === 'synth' || this.schedulerId !== null) return;
    this.mode = 'synth';
    this.ensureContext();
    const ctx = this.ctx;
    if (!ctx) return;

    try {
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});

      this.synthMaster = ctx.createGain();
      this.synthMaster.gain.value = this.muted ? 0 : SYNTH_VOLUME;
      this.synthMaster.connect(ctx.destination);

      const warmthFilter = ctx.createBiquadFilter();
      warmthFilter.type = 'lowpass';
      warmthFilter.frequency.value = 1950;
      warmthFilter.Q.value = 0.7;

      const tremoloGain = ctx.createGain();
      tremoloGain.gain.value = 0.92;
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 3.2;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.065;
      lfo.connect(lfoDepth);
      lfoDepth.connect(tremoloGain.gain);
      lfo.start();

      tremoloGain.connect(warmthFilter);
      warmthFilter.connect(this.synthMaster);

      this.synthBus = ctx.createGain();
      this.synthBus.gain.value = 1;
      this.synthBus.connect(tremoloGain);

      const reverb = ctx.createConvolver();
      reverb.buffer = this.makeWarmImpulse(ctx, 2.6);
      const wet = ctx.createGain();
      wet.gain.value = 0.38;
      this.synthBus.connect(reverb);
      reverb.connect(wet);
      wet.connect(warmthFilter);

      this.cursor = 0;
      this.loopStart = ctx.currentTime + 0.18;
      this.schedulerId = window.setInterval(() => this.scheduleSynth(), 140);
      this.scheduleSynth();
    } catch {
      /* audio is optional */
    }
  }

  private makeWarmImpulse(ctx: AudioContext, seconds: number) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = last * 0.72 + white * 0.28;
        d[i] = last * Math.pow(1 - i / len, 2.8);
      }
    }
    return buf;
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
            const strumDelay = idx * 0.024 + Math.random() * 0.008;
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
          if (this.mode === 'file' && this.audio && !this.muted) void this.audio.play().catch(() => {});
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
