"use client";

import { Canvas } from "@react-three/fiber";
import {
  MeshReflectorMaterial,
  OrbitControls,
} from "@react-three/drei";
import { useRouter } from "next/navigation";
import { Suspense, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { ArtworkShape, ArtworkStyle } from "@/lib/types";

export interface GalleryItem {
  id: string;
  name: string;
  style: ArtworkStyle;
}

/* ------------------------------------------------------------------ */
/* Canvas-texture "paintings" generated from each artwork's recipe     */
/* ------------------------------------------------------------------ */

function drawShape(ctx: CanvasRenderingContext2D, shape: ArtworkShape) {
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 14;
  ctx.lineCap = "round";

  const cx = 256;
  const cy = 300;

  switch (shape) {
    case "torusKnot":
      ctx.beginPath();
      ctx.arc(cx, cy, 90, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy, 165, 62, 1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy, 165, 62, -1, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case "crystal":
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.moveTo(cx, cy - 150);
      ctx.lineTo(cx + 105, cy);
      ctx.lineTo(cx, cy + 150);
      ctx.lineTo(cx - 105, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case "shard":
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.beginPath();
      ctx.moveTo(cx, cy - 165);
      ctx.lineTo(cx + 80, cy - 40);
      ctx.lineTo(cx + 35, cy + 150);
      ctx.lineTo(cx - 70, cy + 120);
      ctx.lineTo(cx - 80, cy - 50);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case "monolith":
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.beginPath();
      ctx.roundRect(cx - 55, cy - 155, 110, 310, 14);
      ctx.fill();
      ctx.stroke();
      break;
    case "helix":
      ctx.beginPath();
      ctx.moveTo(cx - 90, cy - 160);
      ctx.bezierCurveTo(cx + 70, cy - 100, cx + 70, cy - 40, cx - 90, cy + 20);
      ctx.bezierCurveTo(cx - 180, cy + 60, cx - 180, cy + 110, cx - 40, cy + 160);
      ctx.stroke();
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(cx + 90, cy - 160);
      ctx.bezierCurveTo(cx - 70, cy - 100, cx - 70, cy - 40, cx + 90, cy + 20);
      ctx.bezierCurveTo(cx + 180, cy + 60, cx + 180, cy + 110, cx + 40, cy + 160);
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    case "orb":
    default:
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.beginPath();
      ctx.arc(cx, cy, 130, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.arc(cx - 45, cy - 45, 34, 0, Math.PI * 2);
      ctx.fill();
      break;
  }
}

function useArtTexture(style: ArtworkStyle): THREE.CanvasTexture {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 640;
    const ctx = canvas.getContext("2d")!;
    const [p, s, a] = style.palette;

    const bg = ctx.createLinearGradient(0, 0, 0, 640);
    bg.addColorStop(0, p);
    bg.addColorStop(0.55, s);
    bg.addColorStop(1, "#0a0a14");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 640);

    const glow = ctx.createRadialGradient(256, 300, 20, 256, 300, 260);
    glow.addColorStop(0, `${a}dd`);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 640);

    drawShape(ctx, style.shape);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [style]);
}

/* ------------------------------------------------------------------ */
/* A single framed, clickable artwork                                  */
/* ------------------------------------------------------------------ */

const ART_W = 2.6;
const ART_H = 3.2;

function Frame({
  item,
  position,
  rotationY,
}: {
  item: GalleryItem;
  position: [number, number, number];
  rotationY: number;
}) {
  const router = useRouter();
  const texture = useArtTexture(item.style);
  const art = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  function enter() {
    setHovered(true);
    document.body.style.cursor = "pointer";
  }
  function leave() {
    setHovered(false);
    document.body.style.cursor = "auto";
  }

  return (
    <group
      position={position}
      rotation-y={rotationY}
      onPointerOver={enter}
      onPointerOut={leave}
      onClick={() => router.push(`/asset/${item.id}`)}
    >
      {/* backing board */}
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[ART_W + 0.24, ART_H + 0.24, 0.04]} />
        <meshStandardMaterial color="#15151f" roughness={0.6} metalness={0.3} />
      </mesh>

      {/* the artwork — backlit, self-luminous */}
      <mesh ref={art} scale={hovered ? 1.045 : 1}>
        <planeGeometry args={[ART_W, ART_H]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>

      {/* hover glow */}
      {hovered && (
        <mesh position={[0, 0, 0.005]}>
          <planeGeometry args={[ART_W + 0.4, ART_H + 0.4]} />
          <meshBasicMaterial
            color={item.style.palette[2]}
            transparent
            opacity={0.14}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* The room                                                            */
/* ------------------------------------------------------------------ */

const ROOM_W = 24;
const ROOM_D = 17;
const ROOM_H = 5.5;

function Room() {
  const wallMat = (
    <meshStandardMaterial color="#0e0e19" roughness={0.92} metalness={0.05} />
  );

  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[ROOM_W, ROOM_D]} />
        <MeshReflectorMaterial
          blur={[320, 80]}
          resolution={1024}
          mixBlur={1}
          mixStrength={30}
          roughness={0.95}
          depthScale={1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#0b0b14"
          metalness={0.5}
          mirror={0.45}
        />
      </mesh>

      {/* ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, ROOM_H, 0]}>
        <planeGeometry args={[ROOM_W, ROOM_D]} />
        {wallMat}
      </mesh>

      {/* back / left / right / front walls */}
      <mesh rotation={[0, 0, 0]} position={[0, ROOM_H / 2, -ROOM_D / 2]}>
        <planeGeometry args={[ROOM_W, ROOM_H]} />
        {wallMat}
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-ROOM_W / 2, ROOM_H / 2, 0]}>
        <planeGeometry args={[ROOM_D, ROOM_H]} />
        {wallMat}
      </mesh>
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[ROOM_W / 2, ROOM_H / 2, 0]}>
        <planeGeometry args={[ROOM_D, ROOM_H]} />
        {wallMat}
      </mesh>
      <mesh rotation={[0, Math.PI, 0]} position={[0, ROOM_H / 2, ROOM_D / 2]}>
        <planeGeometry args={[ROOM_W, ROOM_H]} />
        {wallMat}
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Public scene                                                        */
/* ------------------------------------------------------------------ */

export default function GalleryScene({ items }: { items: GalleryItem[] }) {
  // 4 on the back wall, 2 on each side wall
  const backWall = items.slice(0, 4);
  const leftWall = items.slice(4, 6);
  const rightWall = items.slice(6, 8);

  const EYE = 2.1;
  const BACK_Z = -ROOM_D / 2 + 0.06;
  const SIDE_X = ROOM_W / 2 - 0.06;

  return (
    <Canvas
      camera={{ position: [0, EYE, 6.2], fov: 55 }}
      dpr={[1, 1.8]}
      gl={{ antialias: true }}
      onCreated={({ scene }) => {
        scene.fog = new THREE.Fog("#07070e", 12, 26);
      }}
    >
      <Suspense fallback={null}>
        <ambientLight intensity={0.5} />

        {/* spotlights aimed at the walls */}
        <spotLight position={[0, ROOM_H - 0.4, 2]} angle={0.7} penumbra={0.9} intensity={60} color="#e8e8ff" target-position={[0, EYE, BACK_Z]} />
        <spotLight position={[-4, ROOM_H - 0.4, -3]} angle={0.65} penumbra={0.9} intensity={45} color="#c4b5fd" target-position={[-SIDE_X + 1, EYE, -2]} />
        <spotLight position={[4, ROOM_H - 0.4, -3]} angle={0.65} penumbra={0.9} intensity={45} color="#67e8f9" target-position={[SIDE_X - 1, EYE, -2]} />

        <pointLight position={[0, 3.5, 0]} intensity={14} color="#8b5cf6" distance={16} />

        <Room />

        {backWall.map((item, i) => (
          <Frame
            key={item.id}
            item={item}
            position={[-6.4 + i * 4.3, EYE, BACK_Z]}
            rotationY={0}
          />
        ))}
        {leftWall.map((item, i) => (
          <Frame
            key={item.id}
            item={item}
            position={[-SIDE_X, EYE, -2.6 + i * 5.2]}
            rotationY={Math.PI / 2}
          />
        ))}
        {rightWall.map((item, i) => (
          <Frame
            key={item.id}
            item={item}
            position={[SIDE_X, EYE, -2.6 + i * 5.2]}
            rotationY={-Math.PI / 2}
          />
        ))}
      </Suspense>

      <OrbitControls
        target={[0, EYE, -2]}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={2.2}
        maxDistance={12}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 2.02}
      />
    </Canvas>
  );
}
