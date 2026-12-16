"use client";

import dynamic from "next/dynamic";
import { ArtworkPoster } from "@/components/artwork-poster";
import type { ArtworkStyle } from "@/lib/types";

/**
 * SSR-safe wrapper around the WebGL scene. Renders the 2D poster while
 * the canvas module loads, so pages stay fast and never flash empty.
 */
const ArtworkScene = dynamic(
  () => import("@/components/three/artwork-scene").then((m) => m.ArtworkScene),
  {
    ssr: false,
    loading: () => null,
  }
);

export interface ArtworkViewerProps {
  style: ArtworkStyle;
  interactive?: boolean;
  autoRotate?: boolean;
  className?: string;
}

export function ArtworkViewer({
  style,
  interactive = false,
  autoRotate = true,
  className,
}: ArtworkViewerProps) {
  return (
    <div className={`relative ${className ?? ""}`}>
      <ArtworkPoster style={style} className="absolute inset-0 h-full w-full" />
      <ArtworkScene
        style={style}
        interactive={interactive}
        autoRotate={autoRotate}
        className="absolute inset-0"
      />
    </div>
  );
}
