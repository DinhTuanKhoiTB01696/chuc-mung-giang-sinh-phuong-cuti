import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TREE_TOP_Y } from './RealisticPinkTree';

/** Sculpted champagne-gold 3D faceted star crowning the tree; fades out smoothly in Heart mode. */
export default function TreeStarCrown({ visible, paused = false }: { visible: boolean; paused?: boolean }) {
  const group = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const visRef = useRef(visible ? 1 : 0);

  const starGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const spikes = 5;
    const outer = 0.44;
    const inner = 0.175;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i / (spikes * 2)) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.085,
      bevelSize: 0.05,
      bevelSegments: 3,
    });
    g.center();
    return g;
  }, []);

  const haloTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d')!;
    const grd = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,244,224,1)');
    grd.addColorStop(0.28, 'rgba(247,213,148,0.52)');
    grd.addColorStop(0.6, 'rgba(255,172,208,0.18)');
    grd.addColorStop(1, 'rgba(247,213,148,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  useFrame((state, delta) => {
    if (paused) return;
    const g = group.current;
    if (!g) return;
    visRef.current = THREE.MathUtils.damp(visRef.current, visible ? 1 : 0, 3.2, delta);
    const v = visRef.current;
    g.visible = v > 0.015;
    const t = state.clock.elapsedTime;
    const pulse = (1 + Math.sin(t * 2.1) * 0.04) * Math.max(0.001, v);
    g.scale.setScalar(pulse);
    g.rotation.y += delta * 0.72;
    g.position.y = TREE_TOP_Y + 0.34 + Math.sin(t * 1.4) * 0.045;
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.25;
      ringRef.current.rotation.x = Math.sin(t * 0.6) * 0.22;
    }
    if (lightRef.current) {
      lightRef.current.intensity = 5.2 * v;
    }
  });

  return (
    <group ref={group} position={[0, TREE_TOP_Y + 0.34, 0]}>
      <mesh geometry={starGeo}>
        <meshPhysicalMaterial
          color="#f7d698"
          emissive="#f4c472"
          emissiveIntensity={1.45}
          metalness={0.85}
          roughness={0.14}
          clearcoat={1}
          toneMapped={false}
        />
      </mesh>
      <mesh>
        <octahedronGeometry args={[0.13, 0]} />
        <meshBasicMaterial color="#fff7ec" toneMapped={false} />
      </mesh>
      <sprite scale={[2.25, 2.25, 1]}>
        <spriteMaterial map={haloTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.88} />
      </sprite>
      <mesh ref={ringRef}>
        <ringGeometry args={[0.56, 0.585, 64]} />
        <meshBasicMaterial color="#f7d698" transparent opacity={0.62} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <pointLight ref={lightRef} color="#f7d698" intensity={5.2} distance={7} decay={2} />
    </group>
  );
}
