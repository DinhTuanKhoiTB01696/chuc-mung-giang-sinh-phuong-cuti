/**
 * Chill Lo-fi Electric Piano / Rhodes Christmas Audio Manager
 * - Prioritizes looping `/music/bgm.mp3` if provided (e.g., V - Christmas Tree / EXO - First Snow / Sia - Snowman).
 * - Falls back gracefully to a warm, slow indie-chill Lo-fi Rhodes progression
 *   rich in maj7 / maj9 / m9 chords, soft tremolo, gentle reverb, and subtle warm vinyl atmosphere.
 * - Never throws: every browser API call is guarded.
 */

type Mode = 'idle' | 'file' | 'synth';
type Listener = (muted: boolean) => void;

const BGM_URL = '/music/bgm.mp3';
const FILE_VOLUME = 0.45;
const SYNTH_VOLUME = 0.34;

/* ---------- Lo-fi Rhodes Chord Progression (~70 BPM, 1 bar = 3.4s) ----- */
// Warm winter jazz/indie-chill voicings (Fmaj9 -> Emin7 -> Dm9 -> Cmaj9 -> Bbmaj7 -> Am7 -> Gm9 -> C13sus4)
interface BarScore {
  chord: number[]; // MIDI notes
  melody: [number, number, number][]; // [beatOffset (0..4), midi, durBeats]
}

const LOFI_PROGRESSION: BarScore[] = [
  {
    // Fmaj9
    chord: [53, 57, 60, 64, 67],
    melody: [
      [0.5, 76, 1.4],
      [2.25, 74, 0.9],
      [3.25, 72, 1.1],
    ],
  },
  {
    // Emin7
    chord: [52, 55, 59, 62, 67],
    melody: [
      [0.75, 71, 1.5],
      [2.5, 74, 1.3],
    ],
  },
  {
    // Dm9
    chord: [50, 53, 57, 60, 64],
    melody: [
      [0.5, 72, 1.2],
      [2.0, 69, 1.0],
      [3.25, 71, 0.9],
    ],
  },
  {
    // Cmaj9
    chord: [48, 55, 59, 62, 64],
    melody: [
      [0.5, 74, 1.8],
      [2.75, 72, 1.2],
    ],
  },
  {
    // Bbmaj7
    chord: [46, 53, 57, 62, 65],
    melody: [
      [0.5, 77, 1.3],
      [2.0, 76, 1.1],
      [3.25, 74, 0.9],
    ],
  },
  {
    // Am9
    chord: [45, 52, 55, 59, 64],
    melody: [
      [0.5, 72, 1.7],
      [2.5, 71, 1.3],
    ],
  },
  {
    // Gm9
    chord: [43, 53, 57, 58, 62],
    melody: [
      [0.5, 74, 1.2],
      [2.0, 72, 1.0],
      [3.15, 69, 1.0],
    ],
  },
  {
    // C9sus4 -> warm resolve
    chord: [48, 55, 58, 62, 65],
    melody: [
      [0.5, 72, 1.4],
      [2.25, 74, 1.6],
    ],
  },
];

interface ScheduledEvent {
  time: number;
  kind: 'chord' | 'note';
  notes: number[];
  dur: number;
}

const BEAT_SEC = 0.86; // ~70 BPM chill tempo

function buildLofiScore(): { events: ScheduledEvent[]; length: number } {
  const events: ScheduledEvent[] = [];
  let t = 0;

  for (const bar of LOFI_PROGRESSION) {
    // Main Rhodes chord on beat 0
    events.push({ time: t, kind: 'chord', notes: bar.chord, dur: BEAT_SEC * 3.7 });
    // Soft ghost chord restrike on beat 2.5 for lo-fi bounce
    events.push({
      time: t + BEAT_SEC * 2.5,
      kind: 'chord',
      notes: bar.chord.slice(1),
      dur: BEAT_SEC * 1.4,
    });
    // Sparse dreamy top melody notes
    for (const [offset, midi, durBeats] of bar.melody) {
      events.push({
        time: t + offset * BEAT_SEC,
        kind: 'note',
        notes: [midi],
        dur: durBeats * BEAT_SEC,
      });
    }
    t += BEAT_SEC * 4;
  }

  events.sort((a, b) => a.time - b.time);
  return { events, length: t };
}

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class AudioManager {
  private mode: Mode = 'idle';
  private muted = false;
  private audio: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private bus: GainNode | null = null;
  private schedulerId: number | null = null;
  private score = buildLofiScore();
  private cursor = 0;
  private loopStart = 0;
  private listeners = new Set<Listener>();
  private visibilityBound = false;

  /** Call from a user gesture. Safe to call multiple times. */
  start() {
    try {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
      this.bindVisibility();

      if (this.mode === 'synth') return;
      if (this.mode === 'file') {
        if (this.audio && this.audio.paused && !this.muted) void this.audio.play().catch(() => {});
        return;
      }
      this.tryFile();
    } catch {
      this.startSynth();
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  isMuted() {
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
      if (this.audio) {
        this.audio.muted = m;
        if (!m && this.mode === 'file' && this.audio.paused) void this.audio.play().catch(() => {});
      }
      if (this.master && this.ctx) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(m ? 0 : SYNTH_VOLUME, now, 0.18);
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

  private tryFile() {
    this.mode = 'file';
    let fellBack = false;
    const fallback = () => {
      if (fellBack) return;
      fellBack = true;
      try {
        this.audio?.pause();
      } catch {
        /* noop */
      }
      this.audio = null;
      this.startSynth();
    };
    try {
      const a = new Audio();
      a.loop = true;
      a.preload = 'auto';
      a.volume = FILE_VOLUME;
      a.muted = this.muted;
      a.addEventListener('error', fallback, { once: true });
      a.src = BGM_URL;
      this.audio = a;
      const p = a.play();
      if (p && typeof p.catch === 'function') p.catch(fallback);
    } catch {
      fallback();
    }
  }

  private startSynth() {
    this.mode = 'synth';
    if (this.schedulerId !== null) return;
    this.ensureContext();
    const ctx = this.ctx;
    if (!ctx) return;

    try {
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});

      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : SYNTH_VOLUME;
      this.master.connect(ctx.destination);

      // Warm lo-fi tone shaping: soft lowpass + subtle stereo tremolo + lush reverb send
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
      warmthFilter.connect(this.master);

      this.bus = ctx.createGain();
      this.bus.gain.value = 1;
      this.bus.connect(tremoloGain);

      // Dreamy room reverb
      const reverb = ctx.createConvolver();
      reverb.buffer = this.makeWarmImpulse(ctx, 2.6);
      const wet = ctx.createGain();
      wet.gain.value = 0.38;
      this.bus.connect(reverb);
      reverb.connect(wet);
      wet.connect(warmthFilter);

      // Ultra-soft lo-fi tape/vinyl warmth bed
      this.startSoftVinyl(ctx, this.master);

      this.cursor = 0;
      this.loopStart = ctx.currentTime + 0.18;
      this.schedulerId = window.setInterval(() => this.schedule(), 140);
      this.schedule();
    } catch {
      /* audio is optional — never break the experience */
    }
  }

  private startSoftVinyl(ctx: AudioContext, dest: AudioNode) {
    try {
      const len = ctx.sampleRate * 4;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        // Very gentle pink-ish hiss + occasional tiny soft dust pop
        const base = (Math.random() * 2 - 1) * 0.014;
        const pop = Math.random() < 0.00022 ? (Math.random() * 2 - 1) * 0.2 : 0;
        data[i] = base + pop;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1600;
      bp.Q.value = 0.6;

      const g = ctx.createGain();
      g.gain.value = 0.14;

      src.connect(bp);
      bp.connect(g);
      g.connect(dest);
      src.start();
    } catch {
      /* noop */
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
        // One-pole lowpass inside impulse for silky warm tail
        last = last * 0.72 + white * 0.28;
        d[i] = last * Math.pow(1 - i / len, 2.8);
      }
    }
    return buf;
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || !this.bus) return;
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
            // Subtle humanized Rhodes roll (24ms between fingers)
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

  /** Warm Electric Piano / Rhodes voice: mellow sine body + soft 2nd harmonic + delicate bell tine. */
  private playRhodesKey(t: number, freq: number, dur: number, peak: number) {
    const ctx = this.ctx!;
    const out = ctx.createGain();
    out.gain.value = 1;

    let sink: AudioNode = out;
    if (typeof ctx.createStereoPanner === 'function') {
      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.max(-0.4, Math.min(0.4, (freq - 320) / 700));
      out.connect(pan);
      sink = pan;
    }
    sink.connect(this.bus!);

    const release = Math.max(1.5, dur + 0.9);
    const detuneCents = (Math.random() - 0.5) * 7;

    // 1. Fundamental warm Rhodes body
    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.value = freq;
    body.detune.value = detuneCents;

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, t);
    bodyGain.gain.exponentialRampToValueAtTime(peak, t + 0.018);
    bodyGain.gain.exponentialRampToValueAtTime(peak * 0.45, t + dur * 0.65);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + release);

    body.connect(bodyGain);
    bodyGain.connect(out);
    body.start(t);
    body.stop(t + release + 0.06);

    // 2. Soft 2nd harmonic warmth (triangle)
    const warm = ctx.createOscillator();
    warm.type = 'triangle';
    warm.frequency.value = freq * 2;
    warm.detune.value = -detuneCents;

    const warmGain = ctx.createGain();
    warmGain.gain.setValueAtTime(0.0001, t);
    warmGain.gain.exponentialRampToValueAtTime(peak * 0.18, t + 0.014);
    warmGain.gain.exponentialRampToValueAtTime(0.0001, t + release * 0.52);

    warm.connect(warmGain);
    warmGain.connect(out);
    warm.start(t);
    warm.stop(t + release * 0.56);

    // 3. Very subtle Rhodes tine transient (decays quickly so it is never harsh)
    const tine = ctx.createOscillator();
    tine.type = 'sine';
    tine.frequency.value = freq * 3;

    const tineGain = ctx.createGain();
    tineGain.gain.setValueAtTime(0.0001, t);
    tineGain.gain.exponentialRampToValueAtTime(peak * 0.09, t + 0.008);
    tineGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);

    tine.connect(tineGain);
    tineGain.connect(out);
    tine.start(t);
    tine.stop(t + 0.28);

    const cleanupMs = (t - ctx.currentTime + release + 0.4) * 1000;
    window.setTimeout(() => {
      try {
        body.disconnect();
        bodyGain.disconnect();
        warm.disconnect();
        warmGain.disconnect();
        tine.disconnect();
        tineGain.disconnect();
        out.disconnect();
        sink.disconnect();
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
