import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TREE_TOP_Y } from '../utils/particleShapes';

/** Radiant golden 5-point crystal star crowning the tree. */
export default function TreeStarCrown({ visible }: { visible: boolean }) {
  const group = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Mesh>(null);
  const scaleRef = useRef(0);

  const starGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const spikes = 5;
    const outer = 0.42;
    const inner = 0.18;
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
      bevelThickness: 0.07,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    g.center();
    return g;
  }, []);

  const haloTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d')!;
    const grd = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,240,200,1)');
    grd.addColorStop(0.25, 'rgba(255,215,130,0.55)');
    grd.addColorStop(1, 'rgba(255,215,130,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    scaleRef.current = THREE.MathUtils.damp(scaleRef.current, visible ? 1 : 0, 3, delta);
    const t = state.clock.elapsedTime;
    const s = scaleRef.current * (1 + Math.sin(t * 2.2) * 0.05);
    g.scale.setScalar(Math.max(s, 0.0001));
    g.visible = scaleRef.current > 0.01;
    g.rotation.y += delta * 0.9;
    g.position.y = TREE_TOP_Y + 0.35 + Math.sin(t * 1.3) * 0.06;
    if (halo.current) {
      const m = halo.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.75 + Math.sin(t * 3) * 0.2;
      halo.current.rotation.z = t * 0.2;
    }
  });

  return (
    <group ref={group} position={[0, TREE_TOP_Y + 0.35, 0]}>
      <mesh geometry={starGeo}>
        <meshStandardMaterial
          color="#ffd782"
          emissive="#ffb347"
          emissiveIntensity={2.4}
          metalness={0.6}
          roughness={0.25}
          toneMapped={false}
        />
      </mesh>
      <mesh>
        <octahedronGeometry args={[0.14, 0]} />
        <meshBasicMaterial color="#fff6e5" toneMapped={false} />
      </mesh>
      {/* billboard glow halo (faces camera via sprite) */}
      <sprite scale={[2.4, 2.4, 1]}>
        <spriteMaterial map={haloTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.9} />
      </sprite>
      <mesh ref={halo}>
        <ringGeometry args={[0.55, 0.58, 64]} />
        <meshBasicMaterial color="#ffd782" transparent opacity={0.8} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <pointLight color="#ffd782" intensity={6} distance={6} decay={2} />
    </group>
  );
}
