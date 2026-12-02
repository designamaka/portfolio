import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };

export function ogCard(title: string, subtitle: string) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#0d0d0d", color: "#fff" }}>
        <div style={{ display: "flex", fontSize: 26, color: "#8f8f8f", letterSpacing: 4 }}>CHIAMAKA EMMANUEL</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 88, letterSpacing: -3 }}>{title}</div>
          <div style={{ display: "flex", fontSize: 34, color: "#b3b3b3", marginTop: 16, maxWidth: 900 }}>{subtitle}</div>
        </div>
      </div>
    ),
    ogSize,
  );
}
