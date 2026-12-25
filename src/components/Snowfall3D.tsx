import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const vert = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSpeed;
  attribute float aPhase;
  attribute float aSize;
  varying float vAlpha;
  const float H = 18.0;

  void main() {
    vec3 p = position;
    p.y = mod(p.y - uTime * aSpeed + H * 0.5, H) - H * 0.5 + 1.2;
    p.x += sin(uTime * 0.42 + aPhase) * 0.55;
    p.z += cos(uTime * 0.34 + aPhase * 1.25) * 0.42;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixelRatio * 40.0 / max(-mv.z, 1.0);
    vAlpha = smoothstep(H * 0.5, H * 0.32, abs(p.y - 1.2)) * 0.78;
  }
`;

const frag = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = pow(1.0 - d * 2.0, 1.7) * vAlpha;
    gl_FragColor = vec4(vec3(1.0, 0.93, 0.96) * a * 0.62, a);
  }
`;

/** Soft drifting GPU snowglobe snow with subtle blush-pearl shimmer. */
export default function Snowfall3D({ count = 380, paused = false }: { count?: number; paused?: boolean }) {
  const gl = useThree((s) => s.gl);

  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const speed = new Float32Array(count);
    const phase = new Float32Array(count);
    const size = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = 1.8 + Math.random() * 13;
      const a = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 18;
      pos[i * 3 + 2] = Math.sin(a) * r;
      speed[i] = 0.28 + Math.random() * 0.52;
      phase[i] = Math.random() * Math.PI * 2;
      size[i] = 0.45 + Math.random() * 1.05;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(gl.getPixelRatio(), 1.5) },
      },
    });
    return { geometry: g, material: m };
  }, [count, gl]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((s) => {
    if (paused) return;
    material.uniforms.uTime.value = s.clock.elapsedTime;
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
