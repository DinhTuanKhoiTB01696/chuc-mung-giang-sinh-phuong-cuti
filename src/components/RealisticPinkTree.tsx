import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export type TreeShape = 'tree' | 'heart';

export const TREE_BASE_Y = -3.35;
export const TREE_HEIGHT = 7.2;
export const TREE_RADIUS = 2.68;
export const TREE_TOP_Y = TREE_BASE_Y + TREE_HEIGHT;

const TIERS = 8;

/** Radius of the layered evergreen silhouette at normalized height h in [0, 1]. */
export function treeRadiusAt(h: number): number {
  const clamped = Math.max(0, Math.min(1, h));
  const local = (clamped * TIERS) % 1;
  const tierFlare = 0.72 + 0.34 * Math.pow(1 - local, 0.85);
  return TREE_RADIUS * Math.pow(1 - clamped, 0.92) * tierFlare;
}

type RGB = [number, number, number];
const toLinear = (hex: string): RGB => {
  const n = parseInt(hex.replace('#', ''), 16);
  const f = (v: number) => Math.pow(v / 255, 2.2);
  return [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)];
};
const mixRgb = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const ATELIER_PALETTE = {
  frostedPink: toLinear('#ffd4e5'),
  blushRose: toLinear('#ff9ec4'),
  deepRose: toLinear('#df6c9b'),
  pearlPink: toLinear('#ffb8dc'),
  vibrantRose: toLinear('#ff79b4'),
  petalWhite: toLinear('#fff3f8'),
  champagne: toLinear('#f7d594'),
  warmGold: toLinear('#ffdba3'),
};

/* ---------- Uniform Heart Curve Sampling ---------- */
const heartXY = (t: number) => ({
  x: 16 * Math.pow(Math.sin(t), 3),
  y: 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t),
});

const heartCurveSpeed = (t: number) => {
  const dx = 48 * Math.sin(t) ** 2 * Math.cos(t);
  const dy = -13 * Math.sin(t) + 10 * Math.sin(2 * t) + 6 * Math.sin(3 * t) + 4 * Math.sin(4 * t);
  return Math.hypot(dx, dy);
};

let maxHeartCurveSpeed = 0;
for (let k = 0; k <= 1500; k++) {
  maxHeartCurveSpeed = Math.max(maxHeartCurveSpeed, heartCurveSpeed((k / 1500) * Math.PI * 2));
}

const sampleHeartT = () => {
  for (let tries = 0; tries < 40; tries++) {
    const t = Math.random() * Math.PI * 2;
    if (Math.random() * maxHeartCurveSpeed <= heartCurveSpeed(t)) return t;
  }
  return Math.random() * Math.PI * 2;
};

/* ---------- Shaders ---------- */
const particleVert = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform float uMorph;
  uniform float uPixelRatio;

  attribute vec3 aColor;
  attribute vec3 aHeartPos;
  attribute vec3 aHeartColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aSparkle;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    // Smooth eased morph parameter
    float m = smoothstep(0.0, 1.0, uMorph);
    float mid = sin(m * 3.14159265);

    // 1. Tree state position with gentle helical breathing
    vec3 treePos = position;
    float swirlAngle = uTime * 0.14 + treePos.y * 0.18 + aPhase * 0.25;
    treePos.xz *= 1.0 + sin(uTime * 1.1 + aPhase) * 0.014;
    treePos.x += cos(swirlAngle) * 0.026 * aSparkle;
    treePos.z += sin(swirlAngle) * 0.026 * aSparkle;
    treePos.y += sin(uTime * 0.9 + aPhase) * 0.02;

    // 2. Heart state position with realistic soft double-pulse heartbeat
    vec3 heartPos = aHeartPos;
    float beatCycle = mod(uTime * 1.18, 1.0);
    float beat1 = exp(-pow((beatCycle - 0.14) / 0.065, 2.0));
    float beat2 = exp(-pow((beatCycle - 0.30) / 0.075, 2.0)) * 0.62;
    float pulse = 1.0 + (beat1 + beat2) * 0.068;
    vec3 heartCenter = vec3(0.0, 0.72, 0.0);
    heartPos = heartCenter + (heartPos - heartCenter) * pulse;
    heartPos.y += sin(uTime * 1.15 + aPhase) * 0.032;

    // 3. Blend Tree -> Heart with dreamy upward vortex bloom in the middle of transition
    vec3 p = mix(treePos, heartPos, m);
    float vortexAngle = mid * (1.85 + aSparkle * 1.2) + mid * p.y * 0.22;
    float ca = cos(vortexAngle);
    float sa = sin(vortexAngle);
    p.xz = mat2(ca, -sa, sa, ca) * p.xz;
    p.xz *= 1.0 + mid * (0.28 + 0.18 * aSparkle);
    p.y += mid * (0.75 + 0.45 * sin(aPhase));

    // Intro reveal expansion
    float spread = mix(1.18, 1.0, uReveal);
    p *= spread;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float twinkle = 0.68 + 0.32 * sin(uTime * (2.2 + aSparkle * 3.0) + aPhase * 6.2831);
    float heartGlowBoost = mix(1.0, 1.22 + (beat1 + beat2) * 0.22, m);
    float revealBoost = mix(0.75, 1.15, uReveal);
    vec3 baseCol = mix(aColor, aHeartColor, m);

    vColor = baseCol * twinkle * revealBoost * heartGlowBoost;
    vAlpha = (0.68 + 0.32 * twinkle) * mix(0.72, 1.0, uReveal);
    float sizeBoost = mix(1.0, 1.14, m) + mid * 0.28;
    gl_PointSize = aSize * sizeBoost * uPixelRatio * (52.0 / max(-mv.z, 1.0));
  }
`;

const particleFrag = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float core = exp(-d * d * 24.0);
    float halo = pow(max(0.0, 1.0 - d * 2.0), 2.1);
    float a = (core * 0.92 + halo * 0.55) * vAlpha;
    gl_FragColor = vec4(vColor * (core * 1.85 + halo * 0.82), a);
  }
`;

const fairyVert = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uPixelRatio;
  attribute float aPhase;
  attribute float aSize;
  varying float vTwinkle;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vTwinkle = (0.58 + 0.42 * sin(uTime * 3.1 + aPhase)) * uOpacity;
    gl_PointSize = aSize * uPixelRatio * (86.0 / max(-mv.z, 1.0)) * clamp(uOpacity * 1.2, 0.0, 1.0);
  }
`;

const fairyFrag = /* glsl */ `
  varying float vTwinkle;
  void main() {
    if (vTwinkle < 0.01) discard;
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float core = exp(-d * d * 32.0);
    float glow = pow(max(0.0, 1.0 - d * 2.0), 2.3);
    vec3 warmGold = vec3(1.0, 0.84, 0.52);
    vec3 hotCenter = vec3(1.0, 0.97, 0.90);
    vec3 col = mix(warmGold, hotCenter, core) * (1.25 + 0.55 * vTwinkle);
    gl_FragColor = vec4(col * (core + glow * 0.65), (core + glow * 0.7) * vTwinkle);
  }
`;

/* Rising pearlescent & champagne starlight shower in Heart mode */
const risingVert = /* glsl */ `
  uniform float uTime;
  uniform float uStrength;
  uniform float uPixelRatio;
  attribute float aSpeed;
  attribute float aPhase;
  attribute float aSize;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;

  const float H = 9.5;
  void main() {
    vec3 p = position;
    float cycle = mod(p.y + uTime * aSpeed + 3.4, H);
    p.y = -3.35 + cycle;
    p.x += sin(uTime * 0.8 + aPhase) * 0.35;
    p.z += cos(uTime * 0.7 + aPhase * 1.3) * 0.35;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float fadeIn = smoothstep(0.0, 1.4, cycle);
    float fadeOut = smoothstep(H, H - 2.2, cycle);
    float twinkle = 0.65 + 0.35 * sin(uTime * 4.2 + aPhase * 8.0);
    vAlpha = fadeIn * fadeOut * twinkle * uStrength;
    vColor = aColor * (1.25 + 0.35 * twinkle);
    gl_PointSize = aSize * uPixelRatio * (68.0 / max(-mv.z, 1.0));
  }
`;

const risingFrag = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    if (vAlpha < 0.01) discard;
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float g = pow(max(0.0, 1.0 - d * 2.0), 1.9);
    gl_FragColor = vec4(vColor * g * 1.35, g * vAlpha);
  }
`;

interface BaubleData {
  position: [number, number, number];
  scale: number;
  color: string;
}

interface Props {
  isMobile: boolean;
  revealed: boolean;
  shape: TreeShape;
  paused?: boolean;
}

/**
 * Luxury Pink Atelier 3D Christmas Tree with smooth GPU morphing into a
 * Giant Glowing Beating 3D Heart (7,000 mobile / 11,000 desktop particles).
 */
export default function RealisticPinkTree({ isMobile, revealed, shape, paused = false }: Props) {
  const gl = useThree((s) => s.gl);
  const particleCount = isMobile ? 7000 : 11000;

  const revealRef = useRef(revealed ? 1 : 0);
  const morphRef = useRef(shape === 'heart' ? 1 : 0);
  const solidTreeGroupRef = useRef<THREE.Group>(null);
  const roseGoldRef = useRef<THREE.InstancedMesh>(null);
  const pearlRef = useRef<THREE.InstancedMesh>(null);
  const heartLightRef = useRef<THREE.PointLight>(null);

  /* ---- 1. Dual-State Particle Geometry (Tree <-> Beating 3D Heart) ---- */
  const { particleGeo, particleMat } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(particleCount * 3);
    const col = new Float32Array(particleCount * 3);
    const heartPos = new Float32Array(particleCount * 3);
    const heartCol = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);
    const sparkles = new Float32Array(particleCount);

    const nCone = Math.floor(particleCount * 0.72);
    const nSwirl = Math.floor(particleCount * 0.14);
    const nBase = Math.floor(particleCount * 0.1);
    const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

    // A) Populate Tree positions & colors
    let idx = 0;
    const arms = 11;
    for (let k = 0; k < nCone; k++, idx++) {
      const h = Math.pow(Math.random(), 0.78);
      const arm = k % arms;
      const angle = (arm / arms) * Math.PI * 2 + h * Math.PI * 5.2 + gauss() * 0.34;
      const shell = 0.56 + 0.44 * Math.pow(Math.random(), 0.45);
      const r = treeRadiusAt(h) * shell;
      const y = TREE_BASE_Y + h * TREE_HEIGHT + gauss() * 0.055;

      const randTint = Math.random();
      let c: RGB;
      if (randTint < 0.44) {
        c = mixRgb(ATELIER_PALETTE.blushRose, ATELIER_PALETTE.frostedPink, shell);
      } else if (randTint < 0.76) {
        c = mixRgb(ATELIER_PALETTE.deepRose, ATELIER_PALETTE.blushRose, 0.35 + shell * 0.65);
      } else if (randTint < 0.9) {
        c = mixRgb(ATELIER_PALETTE.frostedPink, ATELIER_PALETTE.petalWhite, Math.random());
      } else {
        c = mixRgb(ATELIER_PALETTE.champagne, ATELIER_PALETTE.warmGold, Math.random());
      }

      const brightness = 0.62 + shell * 0.48 + h * 0.12;
      pos[idx * 3] = Math.cos(angle) * r;
      pos[idx * 3 + 1] = y;
      pos[idx * 3 + 2] = Math.sin(angle) * r;
      col[idx * 3] = c[0] * brightness;
      col[idx * 3 + 1] = c[1] * brightness;
      col[idx * 3 + 2] = c[2] * brightness;
      sizes[idx] = 0.48 + Math.random() * 0.85 + (shell > 0.92 ? 0.35 : 0);
      phases[idx] = Math.random() * Math.PI * 2;
      sparkles[idx] = Math.random();
    }

    for (let k = 0; k < nSwirl; k++, idx++) {
      const strand = k % 2;
      const h = Math.random() * 0.96;
      const angle = h * Math.PI * 2 * 5.0 + strand * Math.PI + gauss() * 0.08;
      const r = treeRadiusAt(h) * 1.05 + 0.05 + gauss() * 0.04;
      const y = TREE_BASE_Y + h * TREE_HEIGHT + gauss() * 0.05;
      const c =
        strand === 0
          ? mixRgb(ATELIER_PALETTE.champagne, ATELIER_PALETTE.petalWhite, Math.random() * 0.45)
          : mixRgb(ATELIER_PALETTE.frostedPink, ATELIER_PALETTE.champagne, Math.random() * 0.55);

      pos[idx * 3] = Math.cos(angle) * r;
      pos[idx * 3 + 1] = y;
      pos[idx * 3 + 2] = Math.sin(angle) * r;
      col[idx * 3] = c[0] * 1.25;
      col[idx * 3 + 1] = c[1] * 1.25;
      col[idx * 3 + 2] = c[2] * 1.25;
      sizes[idx] = 0.65 + Math.random() * 0.9;
      phases[idx] = Math.random() * Math.PI * 2;
      sparkles[idx] = 0.7 + Math.random() * 0.3;
    }

    for (let k = 0; k < nBase; k++, idx++) {
      const r = 1.9 + Math.pow(Math.random(), 1.25) * 3.1;
      const angle = Math.random() * Math.PI * 2;
      const y = TREE_BASE_Y - 0.02 + Math.abs(gauss()) * 0.14;
      const t = Math.min(1, (r - 1.9) / 3.1);
      const c = mixRgb(ATELIER_PALETTE.champagne, ATELIER_PALETTE.blushRose, t);

      pos[idx * 3] = Math.cos(angle) * r;
      pos[idx * 3 + 1] = y;
      pos[idx * 3 + 2] = Math.sin(angle) * r;
      col[idx * 3] = c[0] * (0.95 - t * 0.4);
      col[idx * 3 + 1] = c[1] * (0.95 - t * 0.4);
      col[idx * 3 + 2] = c[2] * (0.95 - t * 0.4);
      sizes[idx] = 0.45 + Math.random() * 0.7;
      phases[idx] = Math.random() * Math.PI * 2;
      sparkles[idx] = Math.random();
    }

    for (; idx < particleCount; idx++) {
      const h = Math.random();
      const angle = Math.random() * Math.PI * 2;
      const r = treeRadiusAt(h) + 0.45 + Math.random() * 1.85;
      const y = TREE_BASE_Y + h * (TREE_HEIGHT + 0.6);
      const c = Math.random() < 0.55 ? ATELIER_PALETTE.frostedPink : ATELIER_PALETTE.champagne;

      pos[idx * 3] = Math.cos(angle) * r;
      pos[idx * 3 + 1] = y;
      pos[idx * 3 + 2] = Math.sin(angle) * r;
      col[idx * 3] = c[0] * 0.72;
      col[idx * 3 + 1] = c[1] * 0.72;
      col[idx * 3 + 2] = c[2] * 0.72;
      sizes[idx] = 0.4 + Math.random() * 0.75;
      phases[idx] = Math.random() * Math.PI * 2;
      sparkles[idx] = 0.85;
    }

    // B) Populate Giant 3D Glowing Heart positions & pearlescent pink + champagne colors
    const heartScale = 0.215;
    const heartCenterY = 0.72;
    const nHeartBody = Math.floor(particleCount * 0.84);
    const nHeartHalo = Math.floor(particleCount * 0.1);

    for (let i = 0; i < particleCount; i++) {
      if (i < nHeartBody) {
        const t = sampleHeartT();
        const pt = heartXY(t);
        // Sculpted 3D puffy heart ring/shell leaving a wide clear crystal sanctuary (~67%+) for Phương's enlarged heart portrait
        const onOuterShell = Math.random() < 0.74;
        const fill = onOuterShell ? 0.88 + Math.random() * 0.12 : 0.68 + Math.sqrt(Math.random()) * 0.21;
        const x = pt.x * heartScale * fill + gauss() * 0.035;
        const y = pt.y * heartScale * fill + heartCenterY + gauss() * 0.035;
        const maxZ = 1.45 * Math.sqrt(Math.max(0.04, 1 - fill * fill));
        const zFactor = onOuterShell ? (Math.random() < 0.5 ? 1 : -1) * (0.55 + Math.random() * 0.45) : Math.random() * 2 - 1;
        const z = zFactor * maxZ;

        heartPos[i * 3] = x;
        heartPos[i * 3 + 1] = y;
        heartPos[i * 3 + 2] = z;

        const rCol = Math.random();
        let hc: RGB;
        if (rCol < 0.48) {
          hc = mixRgb(ATELIER_PALETTE.vibrantRose, ATELIER_PALETTE.pearlPink, fill);
        } else if (rCol < 0.76) {
          hc = mixRgb(ATELIER_PALETTE.pearlPink, ATELIER_PALETTE.petalWhite, Math.random());
        } else {
          hc = mixRgb(ATELIER_PALETTE.champagne, ATELIER_PALETTE.warmGold, Math.random());
        }
        const b = 0.78 + fill * 0.45;
        heartCol[i * 3] = hc[0] * b;
        heartCol[i * 3 + 1] = hc[1] * b;
        heartCol[i * 3 + 2] = hc[2] * b;
      } else if (i < nHeartBody + nHeartHalo) {
        // Orbiting champagne & blush stardust ring around the heart
        const t = sampleHeartT();
        const pt = heartXY(t);
        const s = heartScale * (1.1 + Math.random() * 0.42);
        heartPos[i * 3] = pt.x * s;
        heartPos[i * 3 + 1] = pt.y * s + heartCenterY;
        heartPos[i * 3 + 2] = gauss() * 1.35;
        const hc = Math.random() < 0.55 ? ATELIER_PALETTE.champagne : ATELIER_PALETTE.frostedPink;
        heartCol[i * 3] = hc[0] * 0.92;
        heartCol[i * 3 + 1] = hc[1] * 0.92;
        heartCol[i * 3 + 2] = hc[2] * 0.92;
      } else {
        // Shimmering floor reflection mist right above the obsidian mirror
        const r = 1.2 + Math.pow(Math.random(), 1.2) * 3.8;
        const a = Math.random() * Math.PI * 2;
        heartPos[i * 3] = Math.cos(a) * r;
        heartPos[i * 3 + 1] = TREE_BASE_Y + 0.04 + Math.abs(gauss()) * 0.12;
        heartPos[i * 3 + 2] = Math.sin(a) * r;
        const hc = mixRgb(ATELIER_PALETTE.pearlPink, ATELIER_PALETTE.champagne, Math.random());
        heartCol[i * 3] = hc[0] * 0.78;
        heartCol[i * 3 + 1] = hc[1] * 0.78;
        heartCol[i * 3 + 2] = hc[2] * 0.78;
      }
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aHeartPos', new THREE.BufferAttribute(heartPos, 3));
    geo.setAttribute('aHeartColor', new THREE.BufferAttribute(heartCol, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSparkle', new THREE.BufferAttribute(sparkles, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: particleVert,
      fragmentShader: particleFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uReveal: { value: revealed ? 1 : 0 },
        uMorph: { value: shape === 'heart' ? 1 : 0 },
        uPixelRatio: { value: Math.min(gl.getPixelRatio(), 1.5) },
      },
    });

    return { particleGeo: geo, particleMat: mat };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [particleCount, gl]);

  /* ---- 2. Real 3D PBR glossy rose-gold & pearl baubles ---- */
  const { roseGoldBaubles, pearlBaubles } = useMemo(() => {
    const rosePalette = ['#e8a0b0', '#df8da4', '#f3ce90', '#e9a9b9', '#d67e96'];
    const pearlPalette = ['#fff3f7', '#ffe2ec', '#fff0e6', '#ffd6e5'];
    const rg: BaubleData[] = [];
    const pl: BaubleData[] = [];

    const rgCount = isMobile ? 48 : 74;
    const plCount = isMobile ? 32 : 48;
    const goldenAngle = 2.399963229728653;

    for (let i = 0; i < rgCount; i++) {
      const t = (i + 0.5) / rgCount;
      const h = 0.06 + Math.pow(t, 0.85) * 0.84;
      const angle = i * goldenAngle + 0.35;
      const r = treeRadiusAt(h) * (0.93 + (i % 3) * 0.04);
      const y = TREE_BASE_Y + h * TREE_HEIGHT;
      const scale = (0.095 + ((i * 37) % 10) * 0.0072) * (1 - h * 0.32);
      rg.push({
        position: [Math.cos(angle) * r, y, Math.sin(angle) * r],
        scale,
        color: rosePalette[i % rosePalette.length],
      });
    }

    for (let i = 0; i < plCount; i++) {
      const t = (i + 0.5) / plCount;
      const h = 0.08 + Math.pow(t, 0.82) * 0.84;
      const angle = i * goldenAngle + 1.95;
      const r = treeRadiusAt(h) * (0.96 + (i % 2) * 0.035);
      const y = TREE_BASE_Y + h * TREE_HEIGHT;
      const scale = (0.085 + ((i * 23) % 9) * 0.0068) * (1 - h * 0.28);
      pl.push({
        position: [Math.cos(angle) * r, y, Math.sin(angle) * r],
        scale,
        color: pearlPalette[i % pearlPalette.length],
      });
    }

    return { roseGoldBaubles: rg, pearlBaubles: pl };
  }, [isMobile]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (roseGoldRef.current) {
      roseGoldBaubles.forEach((b, i) => {
        dummy.position.set(...b.position);
        dummy.scale.setScalar(b.scale);
        dummy.updateMatrix();
        roseGoldRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(b.color);
        roseGoldRef.current!.setColorAt(i, color);
      });
      roseGoldRef.current.instanceMatrix.needsUpdate = true;
      if (roseGoldRef.current.instanceColor) roseGoldRef.current.instanceColor.needsUpdate = true;
    }

    if (pearlRef.current) {
      pearlBaubles.forEach((b, i) => {
        dummy.position.set(...b.position);
        dummy.scale.setScalar(b.scale);
        dummy.updateMatrix();
        pearlRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(b.color);
        pearlRef.current!.setColorAt(i, color);
      });
      pearlRef.current.instanceMatrix.needsUpdate = true;
      if (pearlRef.current.instanceColor) pearlRef.current.instanceColor.needsUpdate = true;
    }
  }, [roseGoldBaubles, pearlBaubles]);

  /* ---- 3. Warm golden fairy-light spiral + metallic ribbon ---- */
  const { fairyGeo, fairyMat, ribbonGeo } = useMemo(() => {
    const turns = 5.5;
    const bulbCount = isMobile ? 180 : 260;
    const pos = new Float32Array(bulbCount * 3);
    const phases = new Float32Array(bulbCount);
    const sizes = new Float32Array(bulbCount);
    const curvePoints: THREE.Vector3[] = [];

    for (let i = 0; i < bulbCount; i++) {
      const h = 0.03 + (i / (bulbCount - 1)) * 0.93;
      const angle = h * Math.PI * 2 * turns;
      const r = treeRadiusAt(h) * 1.04 + 0.04;
      const x = Math.cos(angle) * r;
      const y = TREE_BASE_Y + h * TREE_HEIGHT;
      const z = Math.sin(angle) * r;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      phases[i] = i * 0.45 + Math.random() * 2.0;
      sizes[i] = 0.65 + (i % 4 === 0 ? 0.45 : 0.12);
      if (i % 2 === 0 || i === bulbCount - 1) {
        curvePoints.push(new THREE.Vector3(x, y, z));
      }
    }

    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    fGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    fGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const fMat = new THREE.ShaderMaterial({
      vertexShader: fairyVert,
      fragmentShader: fairyFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 1 },
        uPixelRatio: { value: Math.min(gl.getPixelRatio(), 1.5) },
      },
    });

    const curve = new THREE.CatmullRomCurve3(curvePoints);
    const rGeo = new THREE.TubeGeometry(curve, isMobile ? 120 : 200, 0.011, 6, false);

    return { fairyGeo: fGeo, fairyMat: fMat, ribbonGeo: rGeo };
  }, [isMobile, gl]);

  /* ---- 4. Rising Heart Starlight Motes (Heart mode only) ---- */
  const { risingGeo, risingMat } = useMemo(() => {
    const count = isMobile ? 180 : 280;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const r = 0.8 + Math.random() * 4.8;
      const a = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.random() * 9.5;
      pos[i * 3 + 2] = Math.sin(a) * r;
      speeds[i] = 0.55 + Math.random() * 0.95;
      phases[i] = Math.random() * Math.PI * 2;
      sizes[i] = 0.55 + Math.random() * 1.1;
      const c =
        i % 3 === 0
          ? ATELIER_PALETTE.champagne
          : i % 3 === 1
            ? ATELIER_PALETTE.pearlPink
            : ATELIER_PALETTE.petalWhite;
      col[i * 3] = c[0];
      col[i * 3 + 1] = c[1];
      col[i * 3 + 2] = c[2];
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    g.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const m = new THREE.ShaderMaterial({
      vertexShader: risingVert,
      fragmentShader: risingFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uStrength: { value: 0 },
        uPixelRatio: { value: Math.min(gl.getPixelRatio(), 1.5) },
      },
    });
    return { risingGeo: g, risingMat: m };
  }, [isMobile, gl]);

  useEffect(() => {
    return () => {
      particleGeo.dispose();
      particleMat.dispose();
      fairyGeo.dispose();
      fairyMat.dispose();
      ribbonGeo.dispose();
      risingGeo.dispose();
      risingMat.dispose();
    };
  }, [particleGeo, particleMat, fairyGeo, fairyMat, ribbonGeo, risingGeo, risingMat]);

  useFrame((state, delta) => {
    if (paused) return;
    const t = state.clock.elapsedTime;
    revealRef.current = THREE.MathUtils.damp(revealRef.current, revealed ? 1 : 0, 2.2, delta);
    const targetMorph = shape === 'heart' ? 1 : 0;
    morphRef.current = THREE.MathUtils.damp(morphRef.current, targetMorph, 1.9, delta);

    const m = morphRef.current;
    const treeVis = Math.max(0, 1 - m * 1.45);

    particleMat.uniforms.uTime.value = t;
    particleMat.uniforms.uReveal.value = revealRef.current;
    particleMat.uniforms.uMorph.value = m;

    fairyMat.uniforms.uTime.value = t;
    fairyMat.uniforms.uOpacity.value = treeVis;

    risingMat.uniforms.uTime.value = t;
    risingMat.uniforms.uStrength.value = THREE.MathUtils.smoothstep(m, 0.35, 0.95);

    if (solidTreeGroupRef.current) {
      solidTreeGroupRef.current.visible = treeVis > 0.015;
      solidTreeGroupRef.current.scale.setScalar(Math.max(0.001, treeVis));
    }

    if (heartLightRef.current) {
      const pulse = 1 + Math.sin(t * 7.2) * 0.14;
      heartLightRef.current.intensity = m * 5.2 * pulse;
    }
  });

  return (
    <group>
      {/* Dual-state morphing particle cloud: Frosted Pink Tree <-> Giant Beating Heart */}
      <points geometry={particleGeo} material={particleMat} frustumCulled={false} />

      {/* Solid PBR baubles & champagne ribbon (fade out cleanly during Heart mode) */}
      <group ref={solidTreeGroupRef}>
        <instancedMesh ref={roseGoldRef} args={[undefined, undefined, roseGoldBaubles.length]} castShadow={false}>
          <sphereGeometry args={[1, isMobile ? 16 : 24, isMobile ? 16 : 24]} />
          <meshPhysicalMaterial
            color="#ffffff"
            metalness={0.85}
            roughness={0.18}
            clearcoat={1}
            clearcoatRoughness={0.08}
            envMapIntensity={1.65}
          />
        </instancedMesh>

        <instancedMesh ref={pearlRef} args={[undefined, undefined, pearlBaubles.length]} castShadow={false}>
          <sphereGeometry args={[1, isMobile ? 16 : 24, isMobile ? 16 : 24]} />
          <meshPhysicalMaterial
            color="#ffffff"
            metalness={0.32}
            roughness={0.14}
            clearcoat={1}
            clearcoatRoughness={0.05}
            iridescence={0.65}
            iridescenceIOR={1.35}
            envMapIntensity={1.5}
          />
        </instancedMesh>

        <mesh geometry={ribbonGeo}>
          <meshStandardMaterial
            color="#f4d08c"
            emissive="#f4c474"
            emissiveIntensity={0.45}
            metalness={0.9}
            roughness={0.22}
          />
        </mesh>
      </group>

      {/* Warm twinkling fairy-light spiral (fades out in Heart mode) */}
      <points geometry={fairyGeo} material={fairyMat} frustumCulled={false} />

      {/* Rising pearlescent & champagne sparks in Heart mode */}
      <points geometry={risingGeo} material={risingMat} frustumCulled={false} />

      {/* Warm inner lights illuminating baubles & mirror floor reflection */}
      <pointLight position={[0, 0.2, 0]} color="#ffb3ce" intensity={3.0} distance={8.5} decay={2} />
      <pointLight position={[0, -2.0, 0]} color="#f5d293" intensity={2.4} distance={7.5} decay={2} />
      <pointLight ref={heartLightRef} position={[0, 0.72, 1.0]} color="#ff9ec8" intensity={0} distance={10} decay={2} />
    </group>
  );
}
