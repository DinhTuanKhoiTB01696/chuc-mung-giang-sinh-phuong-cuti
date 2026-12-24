import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { generateFireworks } from '../utils/particleShapes';

const vert = /* glsl */ `
  uniform float uTime;
  uniform float uStart;
  uniform float uPixelRatio;
  attribute vec3 aVelocity;
  attribute vec3 aColor;
  attribute float aDelay;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float age = uTime - uStart - aDelay;
    float life = 2.6;
    float k = clamp(age / life, 0.0, 1.0);
    // drag-damped outward motion + gentle gravity
    float travel = (1.0 - exp(-age * 1.6)) / 1.6;
    vec3 p = position + aVelocity * max(travel, 0.0);
    p.y -= 0.35 * max(age, 0.0) * max(age, 0.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float flicker = 0.7 + 0.3 * sin(age * 30.0 + aDelay * 100.0);
    vAlpha = (age > 0.0 ? 1.0 : 0.0) * (1.0 - k) * flicker;
    gl_PointSize = uPixelRatio * (1.0 - k * 0.6) * 70.0 / -mv.z;
    vColor = aColor;
  }
`;

const frag = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float g = pow(1.0 - d * 2.0, 2.0);
    gl_FragColor = vec4(vColor * g * vAlpha * 1.4, g * vAlpha);
  }
`;

/** Golden spark shower for the finale. Each change of `trigger` replays it. */
export default function GoldenBurst({ trigger, count = 1800 }: { trigger: number; count?: number }) {
  const gl = useThree((s) => s.gl);
  const clock = useThree((s) => s.clock);
  const ref = useRef<THREE.Points>(null);

  const { geometry, material } = useMemo(() => {
    const fw = generateFireworks(count, 7);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(fw.origins, 3));
    g.setAttribute('aVelocity', new THREE.BufferAttribute(fw.velocities, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(fw.colors, 3));
    g.setAttribute('aDelay', new THREE.BufferAttribute(fw.delays, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uStart: { value: -100 },
        uPixelRatio: { value: Math.min(gl.getPixelRatio(), 1.5) },
      },
    });
    return { geometry: g, material: m };
  }, [count, gl]);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useEffect(() => {
    if (trigger > 0) material.uniforms.uStart.value = clock.elapsedTime;
  }, [trigger, material, clock]);

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    material.uniforms.uTime.value = t;
    if (ref.current) ref.current.visible = t - material.uniforms.uStart.value < 7;
  });

  return <points ref={ref} geometry={geometry} material={material} frustumCulled={false} />;
}
