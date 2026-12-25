import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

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
  petalWhite: toLinear('#fff3f8'),
  champagne: toLinear('#f7d594'),
  warmGold: toLinear('#ffdba3'),
};

const particleVert = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform float uPixelRatio;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aSparkle;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    // Gentle helical breathing swirl
    float swirlAngle = uTime * 0.14 + p.y * 0.18 + aPhase * 0.25;
    float breathe = 1.0 + sin(uTime * 1.1 + aPhase) * 0.015;
    p.xz *= breathe;
    p.x += cos(swirlAngle) * 0.028 * aSparkle;
    p.z += sin(swirlAngle) * 0.028 * aSparkle;
    p.y += sin(uTime * 0.9 + aPhase) * 0.022;

    // Smooth expansion when revealed from intro
    float spread = mix(1.18, 1.0, uReveal);
    p *= spread;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float twinkle = 0.68 + 0.32 * sin(uTime * (2.2 + aSparkle * 3.0) + aPhase * 6.2831);
    float boost = mix(0.75, 1.15, uReveal);
    vColor = aColor * twinkle * boost;
    vAlpha = (0.65 + 0.35 * twinkle) * mix(0.72, 1.0, uReveal);
    gl_PointSize = aSize * uPixelRatio * (52.0 / max(-mv.z, 1.0));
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
    float a = (core * 0.9 + halo * 0.55) * vAlpha;
    gl_FragColor = vec4(vColor * (core * 1.35 + halo * 0.7), a);
  }
`;

const fairyVert = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aPhase;
  attribute float aSize;
  varying float vTwinkle;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vTwinkle = 0.58 + 0.42 * sin(uTime * 3.1 + aPhase);
    gl_PointSize = aSize * uPixelRatio * (86.0 / max(-mv.z, 1.0));
  }
`;

const fairyFrag = /* glsl */ `
  varying float vTwinkle;
  void main() {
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

interface BaubleData {
  position: [number, number, number];
  scale: number;
  color: string;
}

interface Props {
  isMobile: boolean;
  revealed: boolean;
}

/**
 * Luxury Pink Atelier 3D Christmas Tree:
 * - Swirling frosted-pink & champagne-gold particle cone (6k mobile / 11k desktop)
 * - Real 3D PBR glossy rose-gold & iridescent pearl baubles (MeshPhysicalMaterial clearcoat)
 * - Warm champagne fairy-light double spiral with delicate golden filament
 */
export default function RealisticPinkTree({ isMobile, revealed }: Props) {
  const gl = useThree((s) => s.gl);
  const particleCount = isMobile ? 6000 : 11000;
  const revealRef = useRef(revealed ? 1 : 0);
  const roseGoldRef = useRef<THREE.InstancedMesh>(null);
  const pearlRef = useRef<THREE.InstancedMesh>(null);
  const treeGroupRef = useRef<THREE.Group>(null);

  /* ---- 1. Frosted-pink & champagne particle cone ---- */
  const { particleGeo, particleMat } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(particleCount * 3);
    const col = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);
    const sparkles = new Float32Array(particleCount);

    const nCone = Math.floor(particleCount * 0.72);
    const nSwirl = Math.floor(particleCount * 0.14);
    const nBase = Math.floor(particleCount * 0.10);
    let idx = 0;

    const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

    // Main frosted pink evergreen silhouette
    const arms = 11;
    for (let k = 0; k < nCone; k++, idx++) {
      const h = Math.pow(Math.random(), 0.78);
      const arm = k % arms;
      const angle = (arm / arms) * Math.PI * 2 + h * Math.PI * 5.2 + gauss() * 0.34;
      const shell = 0.56 + 0.44 * Math.pow(Math.random(), 0.45);
      const r = treeRadiusAt(h) * shell;
      const y = TREE_BASE_Y + h * TREE_HEIGHT + gauss() * 0.055;

      // Outer tips are frostier petal-white & champagne; inner core is plush rose-pink
      const randTint = Math.random();
      let c: RGB;
      if (randTint < 0.44) {
        c = mixRgb(ATELIER_PALETTE.blushRose, ATELIER_PALETTE.frostedPink, shell);
      } else if (randTint < 0.76) {
        c = mixRgb(ATELIER_PALETTE.deepRose, ATELIER_PALETTE.blushRose, 0.35 + shell * 0.65);
      } else if (randTint < 0.90) {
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

    // Champagne-gold & rose stardust swirl ribbons wrapping the cone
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

    // Reflective rose-champagne snowglobe base stardust halo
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

    // Remaining floating pink-champagne snowglobe aura motes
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

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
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
        uPixelRatio: { value: Math.min(gl.getPixelRatio(), 1.5) },
      },
    });

    return { particleGeo: geo, particleMat: mat };
  }, [particleCount, gl, revealed]);

  /* ---- 2. Real 3D PBR glossy rose-gold & pearl baubles ---- */
  const { roseGoldBaubles, pearlBaubles } = useMemo(() => {
    const rosePalette = ['#e8a0b0', '#df8da4', '#f3ce90', '#e9a9b9', '#d67e96'];
    const pearlPalette = ['#fff3f7', '#ffe2ec', '#fff0e6', '#ffd6e5'];
    const rg: BaubleData[] = [];
    const pl: BaubleData[] = [];

    const rgCount = isMobile ? 48 : 74;
    const plCount = isMobile ? 32 : 48;
    const goldenAngle = 2.399963229728653; // Fibonacci spiral distribution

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
        uPixelRatio: { value: Math.min(gl.getPixelRatio(), 1.5) },
      },
    });

    const curve = new THREE.CatmullRomCurve3(curvePoints);
    const rGeo = new THREE.TubeGeometry(curve, isMobile ? 120 : 200, 0.011, 6, false);

    return { fairyGeo: fGeo, fairyMat: fMat, ribbonGeo: rGeo };
  }, [isMobile, gl]);

  useEffect(() => {
    return () => {
      particleGeo.dispose();
      particleMat.dispose();
      fairyGeo.dispose();
      fairyMat.dispose();
      ribbonGeo.dispose();
    };
  }, [particleGeo, particleMat, fairyGeo, fairyMat, ribbonGeo]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    revealRef.current = THREE.MathUtils.damp(revealRef.current, revealed ? 1 : 0, 2.2, delta);
    particleMat.uniforms.uTime.value = t;
    particleMat.uniforms.uReveal.value = revealRef.current;
    fairyMat.uniforms.uTime.value = t;
  });

  return (
    <group ref={treeGroupRef}>
      {/* Dense frosted-pink & champagne particle cone */}
      <points geometry={particleGeo} material={particleMat} frustumCulled={false} />

      {/* Glossy PBR Rose-Gold & Champagne Baubles */}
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

      {/* Glossy PBR Iridescent Blush-Pearl Baubles */}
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

      {/* Delicate champagne-gold spiral wire */}
      <mesh geometry={ribbonGeo}>
        <meshStandardMaterial
          color="#f4d08c"
          emissive="#f4c474"
          emissiveIntensity={0.45}
          metalness={0.9}
          roughness={0.22}
        />
      </mesh>

      {/* Warm twinkling fairy-light spiral */}
      <points geometry={fairyGeo} material={fairyMat} frustumCulled={false} />

      {/* Warm inner heart light illuminating baubles from inside the tree */}
      <pointLight position={[0, 0.2, 0]} color="#ffb3ce" intensity={3.2} distance={8} decay={2} />
      <pointLight position={[0, -2.0, 0]} color="#f5d293" intensity={2.4} distance={7} decay={2} />
    </group>
  );
}
