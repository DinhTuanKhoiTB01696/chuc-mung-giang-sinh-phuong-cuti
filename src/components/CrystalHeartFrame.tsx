import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Sparkles } from 'lucide-react';
import * as THREE from 'three';
import { HEART_CENTER_PHOTOS, HEART_ORBIT_PHOTOS } from '../data/content';

const HEART_SCALE = 0.128; // ~25% larger than V6 (~60% of the glowing particle heart's interior)
const HEART_ASPECT = 32 / 28.9; // Natural width/height aspect ratio of parametric heart curve (~1.107)

interface HeartPhotoTuning {
  /** Base vertical bias inside slack [0..1] */
  verticalBias: number;
  /** Slight zoom-out factor (>1 pulls image slightly back to give extra breathing room) */
  zoomOut?: number;
  /** Extra upward UV shift (>0 moves photo downward inside heart so hair clears top V cleft) */
  extraOffsetY?: number;
}

// Tailored framing per solo photo so Phương's head clears the top V cleft while keeping flowers/scenery full
const CENTER_PHOTO_TUNING: HeartPhotoTuning[] = [
  // 1/5 phuong-pink-hydrangea-heart.jpg (900x900) - shifted ~6% downward & zoomed out ~5% for clean headroom + full pink bouquet
  { verticalBias: 0.92, zoomOut: 1.05, extraOffsetY: 0.06 },
  // 2/5 phuong-christmas-bears.jpg (883x885)
  { verticalBias: 0.72 },
  // 3/5 phuong-kimono-pink.jpg (880x900)
  { verticalBias: 0.78 },
  // 4/5 phuong-closeup-upright.jpg (900x900 straightened)
  { verticalBias: 0.64 },
  // 5/5 phuong-ao-dai.jpg (900x649 landscape, full height visible)
  { verticalBias: 0.5 },
];

/**
 * Loads a portrait photo texture with gentle `object-cover` framing against `targetAspect`.
 * Always produces a fresh Texture UUID so `<meshBasicMaterial key={tex.uuid}>` compiles `USE_MAP` reliably.
 */
function usePortraitTexture(
  url: string,
  targetAspect = 1.0,
  verticalBias = 0.68,
  zoomOut = 1.0,
  extraOffsetY = 0,
) {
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
          const imgAspect = img.width / img.height;
          let rx = 1;
          let ry = 1;
          if (imgAspect > targetAspect) {
            rx = targetAspect / imgAspect;
            ry = 1;
          } else if (imgAspect < targetAspect) {
            rx = 1;
            ry = imgAspect / targetAspect;
          }
          // Apply subtle zoomOut (>1 shows slightly more breathing room around subject)
          rx *= zoomOut;
          ry *= zoomOut;

          const ox = (1 - rx) * 0.5;
          const oy = Math.max(0, 1 - ry) * verticalBias + extraOffsetY;
          tex.repeat.set(rx, ry);
          tex.offset.set(ox, oy);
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
  }, [url, targetAspect, verticalBias, zoomOut, extraOffsetY]);

  return texture;
}

/** Builds a smooth enlarged heart-shaped planar mesh with true [0..1] bounding-box UVs + delicate rose-gold rims. */
function buildHeartFrameGeometries() {
  const samples = 112;
  const pts2D: THREE.Vector2[] = [];
  const pts3D: THREE.Vector3[] = [];

  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3) * HEART_SCALE;
    const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * HEART_SCALE;
    pts2D.push(new THREE.Vector2(x, y));
    pts3D.push(new THREE.Vector3(x, y, 0));
  }

  const shape = new THREE.Shape(pts2D);
  const photoGeo = new THREE.ShapeGeometry(shape, 56);

  // Map exact heart bounding box directly to [0..1] x [0..1] so `object-cover` math uses HEART_ASPECT cleanly
  photoGeo.computeBoundingBox();
  const bb = photoGeo.boundingBox!;
  const sizeX = bb.max.x - bb.min.x;
  const sizeY = bb.max.y - bb.min.y;

  const posAttr = photoGeo.attributes.position;
  const uvs = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    uvs[i * 2] = (x - bb.min.x) / sizeX;
    uvs[i * 2 + 1] = (y - bb.min.y) / sizeY;
  }
  photoGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  photoGeo.computeVertexNormals();

  // Delicate double rose-gold (#f8b4cc) & champagne (#ffd79a) crystal rim tubes
  const rimCurve = new THREE.CatmullRomCurve3(pts3D, true);
  const roseRimGeo = new THREE.TubeGeometry(rimCurve, 140, 0.042, 12, true);
  const goldRimGeo = new THREE.TubeGeometry(rimCurve, 140, 0.02, 10, true);

  return { photoGeo, roseRimGeo, goldRimGeo };
}

interface OrbitPolaroidProps {
  url: string;
  index: number;
  total: number;
  paused: boolean;
}

function OrbitMiniPolaroid({ url, index, total, paused }: OrbitPolaroidProps) {
  const groupRef = useRef<THREE.Group>(null);
  const camera = useThree((s) => s.camera);
  const photoTex = usePortraitTexture(url, 1.0, 0.72);

  const orbit = useMemo(() => {
    const baseAngle = (index / total) * Math.PI * 2 + 0.4;
    const radius = 4.45 + (index % 2) * 0.65;
    const baseY = -0.2 + ((index * 0.68) % 2.2);
    const speed = 0.14 + (index % 3) * 0.025;
    return { baseAngle, radius, baseY, speed };
  }, [index, total]);

  useFrame((state) => {
    if (paused) return;
    const g = groupRef.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const angle = orbit.baseAngle + t * orbit.speed;
    g.position.set(
      Math.cos(angle) * orbit.radius,
      orbit.baseY + Math.sin(t * 0.9 + index * 1.4) * 0.24,
      Math.sin(angle) * orbit.radius,
    );
    g.lookAt(camera.position.x, g.position.y, camera.position.z);
    g.rotation.z += Math.sin(t * 1.2 + index * 1.7) * 0.07;
  });

  return (
    <group ref={groupRef}>
      <mesh>
        <boxGeometry args={[0.72, 0.88, 0.024]} />
        <meshStandardMaterial color="#e8dce2" roughness={0.62} metalness={0.04} toneMapped />
      </mesh>

      <mesh position={[0, 0.07, 0.018]}>
        <planeGeometry args={[0.62, 0.62]} />
        <meshBasicMaterial
          key={photoTex ? `orbit-f-${photoTex.uuid}` : 'orbit-f-loading'}
          map={photoTex ?? undefined}
          color={photoTex ? '#dfd4d8' : '#351d2b'}
          toneMapped
          onUpdate={(m) => {
            m.needsUpdate = true;
          }}
        />
      </mesh>

      <mesh position={[0, 0.07, -0.018]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.62, 0.62]} />
        <meshBasicMaterial
          key={photoTex ? `orbit-b-${photoTex.uuid}` : 'orbit-b-loading'}
          map={photoTex ?? undefined}
          color={photoTex ? '#d6c8ce' : '#351d2b'}
          toneMapped
          onUpdate={(m) => {
            m.needsUpdate = true;
          }}
        />
      </mesh>

      <mesh position={[0, 0.46, 0]}>
        <sphereGeometry args={[0.032, 12, 12]} />
        <meshPhysicalMaterial color="#ffd79a" metalness={0.85} roughness={0.2} clearcoat={1} />
      </mesh>
    </group>
  );
}

interface Props {
  visible: boolean;
  showHint: boolean;
  paused?: boolean;
}

/**
 * Enlarged 3D Crystal Heart Photo Frame floating inside the glowing 3D Heart core (Heart mode only):
 * - Occupies ~60% of the particle heart interior so Phương's face, bouquet, and scenery shine cleanly
 * - Displays ONLY Phương's 5 solo portraits (tap center heart or pill below to cycle)
 * - Hint pill sits cleanly below the bottom tip of the glowing particle heart to never block art or Polaroids
 */
export default function CrystalHeartFrame({ visible, showHint, paused = false }: Props) {
  const rootRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Group>(null);
  const visRef = useRef(visible ? 1 : 0);
  const camera = useThree((s) => s.camera);

  const [photoIdx, setPhotoIdx] = useState(0);
  const [hovered, setHovered] = useState(false);

  const safeIdx = photoIdx % HEART_CENTER_PHOTOS.length;
  const currentUrl = HEART_CENTER_PHOTOS[safeIdx];
  const tuning = CENTER_PHOTO_TUNING[safeIdx] ?? { verticalBias: 0.72 };
  const centerTex = usePortraitTexture(
    currentUrl,
    HEART_ASPECT,
    tuning.verticalBias,
    tuning.zoomOut ?? 1.0,
    tuning.extraOffsetY ?? 0,
  );

  const { photoGeo, roseRimGeo, goldRimGeo } = useMemo(() => buildHeartFrameGeometries(), []);

  useEffect(() => {
    HEART_CENTER_PHOTOS.forEach((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    });
  }, []);

  useEffect(() => {
    document.body.style.cursor = hovered && visible ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered, visible]);

  useEffect(() => {
    return () => {
      photoGeo.dispose();
      roseRimGeo.dispose();
      goldRimGeo.dispose();
    };
  }, [photoGeo, roseRimGeo, goldRimGeo]);

  useFrame((state, delta) => {
    if (paused) return;
    const root = rootRef.current;
    if (!root) return;
    visRef.current = THREE.MathUtils.damp(visRef.current, visible ? 1 : 0, 2.8, delta);
    const v = visRef.current;
    root.visible = v > 0.015;
    root.scale.setScalar(Math.max(0.001, v));

    const core = coreRef.current;
    if (core && v > 0.015) {
      const t = state.clock.elapsedTime;
      const beatCycle = (t * 1.18) % 1.0;
      const beat1 = Math.exp(-Math.pow((beatCycle - 0.14) / 0.065, 2));
      const beat2 = Math.exp(-Math.pow((beatCycle - 0.3) / 0.075, 2)) * 0.62;
      const pulse = 1 + (beat1 + beat2) * 0.05 + (hovered ? 0.035 : 0);
      core.scale.setScalar(pulse);
      core.position.y = 0.78 + Math.sin(t * 1.15) * 0.05;

      const targetYaw = Math.atan2(camera.position.x, camera.position.z);
      const yawDiff = Math.atan2(Math.sin(targetYaw - core.rotation.y), Math.cos(targetYaw - core.rotation.y));
      core.rotation.y += yawDiff * Math.min(1, delta * 3.2);
      core.rotation.z = Math.sin(t * 0.9) * 0.03;
    }
  });

  const handleCyclePhoto = () => {
    setPhotoIdx((i) => (i + 1) % HEART_CENTER_PHOTOS.length);
    try {
      navigator.vibrate?.(15);
    } catch {
      /* noop */
    }
  };

  return (
    <group ref={rootRef}>
      {/* Central Enlarged 3D Crystal Heart Photo Frame */}
      <group
        ref={coreRef}
        position={[0, 0.78, 0]}
        onClick={(e) => {
          e.stopPropagation();
          handleCyclePhoto();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <mesh geometry={photoGeo} position={[0, 0, 0.03]}>
          <meshBasicMaterial
            key={centerTex ? `heart-f-${centerTex.uuid}` : 'heart-f-loading'}
            map={centerTex ?? undefined}
            color={centerTex ? '#ded5d8' : '#3b1e2a'}
            toneMapped
            side={THREE.FrontSide}
            onUpdate={(m) => {
              m.needsUpdate = true;
            }}
          />
        </mesh>

        <mesh geometry={photoGeo} position={[0, 0, -0.03]} rotation={[0, Math.PI, 0]}>
          <meshBasicMaterial
            key={centerTex ? `heart-b-${centerTex.uuid}` : 'heart-b-loading'}
            map={centerTex ?? undefined}
            color={centerTex ? '#ded5d8' : '#3b1e2a'}
            toneMapped
            side={THREE.FrontSide}
            onUpdate={(m) => {
              m.needsUpdate = true;
            }}
          />
        </mesh>

        {/* Thin outer rose-gold crystal heart rim (#f8b4cc) */}
        <mesh geometry={roseRimGeo}>
          <meshPhysicalMaterial
            color="#f8b4cc"
            emissive="#f8b4cc"
            emissiveIntensity={0.32}
            metalness={0.78}
            roughness={0.18}
            clearcoat={1}
            toneMapped
          />
        </mesh>

        {/* Inner champagne-gold highlight filament (#ffd79a) */}
        <mesh geometry={goldRimGeo} scale={[1.028, 1.028, 1.028]}>
          <meshPhysicalMaterial
            color="#ffd79a"
            emissive="#ffd79a"
            emissiveIntensity={0.42}
            metalness={0.88}
            roughness={0.16}
            clearcoat={1}
            toneMapped
          />
        </mesh>
      </group>

      {/* Positioned cleanly below the glowing particle heart's bottom tip so it never obscures photos or Polaroids */}
      {visible && showHint && (
        <Html position={[0, -3.12, 0]} center distanceFactor={11.5} zIndexRange={[15, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleCyclePhoto();
            }}
            className="polaroid-pill whitespace-nowrap text-[11px] text-[#FCE7F3]"
          >
            <Sparkles className="h-3 w-3 text-champagne" strokeWidth={1.9} />
            <span>
              Chạm trái tim đổi ảnh ({safeIdx + 1}/{HEART_CENTER_PHOTOS.length})
            </span>
          </button>
        </Html>
      )}

      {/* 5 Mini Polaroids of Phương orbiting slowly around the 3D Heart */}
      {HEART_ORBIT_PHOTOS.map((url, idx) => (
        <OrbitMiniPolaroid key={url} url={url} index={idx} total={HEART_ORBIT_PHOTOS.length} paused={paused} />
      ))}
    </group>
  );
}
