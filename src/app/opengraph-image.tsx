import { ImageResponse } from "next/og";

export const alt = "ArtNFT3D — Collect sculpted light. Own the third dimension.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Dynamic Open Graph image — brand gradient + wordmark + tagline.
 * No external assets, so it renders identically in any environment.
 */
export default function OGImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "flex-start",
          padding: "80px",
          background:
            "linear-gradient(135deg, #07070e 0%, #1a0b2e 45%, #0a1a2e 100%)",
          position: "relative",
        }}
      >
        {/* grid overlay */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
            backgroundSize: "52px 52px",
            display: "flex",
          }}
        />
        {/* glowing orb accent */}
        <div
          style={{
            position: "absolute",
            right: 80,
            top: "50%",
            transform: "translateY(-50%)",
            width: 280,
            height: 280,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(217,70,239,0.4) 0%, rgba(139,92,246,0.15) 50%, transparent 70%)",
            display: "flex",
          }}
        />
        {/* badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "8px 20px",
            borderRadius: 999,
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.1)",
            fontSize: 18,
            color: "#8b8b9e",
            marginBottom: 32,
          }}
        >
          <span style={{ color: "#22d3ee", fontSize: 12 }}>●</span>
          Polygon · ERC-721 · 1/1 editions
        </div>
        {/* wordmark */}
        <div
          style={{
            display: "flex",
            fontSize: 84,
            fontWeight: 900,
            letterSpacing: "-0.04em",
            color: "#ececf6",
            lineHeight: 1,
          }}
        >
          ArtNFT
          <span
            style={{
              background:
                "linear-gradient(92deg, #a78bfa 0%, #e879f9 45%, #22d3ee 100%)",
              backgroundClip: "text",
              color: "transparent",
            }}
          >
            3D
          </span>
        </div>
        {/* tagline */}
        <div
          style={{
            display: "flex",
            fontSize: 34,
            fontWeight: 600,
            color: "#8b8b9e",
            marginTop: 24,
            maxWidth: 700,
            lineHeight: 1.3,
          }}
        >
          Collect sculpted light. Own the third dimension.
        </div>
      </div>
    ),
    { ...size }
  );
}
