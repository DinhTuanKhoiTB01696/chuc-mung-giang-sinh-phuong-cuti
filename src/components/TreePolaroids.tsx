import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Check, Lock, Sparkles } from 'lucide-react';
import * as THREE from 'three';
import type { MemoryChapter } from '../data/content';
import { TREE_BASE_Y, TREE_HEIGHT, treeRadiusAt } from './RealisticPinkTree';

interface PolaroidItemProps {
  chapter: MemoryChapter;
  index: number;
  position: [number, number, number];
  angle: number;
  isUnlocked: boolean;
  isCompleted: boolean;
  isCurrent: boolean;
  showLabels: boolean;
  paused: boolean;
  onSelect: (chapterId: number, worldPos: THREE.Vector3) => void;
}

/** Loads a photo texture safely with square center-cover cropping so no image stretches. */
function useCoverTexture(url: string) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let disposed = false;
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        const img = tex.image as HTMLImageElement | undefined;
        if (img && img.width && img.height) {
          const aspect = img.width / img.height;
          if (aspect > 1) {
            tex.repeat.set(1 / aspect, 1);
            tex.offset.set((1 - 1 / aspect) / 2, 0);
          } else if (aspect < 1) {
            tex.repeat.set(1, aspect);
            // Bias slightly upward so portraits keep faces nicely centered
            tex.offset.set(0, (1 - aspect) * 0.62);
          }
        }
        tex.needsUpdate = true;
        setTexture(tex);
      },
      undefined,
      () => {
        // Keep null fallback color if loading fails
      },
    );

    return () => {
      disposed = true;
      setTexture((prev) => {
        prev?.dispose();
        return null;
      });
    };
  }, [url]);

  return texture;
}

function HangingPolaroid({
  chapter,
  index,
  position,
  angle,
  isUnlocked,
  isCompleted,
  isCurrent,
  showLabels,
  paused,
  onSelect,
}: PolaroidItemProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const photoTex = useCoverTexture(chapter.coverImage);

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  useFrame((state) => {
    const g = groupRef.current;
    if (!g || paused) return;
    const t = state.clock.elapsedTime;
    const swayAmp = isUnlocked ? 0.085 : 0.028;
    const speed = isUnlocked ? 1.35 : 0.7;
    g.rotation.z = Math.sin(t * speed + index * 1.35) * swayAmp;
    g.rotation.x = Math.cos(t * (speed * 0.8) + index * 0.9) * (swayAmp * 0.45);
    const targetScale = hovered ? 1.12 : isCurrent ? 1.04 + Math.sin(t * 2.8) * 0.035 : 1.0;
    g.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12);
  });

  const handleClick = () => {
    const worldPos = new THREE.Vector3(...position);
    if (groupRef.current) {
      groupRef.current.getWorldPosition(worldPos);
    }
    onSelect(chapter.id, worldPos);
  };

  // Orient Polaroid outward from the tree axis (facing away from center)
  const faceAngle = Math.atan2(position[0], position[2]);

  return (
    <group position={position} rotation={[0, faceAngle, 0]}>
      <group
        ref={groupRef}
        onClick={(e) => {
          e.stopPropagation();
          handleClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        {/* Rose-gold hanging clip & loop */}
        <mesh position={[0, 0.56, 0]}>
          <torusGeometry args={[0.055, 0.012, 10, 24]} />
          <meshPhysicalMaterial
            color={isUnlocked ? '#f5d293' : '#7b6270'}
            metalness={0.9}
            roughness={0.18}
            clearcoat={1}
          />
        </mesh>
        <mesh position={[0, 0.505, 0.004]}>
          <boxGeometry args={[0.14, 0.055, 0.04]} />
          <meshPhysicalMaterial
            color={isUnlocked ? '#e8a0b0' : '#65505e'}
            metalness={0.85}
            roughness={0.22}
          />
        </mesh>

        {/* Cream-white physical 3D Polaroid paper body */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.84, 1.02, 0.03]} />
          <meshStandardMaterial
            color={isUnlocked ? '#faf3f0' : '#584857'}
            emissive={isCurrent ? '#ffb4d0' : isUnlocked ? '#f0c6d4' : '#000000'}
            emissiveIntensity={isCurrent ? 0.34 : isUnlocked ? 0.16 : 0}
            roughness={0.55}
            metalness={0.05}
          />
        </mesh>

        {/* Subtle luminous frame rim for unlocked / current Polaroids */}
        {isUnlocked && (
          <mesh position={[0, 0, -0.018]}>
            <planeGeometry args={[0.92, 1.1]} />
            <meshBasicMaterial
              color={isCurrent ? '#ffd1e3' : '#f5d293'}
              transparent
              opacity={isCurrent ? 0.42 : 0.22}
              side={THREE.DoubleSide}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        )}

        {/* Front photo print */}
        <mesh position={[0, 0.085, 0.018]}>
          <planeGeometry args={[0.72, 0.72]} />
          <meshBasicMaterial
            map={photoTex ?? undefined}
            color={isUnlocked ? '#ffffff' : '#5a4a58'}
            transparent={!isUnlocked}
            opacity={isUnlocked ? 1 : 0.52}
          />
        </mesh>

        {/* Back side subtle stationery print so rotating behind the Polaroid looks finished */}
        <mesh position={[0, 0.085, -0.018]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.72, 0.72]} />
          <meshBasicMaterial
            map={photoTex ?? undefined}
            color={isUnlocked ? '#eedce2' : '#4a3c48'}
            transparent
            opacity={isUnlocked ? 0.82 : 0.4}
          />
        </mesh>

        {/* Frosted veil overlay for locked Polaroids */}
        {!isUnlocked && (
          <mesh position={[0, 0.085, 0.022]}>
            <planeGeometry args={[0.73, 0.73]} />
            <meshBasicMaterial color="#1d1122" transparent opacity={0.48} />
          </mesh>
        )}

        {/* Local warm shimmer light on the current next-to-read Polaroid */}
        {isCurrent && <pointLight position={[0, 0, 0.45]} color="#ff9ec2" intensity={1.4} distance={2.5} decay={2} />}

        {/* Floating chapter badge */}
        {showLabels && (
          <Html
            position={[0, -0.66, 0.04]}
            center
            distanceFactor={10}
            zIndexRange={[15, 0]}
            style={{ pointerEvents: 'auto' }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleClick();
              }}
              aria-label={`Mảnh ký ức ${chapter.orbLabel}`}
              className={`polaroid-pill ${
                !isUnlocked
                  ? 'polaroid-pill--locked'
                  : isCurrent
                    ? 'polaroid-pill--current'
                    : isCompleted
                      ? 'polaroid-pill--done'
                      : ''
              }`}
              style={{ transform: `rotate(${((angle % 0.08) - 0.04).toFixed(2)}rad)` }}
            >
              {!isUnlocked ? (
                <Lock className="h-3 w-3 shrink-0 opacity-75" strokeWidth={1.9} />
              ) : isCompleted ? (
                <Check className="h-3 w-3 shrink-0 text-champagne" strokeWidth={2.2} />
              ) : (
                <Sparkles className="h-3 w-3 shrink-0 text-champagne" strokeWidth={1.9} />
              )}
              <span>{chapter.orbLabel}</span>
            </button>
          </Html>
        )}
      </group>
    </group>
  );
}

interface TreePolaroidsProps {
  chapters: MemoryChapter[];
  unlockedUpTo: number;
  completedIds: Set<number>;
  showLabels: boolean;
  paused: boolean;
  onSelect: (chapterId: number, worldPos: THREE.Vector3) => void;
}

/**
 * 6 physical cream-white 3D Polaroid frames hanging directly on the outer tree branches.
 */
export default function TreePolaroids({
  chapters,
  unlockedUpTo,
  completedIds,
  showLabels,
  paused,
  onSelect,
}: TreePolaroidsProps) {
  const placements = useMemo(() => {
    // Staggered heights & azimuths so #1 greets the viewer right in front on entry
    const heights = [0.28, 0.42, 0.56, 0.34, 0.49, 0.68];
    const angles = [0.18, 1.25, 2.38, 3.45, 4.55, 5.55];

    return chapters.map((ch, idx) => {
      const h = heights[idx % heights.length];
      const angle = angles[idx % angles.length];
      const r = treeRadiusAt(h) * 1.14 + 0.24;
      const y = TREE_BASE_Y + h * TREE_HEIGHT;
      const pos: [number, number, number] = [Math.sin(angle) * r, y, Math.cos(angle) * r];
      return { chapter: ch, pos, angle };
    });
  }, [chapters]);

  return (
    <group>
      {placements.map(({ chapter, pos, angle }, idx) => {
        const isUnlocked = chapter.id <= unlockedUpTo;
        const isCompleted = completedIds.has(chapter.id);
        const isCurrent = chapter.id === unlockedUpTo && !isCompleted;
        return (
          <HangingPolaroid
            key={chapter.id}
            chapter={chapter}
            index={idx}
            position={pos}
            angle={angle}
            isUnlocked={isUnlocked}
            isCompleted={isCompleted}
            isCurrent={isCurrent}
            showLabels={showLabels}
            paused={paused}
            onSelect={onSelect}
          />
        );
      })}
    </group>
  );
}
