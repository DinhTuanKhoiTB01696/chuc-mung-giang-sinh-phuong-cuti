import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Sparkles } from 'lucide-react';
import * as THREE from 'three';
import { HEART_CENTER_PHOTOS, HEART_ORBIT_PHOTOS } from '../data/content';

/** Safely loads a photo texture with portrait-friendly cover cropping (never stretches). */
function usePortraitTexture(url: string, verticalBias = 0.68) {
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
            tex.offset.set(0, (1 - aspect) * verticalBias);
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
  }, [url, verticalBias]);

  return texture;
}

/** Builds a smooth heart-shaped planar geometry with normalized [0..1] UVs + thin rose-gold rim tube. */
function buildHeartFrameGeometries() {
  const samples = 96;
  const scale = 0.088;
  const pts2D: THREE.Vector2[] = [];
  const pts3D: THREE.Vector3[] = [];

  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3) * scale;
    const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale;
    pts2D.push(new THREE.Vector2(x, y));
    pts3D.push(new THREE.Vector3(x, y, 0));
  }

  const shape = new THREE.Shape(pts2D);
  const photoGeo = new THREE.ShapeGeometry(shape, 48);

  // Normalize UVs smoothly across the bounding box of the heart so the portrait fills it cleanly
  photoGeo.computeBoundingBox();
  const bb = photoGeo.boundingBox!;
  const sizeX = bb.max.x - bb.min.x;
  const sizeY = bb.max.y - bb.min.y;
  const span = Math.max(sizeX, sizeY);
  const padX = (span - sizeX) * 0.5;
  const padY = (span - sizeY) * 0.5;

  const posAttr = photoGeo.attributes.position;
  const uvs = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    uvs[i * 2] = (x - bb.min.x + padX) / span;
    uvs[i * 2 + 1] = (y - bb.min.y + padY) / span;
  }
  photoGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  // Delicate double rose-gold & champagne crystal rim tubes
  const rimCurve = new THREE.CatmullRomCurve3(pts3D, true);
  const roseRimGeo = new THREE.TubeGeometry(rimCurve, 128, 0.036, 12, true);
  const goldRimGeo = new THREE.TubeGeometry(rimCurve, 128, 0.017, 10, true);

  return { photoGeo, roseRimGeo, goldRimGeo };
}

interface OrbitPolaroidProps {
  url: string;
  index: number;
  total: number;
}

function OrbitMiniPolaroid({ url, index, total }: OrbitPolaroidProps) {
  const groupRef = useRef<THREE.Group>(null);
  const camera = useThree((s) => s.camera);
  const photoTex = usePortraitTexture(url, 0.65);

  const orbit = useMemo(() => {
    const baseAngle = (index / total) * Math.PI * 2 + 0.4;
    const radius = 4.25 + (index % 2) * 0.65;
    const baseY = -0.35 + ((index * 0.68) % 2.2);
    const speed = 0.14 + (index % 3) * 0.025;
    return { baseAngle, radius, baseY, speed };
  }, [index, total]);

  useFrame((state) => {
    const g = groupRef.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const angle = orbit.baseAngle + t * orbit.speed;
    g.position.set(
      Math.cos(angle) * orbit.radius,
      orbit.baseY + Math.sin(t * 0.9 + index * 1.4) * 0.24,
      Math.sin(angle) * orbit.radius,
    );
    // Gently orient toward camera with a soft floating tilt
    g.lookAt(camera.position.x, g.position.y, camera.position.z);
    g.rotation.z += Math.sin(t * 1.2 + index * 1.7) * 0.07;
  });

  return (
    <group ref={groupRef}>
      {/* Cream-blush mini Polaroid body (toneMapped=true so it never blows out under Bloom) */}
      <mesh>
        <boxGeometry args={[0.72, 0.88, 0.024]} />
        <meshStandardMaterial color="#e8dce2" roughness={0.62} metalness={0.04} toneMapped />
      </mesh>
      {/* Front portrait */}
      <mesh position={[0, 0.07, 0.015]}>
        <planeGeometry args={[0.62, 0.62]} />
        <meshBasicMaterial map={photoTex ?? undefined} color="#dfd4d8" toneMapped />
      </mesh>
      {/* Back portrait */}
      <mesh position={[0, 0.07, -0.015]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.62, 0.62]} />
        <meshBasicMaterial map={photoTex ?? undefined} color="#d6c8ce" toneMapped />
      </mesh>
      {/* Delicate rose-gold pin at top */}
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
}

/**
 * 3D Crystal Heart Photo Frame floating inside the glowing 3D Heart core (Heart mode only):
 * - Displays ONLY Phương's solo portraits (tap center heart to cycle through 5 photos)
 * - Soft heart-shaped crop with thin rose-gold (#f8b4cc) & champagne (#ffd79a) rim
 * - Gently faces camera and pulses with the heartbeat
 * - Surrounded by 5 mini Polaroids of Phương orbiting peacefully
 */
export default function CrystalHeartFrame({ visible, showHint }: Props) {
  const rootRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Group>(null);
  const visRef = useRef(visible ? 1 : 0);
  const camera = useThree((s) => s.camera);

  const [photoIdx, setPhotoIdx] = useState(0);
  const [hovered, setHovered] = useState(false);

  const currentUrl = HEART_CENTER_PHOTOS[photoIdx % HEART_CENTER_PHOTOS.length];
  const centerTex = usePortraitTexture(currentUrl, 0.68);

  const { photoGeo, roseRimGeo, goldRimGeo } = useMemo(() => buildHeartFrameGeometries(), []);

  // Preload all 5 solo center portraits so tapping cycles instantly
  useEffect(() => {
    HEART_CENTER_PHOTOS.forEach((src) => {
      const img = new Image();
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
    const root = rootRef.current;
    if (!root) return;
    visRef.current = THREE.MathUtils.damp(visRef.current, visible ? 1 : 0, 2.8, delta);
    const v = visRef.current;
    root.visible = v > 0.015;
    root.scale.setScalar(Math.max(0.001, v));

    const core = coreRef.current;
    if (core && v > 0.015) {
      const t = state.clock.elapsedTime;
      // Match the particle heart's soft double-pulse heartbeat
      const beatCycle = (t * 1.18) % 1.0;
      const beat1 = Math.exp(-Math.pow((beatCycle - 0.14) / 0.065, 2));
      const beat2 = Math.exp(-Math.pow((beatCycle - 0.3) / 0.075, 2)) * 0.62;
      const pulse = 1 + (beat1 + beat2) * 0.055 + (hovered ? 0.04 : 0);
      core.scale.setScalar(pulse);
      core.position.y = 0.72 + Math.sin(t * 1.15) * 0.055;

      // Smoothly turn slightly toward the camera so Phương's face always stays beautifully visible
      const targetYaw = Math.atan2(camera.position.x, camera.position.z);
      const yawDiff = Math.atan2(Math.sin(targetYaw - core.rotation.y), Math.cos(targetYaw - core.rotation.y));
      core.rotation.y += yawDiff * Math.min(1, delta * 3.2);
      core.rotation.z = Math.sin(t * 0.9) * 0.035;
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
      {/* Central 3D Crystal Heart Photo Frame */}
      <group
        ref={coreRef}
        position={[0, 0.72, 0]}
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
        {/* Front heart-cropped portrait (toneMapped=true, #ded5d8 -> natural skin tones, ZERO Bloom washout) */}
        <mesh geometry={photoGeo} position={[0, 0, 0.018]}>
          <meshBasicMaterial map={centerTex ?? undefined} color="#ded5d8" toneMapped />
        </mesh>

        {/* Back heart-cropped portrait so orbiting 360° looks seamless */}
        <mesh geometry={photoGeo} position={[0, 0, -0.018]} rotation={[0, Math.PI, 0]}>
          <meshBasicMaterial map={centerTex ?? undefined} color="#ded5d8" toneMapped />
        </mesh>

        {/* Thin outer rose-gold crystal heart rim (#f8b4cc) */}
        <mesh geometry={roseRimGeo}>
          <meshPhysicalMaterial
            color="#f8b4cc"
            emissive="#f8b4cc"
            emissiveIntensity={0.35}
            metalness={0.78}
            roughness={0.18}
            clearcoat={1}
            toneMapped
          />
        </mesh>

        {/* Inner champagne-gold highlight filament (#ffd79a) */}
        <mesh geometry={goldRimGeo} scale={[1.03, 1.03, 1.03]}>
          <meshPhysicalMaterial
            color="#ffd79a"
            emissive="#ffd79a"
            emissiveIntensity={0.45}
            metalness={0.88}
            roughness={0.16}
            clearcoat={1}
            toneMapped
          />
        </mesh>

        {/* Subtle interactive pill beneath the crystal heart */}
        {visible && showHint && (
          <Html position={[0, -1.72, 0]} center distanceFactor={11} zIndexRange={[15, 0]}>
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
                Chạm trái tim đổi ảnh ({photoIdx + 1}/{HEART_CENTER_PHOTOS.length})
              </span>
            </button>
          </Html>
        )}
      </group>

      {/* 5 Mini Polaroids of Phương orbiting slowly around the 3D Heart */}
      {HEART_ORBIT_PHOTOS.map((url, idx) => (
        <OrbitMiniPolaroid key={url} url={url} index={idx} total={HEART_ORBIT_PHOTOS.length} />
      ))}
    </group>
  );
}
