import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { generateShape, type ShapeName, type ShapeBuffers } from '../utils/particleShapes';

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uMorph;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uPulse;
  uniform float uReveal;

  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute vec3 aColorFrom;
  attribute vec3 aColorTo;
  attribute float aRandom;
  attribute float aSize;

  varying vec3 vColor;
  varying float vTwinkle;

  float easeStagger(float p, float r) {
    float d = clamp((p - r * 0.35) / 0.65, 0.0, 1.0);
    return d * d * (3.0 - 2.0 * d);
  }

  void main() {
    float e = easeStagger(uMorph, aRandom);
    vec3 pos = mix(aFrom, aTo, e);

    // organic curl/swirl while travelling between shapes
    float s = sin(3.14159265 * e);
    float ang = s * (1.2 + aRandom * 2.4);
    float c = cos(ang);
    float sn = sin(ang);
    pos.xz = mat2(c, -sn, sn, c) * pos.xz;
    pos += s * vec3(
      sin(aRandom * 41.0 + uTime * 1.1 + pos.y),
      cos(aRandom * 29.0 + uTime * 1.3 + pos.x) * 0.8,
      sin(aRandom * 53.0 + uTime * 0.9 + pos.z)
    ) * (0.6 + aRandom * 0.9);

    // idle breathing drift
    pos += vec3(
      sin(uTime * 0.6 + aRandom * 20.0),
      cos(uTime * 0.5 + aRandom * 17.0),
      sin(uTime * 0.4 + aRandom * 13.0)
    ) * 0.035;

    // heartbeat (lub-dub)
    float beatT = mod(uTime, 1.15);
    float beat = exp(-pow((beatT - 0.10) * 14.0, 2.0)) + 0.6 * exp(-pow((beatT - 0.34) * 14.0, 2.0));
    pos *= 1.0 + uPulse * beat * 0.065;

    // intro reveal: particles gather from a wider cloud
    pos *= mix(2.6 + aRandom * 2.0, 1.0, uReveal);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    float tw = 0.55 + 0.45 * sin(uTime * (1.0 + aRandom * 3.0) + aRandom * 6.2831);
    vTwinkle = tw;
    gl_PointSize = aSize * uSize * uPixelRatio * (0.75 + 0.5 * tw) * (1.0 + uPulse * beat * 0.35) / -mv.z;

    vColor = mix(aColorFrom, aColorTo, e);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float glow = pow(1.0 - d * 2.0, 2.2);
    float core = smoothstep(0.16, 0.0, d);
    vec3 col = vColor * (glow * 0.95 + core * 1.2) * (0.75 + vTwinkle * 0.55);
    gl_FragColor = vec4(col * uOpacity, glow * uOpacity);
  }
`;

interface Props {
  shape: ShapeName;
  count: number;
  revealed: boolean;
}

const SHAPES: ShapeName[] = ['tree', 'heart', 'galaxy'];

export default function MorphingParticles({ shape, count, revealed }: Props) {
  const gl = useThree((s) => s.gl);
  const pointsRef = useRef<THREE.Points>(null);

  const targets = useMemo(() => {
    const map = {} as Record<ShapeName, ShapeBuffers>;
    SHAPES.forEach((s) => (map[s] = generateShape(s, count)));
    return map;
  }, [count]);

  const { geometry, randoms } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const tree = targets.tree;
    const rnd = new Float32Array(count);
    const size = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      rnd[i] = Math.random();
      size[i] = 0.6 + Math.pow(Math.random(), 3) * 2.2;
    }
    g.setAttribute('position', new THREE.BufferAttribute(tree.positions.slice(), 3));
    g.setAttribute('aFrom', new THREE.BufferAttribute(tree.positions.slice(), 3));
    g.setAttribute('aTo', new THREE.BufferAttribute(tree.positions.slice(), 3));
    g.setAttribute('aColorFrom', new THREE.BufferAttribute(tree.colors.slice(), 3));
    g.setAttribute('aColorTo', new THREE.BufferAttribute(tree.colors.slice(), 3));
    g.setAttribute('aRandom', new THREE.BufferAttribute(rnd, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 30);
    return { geometry: g, randoms: rnd };
  }, [targets, count]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uMorph: { value: 1 },
          uSize: { value: 30 },
          uPixelRatio: { value: Math.min(gl.getPixelRatio(), 1.5) },
          uPulse: { value: 0 },
          uOpacity: { value: 0.0 },
          uReveal: { value: 0 },
        },
      }),
    [gl],
  );

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  // Intro reveal: gather particles into the tree
  useEffect(() => {
    const u = material.uniforms;
    gsap.to(u.uOpacity, { value: revealed ? 1 : 0.55, duration: revealed ? 2.2 : 1.5, ease: 'power2.out' });
    gsap.to(u.uReveal, { value: revealed ? 1 : 0.35, duration: revealed ? 3.2 : 1.5, ease: 'expo.out' });
  }, [revealed, material]);

  // Morph whenever the shape changes
  const currentShape = useRef<ShapeName>('tree');
  useEffect(() => {
    if (currentShape.current === shape) return;
    currentShape.current = shape;
    const u = material.uniforms;
    const p = u.uMorph.value as number;
    const from = geometry.getAttribute('aFrom') as THREE.BufferAttribute;
    const to = geometry.getAttribute('aTo') as THREE.BufferAttribute;
    const cFrom = geometry.getAttribute('aColorFrom') as THREE.BufferAttribute;
    const cTo = geometry.getAttribute('aColorTo') as THREE.BufferAttribute;
    const fa = from.array as Float32Array;
    const ta = to.array as Float32Array;
    const cfa = cFrom.array as Float32Array;
    const cta = cTo.array as Float32Array;
    // freeze the current (possibly mid-transition) state as the new origin
    for (let i = 0; i < count; i++) {
      const d = Math.min(1, Math.max(0, (p - randoms[i] * 0.35) / 0.65));
      const e = d * d * (3 - 2 * d);
      for (let k = 0; k < 3; k++) {
        const j = i * 3 + k;
        fa[j] = fa[j] + (ta[j] - fa[j]) * e;
        cfa[j] = cfa[j] + (cta[j] - cfa[j]) * e;
      }
    }
    ta.set(targets[shape].positions);
    cta.set(targets[shape].colors);
    from.needsUpdate = to.needsUpdate = cFrom.needsUpdate = cTo.needsUpdate = true;

    gsap.killTweensOf(u.uMorph);
    u.uMorph.value = 0;
    gsap.to(u.uMorph, { value: 1, duration: 2.8, ease: 'power1.inOut' });
    gsap.to(u.uPulse, { value: shape === 'heart' ? 1 : 0, duration: 1.5 });
  }, [shape, geometry, material, targets, count, randoms]);

  useFrame((state, delta) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    const pts = pointsRef.current;
    if (pts) {
      // slow cosmic rotation; heart faces the camera more
      if (currentShape.current === 'heart') {
        const cam = state.camera.position;
        const targetY = Math.atan2(cam.x, cam.z);
        let diff = (targetY - pts.rotation.y) % (Math.PI * 2);
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        pts.rotation.y += diff * (1 - Math.exp(-1.6 * delta));
      } else {
        pts.rotation.y += delta * (currentShape.current === 'galaxy' ? 0.06 : 0.1);
      }
    }
  });

  return <points ref={pointsRef} geometry={geometry} material={material} frustumCulled={false} />;
}
