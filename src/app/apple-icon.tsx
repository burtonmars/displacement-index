import { ImageResponse } from "next/og";
import { Mark } from "@/lib/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  // iOS rounds the corners itself, so the dark background fills the square edge to edge.
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#1c1b19" }}>
        <Mark size={180} />
      </div>
    ),
    size,
  );
}
