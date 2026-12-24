import { useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { MemoryLetter } from '../data/content';

interface Props {
  letters: MemoryLetter[];
  readIds: Set<number>;
  paused: boolean;
  showLabels: boolean;
  isMobile: boolean;
  onSelect: (id: number, worldPos: THREE.Vector3) => void;
}

const ORB_COLORS = ['#ffd782', '#ff7aa8', '#8ec5ff', '#fff6e5'];
const ORB_HEIGHTS = [1.9, -0.4, 0.9, -1.9];

function useGlowTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d')!;
    const grd = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.2, 'rgba(255,255,255,0.6)');
    grd.addColorStop(0.5, 'rgba(255,255,255,0.15)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
}

function Orb({
  letter,
  index,
  read,
  showLabel,
  glow,
  radius,
  onSelect,
}: {
  letter: MemoryLetter;
  index: number;
  read: boolean;
  showLabel: boolean;
  glow: THREE.Texture;
  radius: number;
  onSelect: Props['onSelect'];
}) {
  const group = useRef<THREE.Group>(null);
  const core = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const color = ORB_COLORS[index % ORB_COLORS.length];

  const angle = (index / 4) * Math.PI * 2 + 0.6;
  const base = useMemo(
    () => new THREE.Vector3(Math.cos(angle) * radius, ORB_HEIGHTS[index % 4], Math.sin(angle) * radius),
    [angle, radius, index],
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      group.current.position.set(base.x, base.y + Math.sin(t * 1.1 + index * 1.7) * 0.18, base.z);
      const target = hovered ? 1.25 : 1;
      const s = THREE.MathUtils.damp(group.current.scale.x, target, 6, delta);
      group.current.scale.setScalar(s);
    }
    if (core.current) {
      core.current.rotation.y += delta * 0.8;
      core.current.rotation.x += delta * 0.4;
    }
    if (ring.current) {
      ring.current.rotation.x = Math.PI / 2 + Math.sin(t * 0.7 + index) * 0.5;
      ring.current.rotation.z += delta * 0.6;
    }
  });

  const select = (e?: ThreeEvent<MouseEvent>) => {
    e?.stopPropagation();
    if (!group.current) return;
    const p = new THREE.Vector3();
    group.current.getWorldPosition(p);
    onSelect(letter.id, p);
  };

  return (
    <group ref={group}>
      {/* generous invisible hit area for fingers */}
      <mesh
        onClick={select}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = '';
        }}
      >
        <sphereGeometry args={[0.75, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={core}>
        <icosahedronGeometry args={[0.2, 1]} />
        <meshBasicMaterial color={color} toneMapped={false} wireframe={false} />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[0.3, 1]} />
        <meshBasicMaterial color={color} transparent opacity={0.22} wireframe toneMapped={false} />
      </mesh>
      <mesh ref={ring}>
        <torusGeometry args={[0.46, 0.012, 8, 64]} />
        <meshBasicMaterial color={read ? '#ffd782' : color} transparent opacity={0.9} toneMapped={false} />
      </mesh>
      <sprite scale={[1.9, 1.9, 1]}>
        <spriteMaterial map={glow} color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.85} />
      </sprite>
      {showLabel && (
        <Html position={[0, 0.62, 0]} center zIndexRange={[20, 10]} style={{ pointerEvents: 'auto' }}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              select();
            }}
            className={`orb-label ${read ? 'orb-label--read' : ''}`}
          >
            <span className="text-amber-200">{read ? '♥' : '✦'}</span>
            <span>{letter.orbLabel}</span>
            {read && <span className="ml-0.5 text-[10px] text-amber-200/90">✓</span>}
          </button>
        </Html>
      )}
    </group>
  );
}

/** 4 luminous memory orbs slowly orbiting the tree. */
export default function MemoryOrbs({ letters, readIds, paused, showLabels, isMobile, onSelect }: Props) {
  const ring = useRef<THREE.Group>(null);
  const glow = useGlowTexture();
  const radius = isMobile ? 3.3 : 4.4;

  useFrame((_, delta) => {
    if (ring.current && !paused) ring.current.rotation.y += delta * 0.07;
  });

  return (
    <group ref={ring}>
      {letters.map((l, i) => (
        <Orb
          key={l.id}
          letter={l}
          index={i}
          read={readIds.has(l.id)}
          showLabel={showLabels}
          glow={glow}
          radius={radius}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
}
