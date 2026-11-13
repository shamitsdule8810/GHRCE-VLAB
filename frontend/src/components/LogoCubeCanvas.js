import React, { useRef, useEffect } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { isWebGLAvailable } from '../utils/webgl';
import CanvasErrorBoundary from './CanvasErrorBoundary';

function LogoCube() {
  const meshRef = useRef();
  const texture = useLoader(THREE.TextureLoader, '/assets/cube-face-logo.png');

  const targetRotation = useRef(new THREE.Euler(0.5, 0.8, 0.1));
  const floatClock = useRef(0);

  useEffect(() => {
    const pickNewTarget = () => {
      targetRotation.current = new THREE.Euler(
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        (Math.random() - 0.5) * Math.PI * 0.6
      );
    };
    const interval = setInterval(pickNewTarget, 3200);
    return () => clearInterval(interval);
  }, []);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.x += (targetRotation.current.x - meshRef.current.rotation.x) * 0.02;
    meshRef.current.rotation.y += (targetRotation.current.y - meshRef.current.rotation.y) * 0.02;
    meshRef.current.rotation.z += (targetRotation.current.z - meshRef.current.rotation.z) * 0.02;
    floatClock.current += delta;
    meshRef.current.position.y = Math.sin(floatClock.current * 0.7) * 0.15;
  });

  return (
    <mesh ref={meshRef} castShadow>
      <boxGeometry args={[2.1, 2.1, 2.1]} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <meshStandardMaterial key={i} attach={`material-${i}`} map={texture} metalness={0.25} roughness={0.4} />
      ))}
    </mesh>
  );
}

// Simple CSS-only fallback shown when WebGL isn't available or the
// Canvas throws — a static logo with a gentle rotation animation so
// the hero section still feels alive.
function StaticLogoFallback() {
  return (
    <div style={{
      width: '100%', height: '100%',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <img
        src="/assets/cube-face-logo.png"
        alt="GHRCE"
        style={{
          width: '220px', height: '220px',
          borderRadius: '24px',
          boxShadow: '0 25px 50px -15px rgba(30,16,51,0.35)',
          animation: 'gentleSpin 6s ease-in-out infinite',
        }}
      />
      <style>{`
        @keyframes gentleSpin {
          0%, 100% { transform: rotate(-4deg) scale(1); }
          50%      { transform: rotate(4deg) scale(1.03); }
        }
      `}</style>
    </div>
  );
}

export default function LogoCubeCanvas() {
  if (!isWebGLAvailable()) {
    return <StaticLogoFallback />;
  }

  return (
    <CanvasErrorBoundary fallback={<StaticLogoFallback />}>
      <Canvas
        shadows
        camera={{ position: [0, 0.5, 6], fov: 45 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'default',
          failIfMajorPerformanceCaveat: false,
        }}
        onCreated={({ gl }) => {
          // If the context is lost later (driver crash, tab throttling, etc.)
          // fail gracefully instead of leaving a frozen/broken canvas.
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            console.warn('WebGL context lost');
          });
        }}
      >
        <ambientLight intensity={0.8} />
        <directionalLight position={[5, 8, 5]} intensity={1} castShadow />
        <pointLight position={[-6, -3, -4]} color="#f5821f" intensity={0.5} />

        <LogoCube />

        <ContactShadows
          position={[0, -1.6, 0]}
          opacity={0.35}
          scale={7}
          blur={2.4}
          far={2.2}
          color="#1e1033"
        />
      </Canvas>
    </CanvasErrorBoundary>
  );
}