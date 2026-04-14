import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';
import { AIState } from '../types';

interface CoreSphereProps {
  state: AIState;
}

function CoreSphere({ state }: CoreSphereProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const innerCoreRef = useRef<THREE.Mesh>(null);
  const timeRef = useRef(0);

  useFrame((_, delta) => {
    if (!meshRef.current || !glowRef.current || !innerCoreRef.current) return;
    timeRef.current += delta;
    const t = timeRef.current;

    if (state === 'idle') {
      meshRef.current.rotation.y += delta * 0.3;
      meshRef.current.rotation.x += delta * 0.1;
      const scale = 1 + Math.sin(t * 1.2) * 0.02;
      meshRef.current.scale.setScalar(scale);
      glowRef.current.scale.setScalar(scale * 1.5);
      innerCoreRef.current.scale.setScalar(scale * 0.5);
    } else if (state === 'listening') {
      meshRef.current.rotation.y += delta * 0.5;
      const pulse = 1 + Math.sin(t * 4) * 0.08;
      meshRef.current.scale.setScalar(pulse);
      glowRef.current.scale.setScalar(pulse * 1.6);
      innerCoreRef.current.scale.setScalar(pulse * 0.5);
    } else if (state === 'thinking') {
      meshRef.current.rotation.y += delta * 1.5;
      meshRef.current.rotation.z += delta * 0.8;
      const distort = 1 + Math.sin(t * 6) * 0.04;
      meshRef.current.scale.setScalar(distort);
      glowRef.current.scale.setScalar(distort * 1.7);
      innerCoreRef.current.scale.setScalar(distort * 0.5 + Math.sin(t * 8) * 0.05);
    } else if (state === 'speaking') {
      meshRef.current.rotation.y += delta * 0.8;
      const wave = 1 + Math.sin(t * 8) * 0.06 + Math.cos(t * 5) * 0.03;
      meshRef.current.scale.setScalar(wave);
      glowRef.current.scale.setScalar(wave * 1.8);
      innerCoreRef.current.scale.setScalar(wave * 0.5);
    }
  });

  const getColor = () => {
    return state === 'listening' ? '#00ffaa'
      : state === 'thinking' ? '#0088ff'
      : state === 'speaking' ? '#ff6600'
      : '#00ffff';
  };

  const getEmissiveIntensity = () => {
    return state === 'idle' ? 1.0
      : state === 'listening' ? 1.5
      : state === 'thinking' ? 2.0
      : 1.8;
  };

  return (
    <group>
      {/* Outer glow layer */}
      <mesh ref={glowRef}>
        <sphereGeometry args={[1.5, 32, 32]} />
        <meshStandardMaterial
          color="#00ffff"
          transparent
          opacity={0.03}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Main sphere with wireframe overlay */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial
          color={getColor()}
          emissive={getColor()}
          emissiveIntensity={getEmissiveIntensity()}
          roughness={0.1}
          metalness={0.9}
          transparent
          opacity={0.9}
          wireframe={state === 'thinking'}
        />
      </mesh>

      {/* Inner core */}
      <mesh ref={innerCoreRef}>
        <sphereGeometry args={[0.5, 32, 32]} />
        <meshStandardMaterial
          color="#00ffff"
          emissive="#00ffff"
          emissiveIntensity={2.0}
          transparent
          opacity={0.6}
        />
      </mesh>
    </group>
  );
}

interface OrbitRingProps {
  radius: number;
  rotationAxis: [number, number, number];
  speed: number;
  state: AIState;
  color: string;
}

function OrbitRing({ radius, rotationAxis, speed, state, color }: OrbitRingProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const timeRef = useRef(0);

  const multiplier = state === 'idle' ? 1
    : state === 'listening' ? 1.8
    : state === 'thinking' ? 3.5
    : 2.5;

  useFrame((_, delta) => {
    if (!groupRef.current || !ringRef.current) return;
    timeRef.current += delta;
    
    groupRef.current.rotation.x += delta * speed * multiplier * rotationAxis[0];
    groupRef.current.rotation.y += delta * speed * multiplier * rotationAxis[1];
    groupRef.current.rotation.z += delta * speed * multiplier * rotationAxis[2];
    
    // Pulse effect on the ring
    const pulse = 1 + Math.sin(timeRef.current * 2) * 0.05;
    ringRef.current.scale.setScalar(pulse);
  });

  return (
    <group ref={groupRef}>
      <mesh ref={ringRef}>
        <ringGeometry args={[radius - 0.02, radius + 0.02, 128]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={2.0}
          transparent
          opacity={0.8}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {/* Secondary thinner ring for depth */}
      <mesh rotation={[0, 0, Math.PI / 6]}>
        <ringGeometry args={[radius - 0.08, radius - 0.06, 128]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.0}
          transparent
          opacity={0.3}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

interface ParticleFieldProps {
  state: AIState;
}

function ParticleField({ state }: ParticleFieldProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const count = 400;

  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 2.0 + Math.random() * 3;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = r * Math.cos(phi);
      
      // Color variation
      const colorChoice = Math.random();
      if (colorChoice < 0.6) {
        colors[i * 3] = 0; colors[i * 3 + 1] = 1; colors[i * 3 + 2] = 1; // cyan
      } else if (colorChoice < 0.8) {
        colors[i * 3] = 0; colors[i * 3 + 1] = 0.53; colors[i * 3 + 2] = 1; // blue
      } else {
        colors[i * 3] = 0; colors[i * 3 + 1] = 1; colors[i * 3 + 2] = 0.67; // green
      }
    }
    return { positions: pos, colors };
  }, []);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;
    const speed = state === 'thinking' ? 1.2 : state === 'speaking' ? 0.8 : 0.3;
    pointsRef.current.rotation.y += delta * speed;
    pointsRef.current.rotation.x += delta * speed * 0.3;
    
    // Animate particle positions for floating effect
    const posArray = pointsRef.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      posArray[i * 3 + 1] += Math.sin(Date.now() * 0.001 + i) * 0.002;
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions.positions, 3]}
        />
        <bufferAttribute
          attach="attributes-color"
          args={[positions.colors, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.05}
        transparent
        opacity={0.7}
        sizeAttenuation
        vertexColors
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

interface EnergyWaveProps {
  state: AIState;
}

function EnergyWave({ state }: EnergyWaveProps) {
  const rings = [1.8, 2.2, 2.6, 3.0];
  const timeRef = useRef(0);
  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((_, delta) => {
    timeRef.current += delta;
    if (state !== 'speaking' && state !== 'listening') return;
    meshRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const wave = 1 + Math.sin(timeRef.current * 3 + i * 1.5) * 0.15;
      mesh.scale.setScalar(wave);
      mesh.rotation.z += delta * (0.2 + i * 0.1);
    });
  });

  if (state === 'idle' || state === 'thinking') return null;

  return (
    <>
      {rings.map((r, i) => (
        <mesh
          key={i}
          ref={el => { meshRefs.current[i] = el; }}
          rotation={[Math.PI / 2, 0, i * 0.5]}
        >
          <ringGeometry args={[r - 0.01, r + 0.01, 64]} />
          <meshStandardMaterial
            color="#00ffff"
            emissive="#00ffff"
            emissiveIntensity={1.5}
            transparent
            opacity={0.4 - i * 0.08}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </>
  );
}

interface AISphereProps {
  state: AIState;
}

export default function AISphere({ state }: AISphereProps) {
  return (
    <Canvas camera={{ position: [0, 0, 6], fov: 60 }} className="w-full h-full">
      {/* Ambient lighting */}
      <ambientLight intensity={0.2} />
      
      {/* Main point lights for holographic effect */}
      <pointLight position={[10, 10, 10]} intensity={1.0} color="#00ffff" />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#0044ff" />
      <pointLight position={[0, 10, -10]} intensity={0.3} color="#00ffaa" />
      
      {/* Spotlight for dramatic effect */}
      <spotLight
        position={[0, 15, 5]}
        angle={0.3}
        penumbra={1}
        intensity={0.5}
        color="#00ffff"
        castShadow
      />

      <Float speed={2} rotationIntensity={0.2} floatIntensity={0.3}>
        <CoreSphere state={state} />
        <OrbitRing radius={1.7} rotationAxis={[1, 0.5, 0]} speed={0.4} state={state} color="#00ffff" />
        <OrbitRing radius={2.1} rotationAxis={[0.3, 1, 0.2]} speed={0.3} state={state} color="#0088ff" />
        <OrbitRing radius={2.5} rotationAxis={[0.2, 0.3, 1]} speed={0.2} state={state} color="#00ffaa" />
        <EnergyWave state={state} />
      </Float>

      <ParticleField state={state} />
      
      {/* Background particles for depth */}
      <points>
        <sphereGeometry args={[15, 32, 32]} />
        <pointsMaterial
          size={0.05}
          color="#00ffff"
          transparent
          opacity={0.3}
          sizeAttenuation
          blending={THREE.AdditiveBlending}
        />
      </points>
    </Canvas>
  );
}
