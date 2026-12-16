"use client";

import { Component, type ReactNode } from "react";
import { ArtworkPoster } from "@/components/artwork-poster";
import type { ArtworkStyle } from "@/lib/types";

interface Props {
  children: ReactNode;
  /** Optional style recipe for the poster fallback. */
  style?: ArtworkStyle;
  /** Optional className for the fallback container. */
  className?: string;
  /** Label shown under the poster. */
  fallbackLabel?: string;
}

interface State {
  hasError: boolean;
}

/**
 * Catches errors thrown by R3F <Canvas> — a lost WebGL context, a
 * blacklisted GPU, or a shader compile failure would otherwise blank the
 * entire route. The fallback renders the cheap SVG <ArtworkPoster> so the
 * page stays usable even when 3D can't run.
 */
export class WebGLErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    // Swallow WebGL/context-loss errors quietly; log everything else.
    const msg = error.message.toLowerCase();
    if (!msg.includes("webgl") && !msg.includes("context") && !msg.includes("gpu")) {
      console.error("[WebGLErrorBoundary]", error);
    }
  }

  render() {
    if (this.state.hasError) {
      if (this.props.style) {
        return (
          <div className={this.props.className}>
            <ArtworkPoster style={this.props.style} className="h-full w-full" />
            {this.props.fallbackLabel && (
              <p className="mt-2 text-center text-xs text-muted">
                {this.props.fallbackLabel}
              </p>
            )}
          </div>
        );
      }
      return (
        <div
          className={`grid place-items-center bg-surface ${this.props.className ?? ""}`}
        >
          <p className="text-sm text-muted">
            {this.props.fallbackLabel ?? "3D scene unavailable on this device."}
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}
