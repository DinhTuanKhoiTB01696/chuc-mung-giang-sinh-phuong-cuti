import { Component, type ReactNode } from 'react';
import { MeshReflectorMaterial } from '@react-three/drei';

interface ErrorBoundaryState {
  hasError: boolean;
}

class ReflectorErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function FallbackFloor() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.4, 0]}>
      <circleGeometry args={[14, 64]} />
      <meshPhysicalMaterial
        color="#120715"
        metalness={0.72}
        roughness={0.22}
        clearcoat={0.85}
        clearcoatRoughness={0.15}
      />
    </mesh>
  );
}

/** Circular dark obsidian-rose mirror floor at y = -3.4 with safe fallback. */
export default function ReflectorFloor({ isMobile }: { isMobile: boolean }) {
  return (
    <group>
      <ReflectorErrorBoundary fallback={<FallbackFloor />}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.4, 0]}>
          <circleGeometry args={[14, 64]} />
          <MeshReflectorMaterial
            blur={isMobile ? [180, 60] : [320, 100]}
            resolution={isMobile ? 256 : 512}
            mixBlur={0.9}
            mixStrength={1.55}
            roughness={0.32}
            depthScale={0.75}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#120716"
            metalness={0.62}
            mirror={0.48}
          />
        </mesh>
      </ReflectorErrorBoundary>

      {/* Subtle rose-champagne atelier snowglobe rim ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.385, 0]}>
        <ringGeometry args={[3.55, 3.6, 96]} />
        <meshBasicMaterial color="#e8a0b0" transparent opacity={0.34} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.388, 0]}>
        <ringGeometry args={[4.85, 4.88, 96]} />
        <meshBasicMaterial color="#f5d293" transparent opacity={0.2} />
      </mesh>
    </group>
  );
}
