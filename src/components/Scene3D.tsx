import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Sparkles, Stars } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import gsap from 'gsap';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import MorphingParticles from './MorphingParticles';
import TreeStarCrown from './TreeStarCrown';
import Snowfall3D from './Snowfall3D';
import MemoryOrbs from './MemoryOrbs';
import GoldenBurst from './GoldenBurst';
import { MEMORY_LETTERS } from '../data/content';
import type { ShapeName } from '../utils/particleShapes';

export type Stage = 'intro' | 'universe';

interface Props {
  stage: Stage;
  shape: ShapeName;
  isMobile: boolean;
  readIds: Set<number>;
  letterOpen: boolean;
  cleanView: boolean;
  burstKey: number;
  onOrbSelect: (id: number) => void;
}

const TARGET = new THREE.Vector3(0, 0.3, 0);

/* Fullscreen deep-space gradient drawn behind everything. */
function CosmicBackdrop() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {},
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }
        `,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vec2 p = vUv - 0.5;
            float d = length(p * vec2(1.0, 1.25));
            vec3 center = vec3(0.012, 0.02, 0.063);   // #030510
            vec3 outer  = vec3(0.043, 0.063, 0.149);  // #0b1026
            vec3 col = mix(center, outer, smoothstep(0.0, 0.75, d));
            // faint aurora wash near the top
            col += vec3(0.10, 0.16, 0.30) * 0.10 * smoothstep(0.1, 0.6, vUv.y) * (1.0 - d);
            col += vec3(0.30, 0.10, 0.20) * 0.05 * smoothstep(0.5, 0.0, vUv.y);
            // colors above are authored in sRGB; output is linear -> sRGB converted
            gl_FragColor = vec4(pow(col, vec3(2.2)), 1.0);
          }
        `,
      }),
    [],
  );
  return (
    <mesh renderOrder={-1000} frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

interface RigProps {
  stage: Stage;
  isMobile: boolean;
  letterOpen: boolean;
  focus: { pos: THREE.Vector3; n: number } | null;
  finaleKey: number;
}

function CameraRig({ stage, isMobile, letterOpen, focus, finaleKey }: RigProps) {
  const camera = useThree((s) => s.camera);
  const controls = useRef<OrbitControlsImpl>(null);
  const homeDist = isMobile ? 15 : 12;
  const [ready, setReady] = useState(false);

  const tweenTo = (to: THREE.Vector3, duration: number, ease = 'power3.inOut', onComplete?: () => void) => {
    const c = controls.current;
    gsap.killTweensOf(camera.position);
    if (c) c.enabled = false;
    gsap.to(camera.position, {
      x: to.x,
      y: to.y,
      z: to.z,
      duration,
      ease,
      onUpdate: () => {
        camera.lookAt(TARGET);
      },
      onComplete: () => {
        if (c) {
          c.enabled = true;
          c.update();
        }
        onComplete?.();
      },
    });
  };

  // Cinematic fly-in after the intro ignite
  useEffect(() => {
    if (stage !== 'universe') return;
    const dir = camera.position.clone().sub(TARGET).normalize();
    const to = TARGET.clone().add(dir.multiplyScalar(homeDist));
    to.y = isMobile ? 1.2 : 1.4;
    tweenTo(to, 3.4, 'power2.inOut', () => setReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  // Glide slightly toward a tapped orb
  useEffect(() => {
    if (!focus) return;
    const dir = focus.pos.clone().sub(TARGET);
    dir.y = 0;
    dir.normalize();
    const dist = isMobile ? 11.5 : 9;
    const to = TARGET.clone().add(dir.multiplyScalar(dist));
    to.y = focus.pos.y * 0.6 + 0.8;
    tweenTo(to, 1.1, 'power2.inOut');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);

  // Finale: face the heart head-on
  useEffect(() => {
    if (!finaleKey) return;
    const angle = Math.atan2(camera.position.x, camera.position.z);
    const d = homeDist + 0.5;
    tweenTo(new THREE.Vector3(Math.sin(angle) * d, 0.8, Math.cos(angle) * d), 2.2, 'power2.inOut');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finaleKey]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={TARGET}
      enableDamping
      dampingFactor={0.05}
      enablePan={false}
      minDistance={5}
      maxDistance={ready ? 16 : 40}
      enableZoom={stage === 'universe'}
      enableRotate={stage === 'universe'}
      autoRotate={!letterOpen}
      autoRotateSpeed={stage === 'intro' ? 0.25 : 0.45}
      rotateSpeed={0.6}
      zoomSpeed={0.7}
    />
  );
}

export default function Scene3D({ stage, shape, isMobile, readIds, letterOpen, cleanView, burstKey, onOrbSelect }: Props) {
  const count = isMobile ? 6500 : 11000;
  const [focus, setFocus] = useState<{ pos: THREE.Vector3; n: number } | null>(null);
  const timer = useRef<number>();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleSelect = (id: number, pos: THREE.Vector3) => {
    if (letterOpen) return;
    setFocus((f) => ({ pos, n: (f?.n ?? 0) + 1 }));
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => onOrbSelect(id), 650);
  };

  return (
    <Canvas
      dpr={[1, 1.5]}
      gl={{ antialias: false, powerPreference: 'high-performance', alpha: false }}
      camera={{ position: [0, 2.5, isMobile ? 30 : 26], fov: isMobile ? 60 : 50, near: 0.1, far: 200 }}
      style={{ position: 'fixed', inset: 0, touchAction: 'none' }}
    >
      <CosmicBackdrop />
      <ambientLight intensity={0.35} />
      <Suspense fallback={null}>
        <Stars radius={60} depth={40} count={isMobile ? 1500 : 3000} factor={3.5} saturation={0.35} fade speed={0.6} />
        <Sparkles count={isMobile ? 45 : 80} scale={[14, 10, 14]} size={2.6} speed={0.3} color="#ffd782" opacity={0.75} />
        <Sparkles count={isMobile ? 25 : 40} scale={[16, 12, 16]} size={2} speed={0.2} color="#ff7aa8" opacity={0.55} />
        <Snowfall3D count={400} />
        <MorphingParticles shape={shape} count={count} revealed={stage === 'universe'} />
        <TreeStarCrown visible={shape === 'tree'} />
        {stage === 'universe' && (
          <MemoryOrbs
            letters={MEMORY_LETTERS}
            readIds={readIds}
            paused={letterOpen}
            showLabels={!letterOpen && !cleanView}
            isMobile={isMobile}
            onSelect={handleSelect}
          />
        )}
        <GoldenBurst trigger={burstKey} count={isMobile ? 1200 : 2000} />
      </Suspense>
      <CameraRig stage={stage} isMobile={isMobile} letterOpen={letterOpen} focus={focus} finaleKey={burstKey} />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={0.2} intensity={1.35} radius={0.75} />
        <Vignette eskil={false} offset={0.15} darkness={0.75} />
      </EffectComposer>
    </Canvas>
  );
}
