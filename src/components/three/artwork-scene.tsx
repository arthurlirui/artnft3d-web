"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Float,
  Lightformer,
  MeshDistortMaterial,
  OrbitControls,
  RoundedBox,
  Sparkles,
} from "@react-three/drei";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import type { ArtworkStyle } from "@/lib/types";
import { CanvasLoader } from "@/components/three/canvas-loader";
import { WebGLErrorBoundary } from "@/components/three/webgl-error-boundary";

/* ------------------------------------------------------------------ */
/* Geometry builders                                                   */
/* ------------------------------------------------------------------ */

function useHelixGeometry(enabled: boolean) {
  return useMemo(() => {
    if (!enabled) return null;
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= 160; i++) {
      const t = (i / 160) * Math.PI * 6;
      points.push(
        new THREE.Vector3(
          Math.cos(t) * 0.72,
          (i / 160) * 3.2 - 1.6,
          Math.sin(t) * 0.72
        )
      );
    }
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, 220, 0.17, 14, false);
  }, [enabled]);
}

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */

function ArtworkMaterial({
  style,
  flat = false,
}: {
  style: ArtworkStyle;
  flat?: boolean;
}) {
  const [primary] = style.palette;

  switch (style.material) {
    case "metal":
      return (
        <meshStandardMaterial
          color={primary}
          metalness={1}
          roughness={0.18}
          envMapIntensity={1.5}
          flatShading={flat}
        />
      );
    case "glass":
      return (
        <meshPhysicalMaterial
          color={primary}
          transmission={0.92}
          thickness={1.4}
          roughness={0.08}
          ior={1.45}
          envMapIntensity={1.3}
          clearcoat={0.6}
          flatShading={flat}
        />
      );
    case "holographic":
      return (
        <meshPhysicalMaterial
          color={primary}
          metalness={0.9}
          roughness={0.12}
          iridescence={1}
          iridescenceIOR={1.6}
          envMapIntensity={1.7}
          flatShading={flat}
        />
      );
    case "matte":
    default:
      return (
        <meshStandardMaterial
          color={primary}
          roughness={0.85}
          metalness={0.06}
          flatShading={flat}
        />
      );
  }
}

/* ------------------------------------------------------------------ */
/* The artwork                                                         */
/* ------------------------------------------------------------------ */

function Artwork({ style }: { style: ArtworkStyle }) {
  const group = useRef<THREE.Group>(null);
  const helixGeo = useHelixGeometry(style.shape === "helix");

  useFrame((_, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * style.speed;
      group.current.rotation.x += delta * style.speed * 0.3;
    }
  });

  return (
    <Float
      speed={1.5 + style.speed}
      rotationIntensity={0.35}
      floatIntensity={0.85}
    >
      <group ref={group}>
        {style.shape === "torusKnot" && (
          <mesh castShadow>
            <torusKnotGeometry args={[1.05, 0.32, 220, 36]} />
            <ArtworkMaterial style={style} />
          </mesh>
        )}

        {style.shape === "crystal" && (
          <mesh castShadow scale={[1, 1.5, 1]}>
            <octahedronGeometry args={[1.1, 0]} />
            <ArtworkMaterial style={style} flat />
          </mesh>
        )}

        {style.shape === "shard" && (
          <mesh castShadow>
            <coneGeometry args={[0.95, 2.7, 4]} />
            <ArtworkMaterial style={style} flat />
          </mesh>
        )}

        {style.shape === "monolith" && (
          <RoundedBox args={[0.78, 2.35, 0.78]} radius={0.06} smoothness={4} castShadow>
            <ArtworkMaterial style={style} />
          </RoundedBox>
        )}

        {style.shape === "helix" && helixGeo && (
          <mesh castShadow geometry={helixGeo}>
            <ArtworkMaterial style={style} />
          </mesh>
        )}

        {style.shape === "orb" && (
          <mesh castShadow>
            <sphereGeometry args={[1.25, 64, 64]} />
            <MeshDistortMaterial
              color={style.palette[0]}
              distort={0.38}
              speed={1.6 + style.speed}
              roughness={style.material === "matte" ? 0.85 : 0.15}
              metalness={style.material === "metal" || style.material === "holographic" ? 0.85 : 0.1}
            />
          </mesh>
        )}
      </group>
    </Float>
  );
}

/* ------------------------------------------------------------------ */
/* Scene lighting (fully offline — no HDR fetches)                     */
/* ------------------------------------------------------------------ */

function SceneLighting({ style }: { style: ArtworkStyle }) {
  const [primary, secondary, accent] = style.palette;
  return (
    <>
      <ambientLight intensity={0.35} />
      <spotLight
        position={[5, 8, 4]}
        angle={0.5}
        penumbra={0.8}
        intensity={1.4}
        color={accent}
      />
      <pointLight position={[-6, 2, -3]} intensity={20} color={secondary} distance={20} />
      <pointLight position={[6, -1, 4]} intensity={12} color={primary} distance={18} />

      <Environment resolution={256}>
        <color attach="background" args={["#050508"]} />
        <Lightformer intensity={3} color={accent} position={[0, 5, -9]} scale={[12, 12, 1]} />
        <Lightformer
          form="ring"
          intensity={2}
          color={secondary}
          position={[-5, 1, -1]}
          scale={5}
        />
        <Lightformer
          intensity={2}
          color={primary}
          position={[10, 4, 1]}
          rotation-y={-Math.PI / 2}
          scale={[12, 4, 1]}
        />
      </Environment>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Public canvas                                                       */
/* ------------------------------------------------------------------ */

export interface ArtworkSceneProps {
  style: ArtworkStyle;
  /** enable orbit controls */
  interactive?: boolean;
  autoRotate?: boolean;
  showFloor?: boolean;
  className?: string;
}

export function ArtworkScene({
  style,
  interactive = false,
  autoRotate = true,
  showFloor = true,
  className,
}: ArtworkSceneProps) {
  return (
    <div className={className}>
      <WebGLErrorBoundary
        style={style}
        className="h-full w-full"
        fallbackLabel="3D preview unavailable — showing poster"
      >
        <Canvas
          camera={{ position: [0, 0.5, 6.2], fov: 42 }}
          dpr={[1, 1.8]}
          gl={{ antialias: true, alpha: true }}
        >
          <Suspense fallback={<CanvasLoader className="absolute inset-0" />}>
            <SceneLighting style={style} />
            <Artwork style={style} />
            <Sparkles
              count={70}
              scale={9}
              size={2.2}
              speed={0.35}
              color={style.palette[2]}
              opacity={0.55}
            />
            {showFloor && (
              <ContactShadows
                position={[0, -2.15, 0]}
                opacity={0.6}
                scale={13}
                blur={2.6}
                far={4.5}
                color="#000000"
              />
            )}
          </Suspense>

          {interactive ? (
            <OrbitControls
              enablePan={false}
              enableDamping
              dampingFactor={0.08}
              minDistance={3.2}
              maxDistance={10}
              autoRotate={autoRotate}
              autoRotateSpeed={0.9}
            />
          ) : null}
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}

export default ArtworkScene;
