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
  mysteryTex: THREE.Texture;
  onSelect: (chapterId: number, worldPos: THREE.Vector3) => void;
}

/** Loads a photo texture safely with portrait-friendly cover cropping so no face or hair is cut. */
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
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = 4;
        const img = tex.image as HTMLImageElement | undefined;
        if (img && img.width && img.height) {
          const aspect = img.width / img.height;
          if (aspect > 1) {
            tex.repeat.set(1 / aspect, 1);
            tex.offset.set((1 - 1 / aspect) / 2, 0);
          } else if (aspect < 1) {
            tex.repeat.set(1, aspect);
            tex.offset.set(0, (1 - aspect) * 0.72);
          }
        }
        tex.needsUpdate = true;
        setTexture(tex);
      },
      undefined,
      () => {},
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

/** Creates a subtle dark wine-plum mystery cover texture (#351d2b) with a faint lock/question motif. */
function createMysteryCoverTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Deep velvety wine-plum background (#351d2b)
  const grad = ctx.createRadialGradient(128, 118, 12, 128, 128, 160);
  grad.addColorStop(0, '#462639');
  grad.addColorStop(1, '#2b1623');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle dashed rose inner border
  ctx.strokeStyle = 'rgba(232, 160, 176, 0.24)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.strokeRect(18, 18, 220, 220);
  ctx.setLineDash([]);

  // Minimalist lock icon + soft question mark in the center
  ctx.strokeStyle = 'rgba(245, 206, 220, 0.45)';
  ctx.fillStyle = 'rgba(245, 206, 220, 0.45)';
  ctx.lineWidth = 4;

  // Lock shackle
  ctx.beginPath();
  ctx.arc(128, 108, 18, Math.PI, 0);
  ctx.stroke();

  // Lock body
  ctx.beginPath();
  ctx.roundRect(102, 110, 52, 42, 8);
  ctx.stroke();

  // Faint "?" inside lock
  ctx.font = '600 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 128, 132);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
  mysteryTex,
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
    const swayAmp = isUnlocked ? 0.08 : 0.025;
    const speed = isUnlocked ? 1.3 : 0.7;
    g.rotation.z = Math.sin(t * speed + index * 1.35) * swayAmp;
    g.rotation.x = Math.cos(t * (speed * 0.8) + index * 0.9) * (swayAmp * 0.42);
    const targetScale = hovered ? 1.12 : isCurrent ? 1.04 + Math.sin(t * 2.8) * 0.032 : 1.0;
    g.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12);
  });

  const handleClick = () => {
    const worldPos = new THREE.Vector3(...position);
    if (groupRef.current) {
      groupRef.current.getWorldPosition(worldPos);
    }
    onSelect(chapter.id, worldPos);
  };

  const faceAngle = Math.atan2(position[0], position[2]);

  // Revealed crisp photo ONLY after the chapter has been opened & completed;
  // Unread/locked Polaroids stay mysteriously veiled in deep wine (#351d2b)
  const showRealPhoto = isCompleted && photoTex !== null;
  const frameColor = isCompleted ? '#e8dce2' : isCurrent ? '#5d3448' : '#3d2231';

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

        {/* Physical 3D Polaroid body (toneMapped=true, soft blush-cream #e8dce2 when revealed) */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.84, 1.02, 0.03]} />
          <meshStandardMaterial
            color={frameColor}
            emissive={isCurrent ? '#a64d76' : '#000000'}
            emissiveIntensity={isCurrent ? 0.22 : 0}
            roughness={0.62}
            metalness={0.04}
            toneMapped
          />
        </mesh>

        {/* Subtle warm halo behind the current Polaroid waiting to be opened */}
        {isCurrent && (
          <mesh position={[0, 0, -0.018]}>
            <planeGeometry args={[0.92, 1.1]} />
            <meshBasicMaterial
              color="#f8b4cc"
              transparent
              opacity={0.35}
              side={THREE.DoubleSide}
              depthWrite={false}
              toneMapped
            />
          </mesh>
        )}

        {/* Front face: Dark wine mystery cover (#351d2b) before reading -> Crisp photo (#dfd4d8) after completing */}
        <mesh position={[0, 0.085, 0.02]}>
          <planeGeometry args={[0.72, 0.72]} />
          {showRealPhoto ? (
            <meshBasicMaterial
              key={`pol-f-${photoTex.uuid}`}
              map={photoTex}
              color="#dfd4d8"
              toneMapped
              onUpdate={(m) => {
                m.needsUpdate = true;
              }}
            />
          ) : (
            <meshBasicMaterial
              key={isCurrent ? 'pol-f-mystery-cur' : 'pol-f-mystery-lock'}
              map={mysteryTex}
              color={isCurrent ? '#663a52' : '#522f43'}
              toneMapped
              onUpdate={(m) => {
                m.needsUpdate = true;
              }}
            />
          )}
        </mesh>

        {/* Back face matching front state */}
        <mesh position={[0, 0.085, -0.02]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.72, 0.72]} />
          {showRealPhoto ? (
            <meshBasicMaterial
              key={`pol-b-${photoTex.uuid}`}
              map={photoTex}
              color="#d2c4ca"
              toneMapped
              onUpdate={(m) => {
                m.needsUpdate = true;
              }}
            />
          ) : (
            <meshBasicMaterial
              key="pol-b-mystery"
              color="#351d2b"
              toneMapped
            />
          )}
        </mesh>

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
  visible: boolean;
  showLabels: boolean;
  paused: boolean;
  onSelect: (chapterId: number, worldPos: THREE.Vector3) => void;
}

/**
 * 6 physical 3D Polaroid frames hanging directly on the outer tree branches.
 * - Unread/locked: deep wine mystery cover (#351d2b) hiding the photo until read
 * - Completed: reveals crisp chapter cover photo (#dfd4d8) with blush-cream frame (#e8dce2), zero Bloom glare
 */
export default function TreePolaroids({
  chapters,
  unlockedUpTo,
  completedIds,
  visible,
  showLabels,
  paused,
  onSelect,
}: TreePolaroidsProps) {
  const containerRef = useRef<THREE.Group>(null);
  const visRef = useRef(visible ? 1 : 0);
  const mysteryTex = useMemo(() => createMysteryCoverTexture(), []);

  useEffect(() => () => mysteryTex.dispose(), [mysteryTex]);

  const placements = useMemo(() => {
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

  useFrame((_, delta) => {
    const c = containerRef.current;
    if (!c) return;
    visRef.current = THREE.MathUtils.damp(visRef.current, visible ? 1 : 0, 3.6, delta);
    const v = visRef.current;
    c.visible = v > 0.02;
    c.scale.setScalar(Math.max(0.001, v));
  });

  return (
    <group ref={containerRef}>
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
            showLabels={visible && showLabels}
            paused={paused}
            mysteryTex={mysteryTex}
            onSelect={onSelect}
          />
        );
      })}
    </group>
  );
}
