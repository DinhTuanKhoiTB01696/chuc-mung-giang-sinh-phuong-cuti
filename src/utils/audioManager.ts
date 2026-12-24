/**
 * Audio manager
 * - Tries to loop `/music/bgm.mp3` at a soft volume.
 * - If the file is missing / fails, falls back to a Web Audio "music box"
 *   playing a dreamy rendition of "We Wish You a Merry Christmas" + "Silent Night".
 * - Never throws: every browser API call is guarded.
 */

type Mode = 'idle' | 'file' | 'synth';
type Listener = (muted: boolean) => void;

const BGM_URL = '/music/bgm.mp3';
const FILE_VOLUME = 0.45;
const SYNTH_VOLUME = 0.32;

/* ---------- Score ----------------------------------------------------- */
// [midi, beats]. 0 = rest.
const WE_WISH: [number, number][] = [
  [62, 1],
  [67, 1], [67, 0.5], [69, 0.5], [67, 0.5], [66, 0.5],
  [64, 1], [64, 1], [64, 1],
  [69, 1], [69, 0.5], [71, 0.5], [69, 0.5], [67, 0.5],
  [66, 1], [62, 1], [62, 1],
  [71, 1], [71, 0.5], [72, 0.5], [71, 0.5], [69, 0.5],
  [67, 1], [64, 1], [62, 0.5], [62, 0.5],
  [64, 1], [69, 1], [66, 1],
  [67, 3],
];
// chords per 3-beat bar, starting after the 1-beat pickup
const WE_WISH_CHORDS = ['G', 'C', 'A7', 'D', 'B7', 'Em', 'CD7', 'G'];

const SILENT_NIGHT: [number, number][] = [
  [62, 1.5], [64, 0.5], [62, 1], [59, 3],
  [62, 1.5], [64, 0.5], [62, 1], [59, 3],
  [69, 2], [69, 1], [66, 3],
  [67, 2], [67, 1], [62, 3],
  [64, 2], [64, 1], [67, 1.5], [66, 0.5], [64, 1], [62, 1.5], [64, 0.5], [62, 1], [59, 3],
  [64, 2], [64, 1], [67, 1.5], [66, 0.5], [64, 1], [62, 1.5], [64, 0.5], [62, 1], [59, 3],
  [69, 2], [69, 1], [72, 1.5], [69, 0.5], [66, 1], [67, 3], [71, 3],
  [67, 1.5], [62, 0.5], [59, 1], [62, 1.5], [60, 0.5], [57, 1], [55, 6],
];
const SILENT_NIGHT_CHORDS = [
  'G', 'G', 'G', 'G', 'D', 'D', 'G', 'G',
  'C', 'C', 'G', 'G', 'C', 'C', 'G', 'G',
  'D', 'D7', 'G', 'G', 'G', 'D7', 'G', 'G',
];

const CHORDS: Record<string, number[]> = {
  G: [43, 55, 59, 62],
  C: [36, 52, 55, 60],
  D: [38, 54, 57, 62],
  D7: [38, 54, 57, 60],
  A7: [45, 55, 57, 61],
  B7: [47, 54, 57, 63],
  Em: [40, 55, 59, 64],
};

interface NoteEvent {
  time: number;
  midi: number;
  dur: number;
  kind: 'bell' | 'pad';
  chord?: string;
}

function buildScore(): { events: NoteEvent[]; length: number } {
  const events: NoteEvent[] = [];
  let t = 0;

  const addSong = (melody: [number, number][], chords: string[], beat: number, pickup: number) => {
    const start = t;
    for (const [midi, beats] of melody) {
      if (midi > 0) events.push({ time: t, midi: midi + 12, dur: beats * beat, kind: 'bell' });
      t += beats * beat;
    }
    chords.forEach((name, bar) => {
      const barStart = start + (pickup + bar * 3) * beat;
      if (name === 'CD7') {
        events.push({ time: barStart, midi: -1, dur: 2 * beat, kind: 'pad', chord: 'C' });
        events.push({ time: barStart + 2 * beat, midi: -1, dur: beat, kind: 'pad', chord: 'D7' });
      } else {
        events.push({ time: barStart, midi: -1, dur: 3 * beat, kind: 'pad', chord: name });
      }
    });
    t += beat * 3; // breathing gap
  };

  addSong(WE_WISH, WE_WISH_CHORDS, 0.46, 1);
  addSong(SILENT_NIGHT, SILENT_NIGHT_CHORDS, 0.42, 0);
  events.sort((a, b) => a.time - b.time);
  return { events, length: t + 1 };
}

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/* ---------- Manager --------------------------------------------------- */
class AudioManager {
  private mode: Mode = 'idle';
  private muted = false;
  private audio: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private bus: GainNode | null = null;
  private schedulerId: number | null = null;
  private score = buildScore();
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
        this.master.gain.setTargetAtTime(m ? 0 : SYNTH_VOLUME, now, 0.15);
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

      // gentle warmth: lowpass + reverb send
      const tone = ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 5200;
      tone.connect(this.master);

      this.bus = ctx.createGain();
      this.bus.gain.value = 1;
      this.bus.connect(tone);

      const reverb = ctx.createConvolver();
      reverb.buffer = this.makeImpulse(ctx, 2.8);
      const wet = ctx.createGain();
      wet.gain.value = 0.42;
      this.bus.connect(reverb);
      reverb.connect(wet);
      wet.connect(tone);

      this.cursor = 0;
      this.loopStart = ctx.currentTime + 0.15;
      this.schedulerId = window.setInterval(() => this.schedule(), 120);
      this.schedule();
    } catch {
      /* audio is optional — never break the experience */
    }
  }

  private makeImpulse(ctx: AudioContext, seconds: number) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    return buf;
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || !this.bus) return;
    const ahead = ctx.currentTime + 0.6;
    const { events, length } = this.score;
    // if the tab was suspended for long, resync instead of bursting notes
    if (this.loopStart + (events[this.cursor]?.time ?? 0) < ctx.currentTime - 1) {
      this.loopStart = ctx.currentTime + 0.1;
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
        if (ev.kind === 'bell') this.bell(t, midiToFreq(ev.midi), ev.dur);
        else this.pad(t, ev.chord ?? 'G', ev.dur);
      }
      this.cursor++;
    }
  }

  private bell(t: number, freq: number, dur: number) {
    const ctx = this.ctx!;
    const out = ctx.createGain();
    out.gain.value = 1;
    let node: AudioNode = out;
    if (typeof ctx.createStereoPanner === 'function') {
      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() * 2 - 1) * 0.35;
      out.connect(pan);
      node = pan;
    }
    node.connect(this.bus!);
    const decay = Math.max(1.6, dur * 2.2);
    const partials: [number, number, OscillatorType][] = [
      [1, 0.32, 'sine'],
      [2, 0.12, 'sine'],
      [3.01, 0.05, 'triangle'],
      [4.17, 0.025, 'sine'],
    ];
    for (const [ratio, amp, type] of partials) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq * ratio;
      const g = ctx.createGain();
      const d = decay / Math.sqrt(ratio);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(amp, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + d + 0.05);
      osc.onended = () => {
        try {
          osc.disconnect();
          g.disconnect();
        } catch {
          /* noop */
        }
      };
    }
    window.setTimeout(() => {
      try {
        out.disconnect();
        node.disconnect();
      } catch {
        /* noop */
      }
    }, (t - ctx.currentTime + decay + 0.5) * 1000);
  }

  private pad(t: number, chord: string, dur: number) {
    const ctx = this.ctx!;
    const notes = CHORDS[chord] ?? CHORDS.G;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    filter.connect(this.bus!);
    const end = t + dur + 1.2;
    notes.forEach((m, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = midiToFreq(m);
      osc.detune.value = (Math.random() - 0.5) * 8;
      const g = ctx.createGain();
      const peak = idx === 0 ? 0.07 : 0.022;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.35);
      g.gain.setTargetAtTime(0.0001, t + dur * 0.7, 0.45);
      osc.connect(g);
      g.connect(filter);
      osc.start(t);
      osc.stop(end);
      osc.onended = () => {
        try {
          osc.disconnect();
          g.disconnect();
        } catch {
          /* noop */
        }
      };
    });
    window.setTimeout(() => {
      try {
        filter.disconnect();
      } catch {
        /* noop */
      }
    }, (end - ctx.currentTime + 0.3) * 1000);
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
