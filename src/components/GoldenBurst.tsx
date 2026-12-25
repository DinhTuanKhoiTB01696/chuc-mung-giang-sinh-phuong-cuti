import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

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
    float life = 2.8;
    float k = clamp(age / life, 0.0, 1.0);
    float travel = (1.0 - exp(-max(age, 0.0) * 1.55)) / 1.55;
    vec3 p = position + aVelocity * travel;
    p.y -= 0.34 * max(age, 0.0) * max(age, 0.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float flicker = 0.72 + 0.28 * sin(age * 28.0 + aDelay * 90.0);
    vAlpha = (age > 0.0 ? 1.0 : 0.0) * (1.0 - k) * flicker;
    gl_PointSize = uPixelRatio * (1.0 - k * 0.55) * 72.0 / max(-mv.z, 1.0);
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
    gl_FragColor = vec4(vColor * g * vAlpha * 1.45, g * vAlpha);
  }
`;

type RGB = [number, number, number];
const toLinear = (hex: string): RGB => {
  const n = parseInt(hex.replace('#', ''), 16);
  const f = (v: number) => Math.pow(v / 255, 2.2);
  return [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)];
};

/** Rose-gold & champagne firework spark shower for the finale and celebration moments. */
export default function GoldenBurst({ trigger, count = 1600 }: { trigger: number; count?: number }) {
  const gl = useThree((s) => s.gl);
  const clock = useThree((s) => s.clock);
  const ref = useRef<THREE.Points>(null);

  const { geometry, material } = useMemo(() => {
    const palette = [
      toLinear('#f5d293'),
      toLinear('#ff9ec2'),
      toLinear('#ffd7e8'),
      toLinear('#fff4f7'),
      toLinear('#e8a0b0'),
    ];
    const bursts = 7;
    const origins = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const delays = new Float32Array(count);

    const centers = Array.from({ length: bursts }, (_, b) => ({
      x: b === 0 ? 0 : (Math.random() - 0.5) * 9,
      y: b === 0 ? 1.4 : 1.0 + Math.random() * 3.8,
      z: b === 0 ? 0 : (Math.random() - 0.5) * 4,
      delay: b === 0 ? 0 : b * 0.36 + Math.random() * 0.25,
      color: palette[b % palette.length],
    }));

    for (let i = 0; i < count; i++) {
      const c = centers[i % bursts];
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const speed = (2.1 + Math.random() * 2.1) * (i % bursts === 0 ? 1.35 : 1.0);
      origins.set([c.x, c.y, c.z], i * 3);
      velocities.set(
        [speed * Math.sin(ph) * Math.cos(th), speed * Math.cos(ph), speed * Math.sin(ph) * Math.sin(th)],
        i * 3,
      );
      const blend = Math.random() * 0.35;
      colors.set(
        [
          c.color[0] + (1 - c.color[0]) * blend,
          c.color[1] + (1 - c.color[1]) * blend,
          c.color[2] + (1 - c.color[2]) * blend,
        ],
        i * 3,
      );
      delays[i] = c.delay + Math.random() * 0.08;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(origins, 3));
    g.setAttribute('aVelocity', new THREE.BufferAttribute(velocities, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    g.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1));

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

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useEffect(() => {
    if (trigger > 0) material.uniforms.uStart.value = clock.elapsedTime;
  }, [trigger, material, clock]);

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    material.uniforms.uTime.value = t;
    if (ref.current) ref.current.visible = t - material.uniforms.uStart.value < 7.2;
  });

  return <points ref={ref} geometry={geometry} material={material} frustumCulled={false} />;
}
