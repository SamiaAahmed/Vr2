import { useMemo } from "react";
import { AdditiveBlending } from "three";
import { canvasTexture } from "../lib/textures";

const maps = {};
function glowMap(hollow) {
  const key = hollow ? "hollow" : "solid";
  if (!maps[key]) maps[key] = canvasTexture(256, 256, (g) => {
    if (hollow) {
      g.shadowColor = "#fff";
      g.shadowBlur = 30;
      g.strokeStyle = "#fff";
      g.lineWidth = 8;
      g.strokeRect(34, 34, 188, 188);
      g.strokeRect(34, 34, 188, 188);
      return;
    }
    const fade = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    fade.addColorStop(0, "rgba(255,255,255,1)");
    fade.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = fade;
    g.fillRect(0, 0, 256, 256);
  });
  return maps[key];
}

export default function Halo({ width, height, position, hollow, opacity = 0.55 }) {
  const map = useMemo(() => glowMap(hollow), [hollow]);
  return (
    <mesh position={position} raycast={() => null}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={map} color="#d4ff1f" transparent opacity={opacity} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}