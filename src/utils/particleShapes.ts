/**
 * Pure math generators for the particle universe.
 * Each generator fills `count` particles with target positions + colors.
 * Everything is deterministic per call (Math.random) and runs once at startup.
 */

export type ShapeName = 'tree' | 'heart' | 'galaxy';

export interface ShapeBuffers {
  positions: Float32Array;
  colors: Float32Array;
}

type RGB = [number, number, number];

const hex = (h: string): RGB => {
  const n = parseInt(h.replace('#', ''), 16);
  // convert sRGB hex to linear so the renderer's sRGB output shows the true hue
  const lin = (v: number) => Math.pow(v / 255, 2.2);
  return [lin((n >> 16) & 255), lin((n >> 8) & 255), lin(n & 255)];
};

export const PALETTE = {
  gold: hex('#ffd782'),
  deepGold: hex('#ffb347'),
  white: hex('#fff6e5'),
  rose: hex('#ff7aa8'),
  softRose: hex('#ffb0cb'),
  ice: hex('#8ec5ff'),
  green: hex('#7dffb8'),
  emerald: hex('#3fd19a'),
};

const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const rand = (min = 0, max = 1) => min + Math.random() * (max - min);
/** Approximate gaussian in [-1, 1]-ish */
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

function write(buf: ShapeBuffers, i: number, x: number, y: number, z: number, c: RGB, brightness = 1) {
  const i3 = i * 3;
  buf.positions[i3] = x;
  buf.positions[i3 + 1] = y;
  buf.positions[i3 + 2] = z;
  buf.colors[i3] = c[0] * brightness;
  buf.colors[i3 + 1] = c[1] * brightness;
  buf.colors[i3 + 2] = c[2] * brightness;
}

function alloc(count: number): ShapeBuffers {
  return { positions: new Float32Array(count * 3), colors: new Float32Array(count * 3) };
}

/* ------------------------------------------------------------------ */
/*  TREE                                                               */
/* ------------------------------------------------------------------ */
export const TREE_HEIGHT = 7.5;
export const TREE_RADIUS = 2.8;
export const TREE_BASE_Y = -3.6;
export const TREE_TOP_Y = TREE_BASE_Y + TREE_HEIGHT;

export function generateTree(count: number): ShapeBuffers {
  const buf = alloc(count);
  const nBody = Math.floor(count * 0.52);
  const nGarland = Math.floor(count * 0.16);
  const nOrnament = Math.floor(count * 0.08);
  const nRing = Math.floor(count * 0.19);
  let i = 0;

  const tiers = 7;
  const radiusAt = (h: number) => {
    const local = (h * tiers) % 1; // 0 at tier bottom, 1 at tier top
    const tierFlare = 0.72 + 0.32 * (1 - local);
    return TREE_RADIUS * (1 - h) * tierFlare;
  };

  // Body: swirling spiral branches on layered cone
  const arms = 9;
  for (let k = 0; k < nBody; k++, i++) {
    const h = Math.pow(Math.random(), 0.82);
    const arm = Math.floor(Math.random() * arms);
    const angle = (arm / arms) * Math.PI * 2 + h * Math.PI * 6 + gauss() * 0.28;
    const shell = 0.62 + 0.38 * Math.sqrt(Math.random());
    const r = radiusAt(h) * shell;
    const y = TREE_BASE_Y + h * TREE_HEIGHT + gauss() * 0.06;
    const c = Math.random() < 0.82
      ? mix(PALETTE.emerald, PALETTE.green, Math.random()) 
      : mix(PALETTE.white, PALETTE.gold, Math.random());
    // Tint the emerald with gold toward the edges for a champagne sheen
    const tinted = mix(c, PALETTE.gold, 0.25 + 0.35 * shell * Math.random());
    write(buf, i, Math.cos(angle) * r, y, Math.sin(angle) * r, tinted, rand(0.55, 0.95));
  }

  // Golden garland ribbons (2 helices)
  for (let k = 0; k < nGarland; k++, i++) {
    const ribbon = k % 2;
    const h = Math.random() * 0.94;
    const angle = h * Math.PI * 2 * 4.5 + ribbon * Math.PI;
    const r = radiusAt(h) * 1.04 + 0.05 + gauss() * 0.05;
    const y = TREE_BASE_Y + h * TREE_HEIGHT + gauss() * 0.07 - 0.15;
    const c = ribbon === 0 ? mix(PALETTE.gold, PALETTE.white, Math.random() * 0.4) : mix(PALETTE.softRose, PALETTE.gold, Math.random() * 0.5);
    write(buf, i, Math.cos(angle) * r, y, Math.sin(angle) * r, c, 1.15);
  }

  // Ornaments: tight glowing clusters
  const ornamentCenters: { x: number; y: number; z: number; c: RGB }[] = [];
  for (let o = 0; o < 34; o++) {
    const h = Math.random() * 0.9;
    const angle = Math.random() * Math.PI * 2;
    const r = radiusAt(h) * 0.98;
    ornamentCenters.push({
      x: Math.cos(angle) * r,
      y: TREE_BASE_Y + h * TREE_HEIGHT,
      z: Math.sin(angle) * r,
      c: pick([PALETTE.rose, PALETTE.white, PALETTE.rose, PALETTE.gold, PALETTE.ice]),
    });
  }
  for (let k = 0; k < nOrnament; k++, i++) {
    const o = ornamentCenters[k % ornamentCenters.length];
    const rr = 0.13 * Math.cbrt(Math.random());
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    write(
      buf, i,
      o.x + rr * Math.sin(ph) * Math.cos(th),
      o.y + rr * Math.cos(ph),
      o.z + rr * Math.sin(ph) * Math.sin(th),
      o.c, 1.3,
    );
  }

  // Galaxy ring disk at the base
  for (let k = 0; k < nRing; k++, i++) {
    const r = 3.0 + Math.pow(Math.random(), 1.4) * 2.8;
    const arm = Math.floor(Math.random() * 3);
    const angle = (arm / 3) * Math.PI * 2 + r * 1.1 + gauss() * 0.5;
    const y = TREE_BASE_Y - 0.1 + gauss() * 0.08 * (r - 2.5);
    const t = (r - 3) / 2.8;
    const c = mix(mix(PALETTE.gold, PALETTE.rose, t), PALETTE.ice, Math.max(0, t - 0.5));
    write(buf, i, Math.cos(angle) * r, y, Math.sin(angle) * r, c, rand(0.5, 1));
  }

  // Remaining: floating stardust aura + trunk glow
  for (; i < count; i++) {
    if (Math.random() < 0.25) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * 0.35;
      write(buf, i, Math.cos(angle) * r, TREE_BASE_Y + Math.random() * 0.7, Math.sin(angle) * r, PALETTE.deepGold, 0.8);
    } else {
      const h = Math.random();
      const angle = Math.random() * Math.PI * 2;
      const r = radiusAt(h) + 0.4 + Math.random() * 1.6;
      write(buf, i, Math.cos(angle) * r, TREE_BASE_Y + h * TREE_HEIGHT * 1.05, Math.sin(angle) * r, pick([PALETTE.white, PALETTE.gold, PALETTE.softRose]), rand(0.35, 0.8));
    }
  }
  return buf;
}

/* ------------------------------------------------------------------ */
/*  HEART                                                              */
/* ------------------------------------------------------------------ */
const heartXY = (t: number) => ({
  x: 16 * Math.pow(Math.sin(t), 3),
  y: 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t),
});

/** Sample t proportional to curve speed so points spread evenly (no clumps at the cusps). */
const heartSpeed = (t: number) => {
  const dx = 48 * Math.sin(t) ** 2 * Math.cos(t);
  const dy = -13 * Math.sin(t) + 10 * Math.sin(2 * t) + 6 * Math.sin(3 * t) + 4 * Math.sin(4 * t);
  return Math.hypot(dx, dy);
};
let maxHeartSpeed = 0;
for (let k = 0; k <= 2000; k++) maxHeartSpeed = Math.max(maxHeartSpeed, heartSpeed((k / 2000) * Math.PI * 2));
const sampleHeartT = () => {
  for (let tries = 0; tries < 50; tries++) {
    const t = Math.random() * Math.PI * 2;
    if (Math.random() * maxHeartSpeed <= heartSpeed(t)) return t;
  }
  return Math.random() * Math.PI * 2;
};

export function generateHeart(count: number): ShapeBuffers {
  const buf = alloc(count);
  const scale = 0.215;
  const yOffset = 0.9;
  const nShell = Math.floor(count * 0.88);
  let i = 0;

  for (let k = 0; k < nShell; k++, i++) {
    const t = sampleHeartT();
    const p = heartXY(t);
    // ~55% on a soft surface shell, the rest fills the area uniformly
    const onShell = Math.random() < 0.55;
    const fill = onShell ? rand(0.92, 1.0) : Math.sqrt(Math.random()) * 0.92;
    const x = p.x * scale * fill;
    const y = p.y * scale * fill + yOffset;
    // ellipsoidal depth: thicker in the middle, thin at edges
    const depth = 1.3 * Math.sqrt(Math.max(0.04, 1 - fill * fill));
    const z = (Math.random() * 2 - 1) * depth;
    const c = Math.random() < 0.72
      ? mix(PALETTE.rose, PALETTE.softRose, Math.random() * (1 - fill))
      : mix(PALETTE.gold, PALETTE.white, Math.random());
    write(buf, i, x + gauss() * 0.04, y + gauss() * 0.04, z, c, 0.65 + fill * 0.5);
  }

  // halo sparks floating around the heart
  for (; i < count; i++) {
    const t = sampleHeartT();
    const p = heartXY(t);
    const s = scale * rand(1.08, 1.5);
    write(buf, i, p.x * s, p.y * s + yOffset, gauss() * 1.2, pick([PALETTE.gold, PALETTE.white, PALETTE.softRose]), rand(0.4, 0.9));
  }
  return buf;
}

/* ------------------------------------------------------------------ */
/*  GALAXY                                                             */
/* ------------------------------------------------------------------ */
export function generateGalaxy(count: number): ShapeBuffers {
  const buf = alloc(count);
  const arms = 3;
  const maxR = 7.2;
  const tiltX = 0.55;
  const tiltZ = 0.22;
  const cx = Math.cos(tiltX), sx = Math.sin(tiltX);
  const cz = Math.cos(tiltZ), sz = Math.sin(tiltZ);

  for (let i = 0; i < count; i++) {
    let x: number, y: number, z: number;
    let c: RGB;
    let b = 1;
    if (i < count * 0.14) {
      // bright bulge core
      const r = Math.pow(Math.random(), 2) * 1.3;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      x = r * Math.sin(ph) * Math.cos(th);
      y = r * Math.cos(ph) * 0.45;
      z = r * Math.sin(ph) * Math.sin(th);
      c = mix(PALETTE.white, PALETTE.gold, Math.random());
      b = 1.1;
    } else {
      // logarithmic spiral arms
      const r = 0.6 + Math.pow(Math.random(), 1.25) * maxR;
      const arm = i % arms;
      const spin = Math.log(r + 1) * 3.1;
      const spread = Math.pow(Math.random(), 2) * (0.25 + r * 0.12) * (Math.random() < 0.5 ? 1 : -1);
      const angle = (arm / arms) * Math.PI * 2 + spin + spread / Math.max(r, 0.8);
      x = Math.cos(angle) * r + gauss() * 0.15;
      z = Math.sin(angle) * r + gauss() * 0.15;
      y = gauss() * 0.22 * (1 - r / (maxR * 1.3));
      const t = r / maxR;
      c = t < 0.35
        ? mix(PALETTE.gold, PALETTE.softRose, t / 0.35)
        : mix(Math.random() < 0.5 ? PALETTE.rose : PALETTE.softRose, PALETTE.ice, (t - 0.35) / 0.65 + Math.random() * 0.2);
      b = rand(0.5, 1.0);
    }
    // tilt around X, then Z
    const y1 = y * cx - z * sx;
    const z1 = y * sx + z * cx;
    const x2 = x * cz - y1 * sz;
    const y2 = x * sz + y1 * cz;
    write(buf, i, x2, y2 + 0.3, z1, c, b);
  }
  return buf;
}

/* ------------------------------------------------------------------ */
/*  FIREWORKS (finale golden spark shower)                             */
/* ------------------------------------------------------------------ */
export interface FireworkBuffers {
  origins: Float32Array;
  velocities: Float32Array;
  colors: Float32Array;
  delays: Float32Array;
}

export function generateFireworks(count: number, bursts = 6): FireworkBuffers {
  const origins = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const delays = new Float32Array(count);
  const centers = Array.from({ length: bursts }, (_, b) => ({
    x: b === 0 ? 0 : rand(-5, 5),
    y: b === 0 ? 1 : rand(1.5, 5),
    z: b === 0 ? 0 : rand(-3, 1),
    delay: b === 0 ? 0 : b * 0.45 + rand(0, 0.3),
    color: b === 0 ? PALETTE.gold : pick([PALETTE.gold, PALETTE.rose, PALETTE.white, PALETTE.gold]),
  }));
  for (let i = 0; i < count; i++) {
    const c = centers[i % bursts];
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    const speed = rand(2.2, 4.2) * (i % bursts === 0 ? 1.4 : 1);
    origins.set([c.x, c.y, c.z], i * 3);
    velocities.set([
      speed * Math.sin(ph) * Math.cos(th),
      speed * Math.cos(ph),
      speed * Math.sin(ph) * Math.sin(th),
    ], i * 3);
    const col = mix(c.color, PALETTE.white, Math.random() * 0.4);
    colors.set(col, i * 3);
    delays[i] = c.delay + Math.random() * 0.08;
  }
  return { origins, velocities, colors, delays };
}

export function generateShape(name: ShapeName, count: number): ShapeBuffers {
  switch (name) {
    case 'heart':
      return generateHeart(count);
    case 'galaxy':
      return generateGalaxy(count);
    default:
      return generateTree(count);
  }
}
