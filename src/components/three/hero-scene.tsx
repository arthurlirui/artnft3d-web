"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import {
  Environment,
  Lightformer,
  MeshReflectorMaterial,
  Sparkles,
} from "@react-three/drei";
import { Suspense, useRef } from "react";
import * as THREE from "three";
import { CanvasLoader } from "@/components/three/canvas-loader";
import { WebGLErrorBoundary } from "@/components/three/webgl-error-boundary";

const HERO_PALETTE: [string, string, string] = ["#8b5cf6", "#d946ef", "#22d3ee"];

/** Centerpiece + satellites with subtle pointer parallax. */
function HeroSculpture() {
  const group = useRef<THREE.Group>(null);
  const satellites = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * 0.45;
      group.current.rotation.x += delta * 0.12;
      // pointer parallax
      const { x, y } = state.pointer;
      group.current.position.x = THREE.MathUtils.lerp(group.current.position.x, x * 0.6, 0.05);
      group.current.position.y = THREE.MathUtils.lerp(group.current.position.y, y * 0.35, 0.05);
    }
    if (satellites.current) {
      satellites.current.rotation.y -= delta * 0.25;
    }
  });

  return (
    <group>
      <group ref={group}>
        <mesh>
          <torusKnotGeometry args={[1.15, 0.34, 240, 40]} />
          <meshPhysicalMaterial
            color={HERO_PALETTE[0]}
            metalness={0.9}
            roughness={0.12}
            iridescence={1}
            iridescenceIOR={1.6}
            envMapIntensity={1.8}
          />
        </mesh>
      </group>

      <group ref={satellites}>
        {[
          { r: 3.1, y: 0.9, color: HERO_PALETTE[1], size: 0.22 },
          { r: 3.1, y: 0.9, color: HERO_PALETTE[2], size: 0.16, offset: Math.PI },
          { r: 2.5, y: -1.3, color: "#ffffff", size: 0.1, offset: Math.PI / 2 },
          { r: 3.6, y: -0.4, color: HERO_PALETTE[0], size: 0.14, offset: -Math.PI / 3 },
        ].map((s, i) => (
          <mesh
            key={i}
            position={[Math.cos((s.offset ?? 0) + i) * s.r, s.y, Math.sin((s.offset ?? 0) + i) * s.r]}
          >
            <sphereGeometry args={[s.size, 32, 32]} />
            <meshStandardMaterial
              color={s.color}
              metalness={1}
              roughness={0.15}
              envMapIntensity={2}
              emissive={s.color}
              emissiveIntensity={0.25}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export default function HeroScene() {
  return (
    <WebGLErrorBoundary fallbackLabel="3D hero unavailable — showing static backdrop">
      <Canvas
        camera={{ position: [0, 0.4, 7], fov: 40 }}
        dpr={[1, 1.8]}
        gl={{ antialias: true, alpha: true }}
      >
        <Suspense fallback={<CanvasLoader className="absolute inset-0" />}>
          <ambientLight intensity={0.4} />
          <spotLight position={[6, 9, 4]} angle={0.5} penumbra={0.9} intensity={1.6} color="#22d3ee" />
          <pointLight position={[-7, 2, -4]} intensity={26} color="#d946ef" distance={24} />

          <Environment resolution={256}>
            <color attach="background" args={["#050508"]} />
            <Lightformer intensity={3} color="#22d3ee" position={[0, 5, -9]} scale={[14, 14, 1]} />
            <Lightformer form="ring" intensity={2.4} color="#d946ef" position={[-5, 1, -1]} scale={5} />
            <Lightformer intensity={2} color="#8b5cf6" position={[10, 4, 1]} rotation-y={-Math.PI / 2} scale={[12, 4, 1]} />
          </Environment>

          <HeroSculpture />

          <Sparkles count={110} scale={14} size={2.4} speed={0.3} color="#a78bfa" opacity={0.5} />

          {/* reflective floor */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3, 0]}>
            <planeGeometry args={[50, 50]} />
            <MeshReflectorMaterial
              blur={[280, 60]}
              resolution={1024}
              mixBlur={1}
              mixStrength={35}
              roughness={0.9}
              depthScale={1.1}
              minDepthThreshold={0.4}
              maxDepthThreshold={1.4}
              color="#0a0a16"
              metalness={0.6}
              mirror={0.55}
            />
          </mesh>
        </Suspense>
      </Canvas>
    </WebGLErrorBoundary>
  );
}
