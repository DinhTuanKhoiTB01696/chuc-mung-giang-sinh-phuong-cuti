import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, Sparkles, Stars } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import gsap from 'gsap';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import RealisticPinkTree, { type TreeShape } from './RealisticPinkTree';
import TreeStarCrown from './TreeStarCrown';
import ReflectorFloor from './ReflectorFloor';
import TreePolaroids from './TreePolaroids';
import CrystalHeartFrame from './CrystalHeartFrame';
import Snowfall3D from './Snowfall3D';
import GoldenBurst from './GoldenBurst';
import { MEMORY_CHAPTERS } from '../data/content';

export type Stage = 'intro' | 'atelier';

interface Props {
  stage: Stage;
  shape: TreeShape;
  isMobile: boolean;
  unlockedUpTo: number;
  completedIds: Set<number>;
  /** Pauses continuous 3D WebGL loop while text modals are open to save mobile GPU/CPU without unmounting Canvas */
  paused: boolean;
  cleanView: boolean;
  burstKey: number;
  onChapterSelect: (chapterId: number) => void;
}

const TARGET = new THREE.Vector3(0, 0.25, 0);

/** Deep velvety midnight-plum to obsidian-rose gradient backdrop (#0b0610 -> #040308). */
function AtelierBackdrop() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {},
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0.9999, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vec2 p = vUv - vec2(0.5, 0.48);
            float d = length(p * vec2(1.05, 1.25));
            vec3 plumCenter = vec3(0.065, 0.032, 0.088);
            vec3 obsidian   = vec3(0.016, 0.012, 0.031);
            vec3 col = mix(plumCenter, obsidian, smoothstep(0.0, 0.85, d));
            float halo = exp(-d * d * 4.2);
            col += vec3(0.16, 0.055, 0.115) * halo * 0.42;
            col += vec3(0.11, 0.068, 0.042) * smoothstep(0.55, 0.0, vUv.y) * 0.18;
            gl_FragColor = vec4(pow(col, vec3(2.2)), 1.0);
          }
        `,
      }),
    [],
  );

  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh renderOrder={-1000} frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

interface RigProps {
  stage: Stage;
  shape: TreeShape;
  isMobile: boolean;
  paused: boolean;
  focus: { pos: THREE.Vector3; n: number } | null;
  celebrationKey: number;
}

function CameraRig({ stage, shape, isMobile, paused, focus, celebrationKey }: RigProps) {
  const camera = useThree((s) => s.camera);
  const controls = useRef<OrbitControlsImpl>(null);
  const homeDist = isMobile ? 13.6 : 10.6;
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

  useEffect(() => {
    if (stage !== 'atelier') return;
    const to = new THREE.Vector3(0.9, isMobile ? 1.15 : 1.05, homeDist);
    tweenTo(to, 2.8, 'power2.inOut', () => setReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  useEffect(() => {
    if (stage !== 'atelier') return;
    if (shape === 'heart') {
      const d = isMobile ? 13.8 : 10.8;
      tweenTo(new THREE.Vector3(0, 0.9, d), 1.9, 'power2.inOut');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape]);

  useEffect(() => {
    if (!focus) return;
    const dir = focus.pos.clone().sub(TARGET);
    dir.y = 0;
    if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
    dir.normalize();
    const dist = isMobile ? 10.4 : 8.2;
    const to = TARGET.clone().add(dir.multiplyScalar(dist));
    to.y = THREE.MathUtils.clamp(focus.pos.y * 0.55 + 0.75, -0.4, 3.2);
    tweenTo(to, 0.95, 'power2.inOut');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);

  useEffect(() => {
    if (!celebrationKey || shape === 'heart') return;
    const angle = Math.atan2(camera.position.x, camera.position.z);
    const d = homeDist + 0.8;
    tweenTo(new THREE.Vector3(Math.sin(angle) * d, 1.3, Math.cos(angle) * d), 1.8, 'power2.inOut');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [celebrationKey]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={TARGET}
      enableDamping
      dampingFactor={0.055}
      enablePan={false}
      minDistance={5.8}
      maxDistance={ready ? 16.5 : 32}
      minPolarAngle={Math.PI * 0.22}
      maxPolarAngle={Math.PI * 0.515}
      enableZoom={stage === 'atelier' && !paused}
      enableRotate={stage === 'atelier' && !paused}
      autoRotate={!paused}
      autoRotateSpeed={stage === 'intro' ? 0.35 : shape === 'heart' ? 0.45 : 0.42}
      rotateSpeed={0.6}
      zoomSpeed={0.68}
    />
  );
}

export default function Scene3D({
  stage,
  shape,
  isMobile,
  unlockedUpTo,
  completedIds,
  paused,
  cleanView,
  burstKey,
  onChapterSelect,
}: Props) {
  const [focus, setFocus] = useState<{ pos: THREE.Vector3; n: number } | null>(null);
  const timerRef = useRef<number>();

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const handlePolaroidSelect = (chapterId: number, pos: THREE.Vector3) => {
    if (paused) return;
    if (chapterId > unlockedUpTo) {
      onChapterSelect(chapterId);
      return;
    }
    setFocus((f) => ({ pos, n: (f?.n ?? 0) + 1 }));
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => onChapterSelect(chapterId), 420);
  };

  const isTree = shape === 'tree';

  return (
    <Canvas
      frameloop={paused ? 'demand' : 'always'}
      dpr={[1, 1.5]}
      gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
      camera={{ position: [0, 2.2, isMobile ? 22 : 18.5], fov: isMobile ? 56 : 46, near: 0.1, far: 160 }}
      style={{ position: 'fixed', inset: 0, touchAction: 'none' }}
    >
      <AtelierBackdrop />

      <ambientLight intensity={0.4} color="#ffdbe8" />
      <directionalLight position={[6, 10, 8]} intensity={1.35} color="#fff0dc" />
      <directionalLight position={[-7, 5, -5]} intensity={0.75} color="#ff9ec4" />

      <Suspense fallback={null}>
        <Environment resolution={256}>
          <Lightformer form="ring" intensity={2.4} position={[0, 8, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 8, 1]} color="#ffe7c2" />
          <Lightformer form="rect" intensity={2.2} position={[-6, 3, 5]} rotation={[0, Math.PI / 3, 0]} scale={[6, 8, 1]} color="#ffb8d4" />
          <Lightformer form="rect" intensity={1.8} position={[6, 2, -4]} rotation={[0, -Math.PI / 2.2, 0]} scale={[5, 6, 1]} color="#f5d293" />
          <Lightformer form="circle" intensity={1.5} position={[0, 1, 7]} scale={[4, 4, 1]} color="#fff5f8" />
        </Environment>

        <Stars radius={55} depth={35} count={isMobile ? 1200 : 2400} factor={3} saturation={0.35} fade speed={paused ? 0 : 0.45} />
        <Sparkles count={isMobile ? 42 : 76} scale={[12, 9, 12]} size={2.4} speed={paused ? 0 : 0.26} color="#f5d293" opacity={0.72} />
        <Sparkles count={isMobile ? 32 : 56} scale={[14, 10, 14]} size={2.0} speed={paused ? 0 : 0.22} color="#ff9ec2" opacity={0.62} />

        <Snowfall3D count={isMobile ? 260 : 420} paused={paused} />

        <RealisticPinkTree isMobile={isMobile} revealed={stage === 'atelier'} shape={shape} paused={paused} />
        <TreeStarCrown visible={isTree} paused={paused} />
        <ReflectorFloor isMobile={isMobile} />

        {stage === 'atelier' && (
          <>
            <TreePolaroids
              chapters={MEMORY_CHAPTERS}
              unlockedUpTo={unlockedUpTo}
              completedIds={completedIds}
              visible={isTree}
              showLabels={!paused && !cleanView}
              paused={paused}
              onSelect={handlePolaroidSelect}
            />

            <CrystalHeartFrame
              visible={!isTree}
              showHint={!paused && !cleanView}
              paused={paused}
            />
          </>
        )}

        <GoldenBurst trigger={burstKey} count={isMobile ? 1200 : 1900} />
      </Suspense>

      <CameraRig
        stage={stage}
        shape={shape}
        isMobile={isMobile}
        paused={paused}
        focus={focus}
        celebrationKey={burstKey}
      />

      {/* High luminanceThreshold=0.95 ensures ONLY glowing particles/fairy-lights bloom while photos stay crisp */}
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={0.95} intensity={shape === 'heart' ? 1.05 : 0.95} radius={0.62} />
        <Vignette eskil={false} offset={0.18} darkness={0.65} />
      </EffectComposer>
    </Canvas>
  );
}
