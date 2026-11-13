import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere, Torus, OrbitControls } from '@react-three/drei';

function Atom() {
  const groupRef = useRef();
  const ring1Ref = useRef();
  const ring2Ref = useRef();
  const ring3Ref = useRef();

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    groupRef.current.rotation.y = t * 0.3;
    ring1Ref.current.rotation.z = t * 0.8;
    ring2Ref.current.rotation.x = t * 0.6;
    ring3Ref.current.rotation.y = t * 0.5;
  });

  return (
    <group ref={groupRef}>
      {/* Center nucleus */}
      <Sphere args={[0.5, 32, 32]}>
        <meshStandardMaterial color="#00d4ff" emissive="#0044aa" emissiveIntensity={0.5} />
      </Sphere>

      {/* Orbit rings */}
      <Torus ref={ring1Ref} args={[1.8, 0.04, 16, 100]}>
        <meshStandardMaterial color="#00d4ff" emissive="#00aaff" emissiveIntensity={0.4} />
      </Torus>
      <Torus ref={ring2Ref} args={[1.8, 0.04, 16, 100]} rotation={[Math.PI / 3, 0, 0]}>
        <meshStandardMaterial color="#4488ff" emissive="#0044ff" emissiveIntensity={0.4} />
      </Torus>
      <Torus ref={ring3Ref} args={[1.8, 0.04, 16, 100]} rotation={[-Math.PI / 3, 0, 0]}>
        <meshStandardMaterial color="#00ffcc" emissive="#00ccaa" emissiveIntensity={0.4} />
      </Torus>

      {/* Electrons */}
      {[0, 1, 2].map((i) => (
        <ElectronOrbit key={i} speed={1 + i * 0.4} radius={1.8} color={['#00d4ff', '#4488ff', '#00ffcc'][i]} />
      ))}
    </group>
  );
}

function ElectronOrbit({ speed, radius, color }) {
  const ref = useRef();
  useFrame((state) => {
    const t = state.clock.getElapsedTime() * speed;
    ref.current.position.x = Math.cos(t) * radius;
    ref.current.position.z = Math.sin(t) * radius;
  });
  return (
    <Sphere ref={ref} args={[0.12, 16, 16]}>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1} />
    </Sphere>
  );
}

export default function AtomCanvas() {
  return (
    <Canvas camera={{ position: [0, 0, 6], fov: 50 }}>
      <ambientLight intensity={0.4} />
      <pointLight position={[10, 10, 10]} intensity={1} />
      <pointLight position={[-10, -10, -10]} color="#0066ff" intensity={0.5} />
      <Atom />
      <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={1} />
    </Canvas>
  );
}