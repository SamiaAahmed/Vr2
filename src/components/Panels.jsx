import { useEffect, useMemo, useState } from "react";
import { RoundedBox } from "@react-three/drei";
import { SRGBColorSpace, VideoTexture } from "three";
import Draggable from "./Draggable";
import Halo from "./Halo";
import { canvasTexture, picture, text } from "../lib/textures";

const LIME = "#d4ff1f";

function box(g, x, y, w, h, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

function frame(g, title, category) {
  box(g, 0, 0, 1024, 720, 56, "#181466");
  box(g, 24, 24, 976, 672, 36, "#e9e9e9");
  g.fillStyle = "rgba(35,71,245,0.25)";
  for (let x = 152; x < 1000; x += 128) g.fillRect(x, 24, 2, 672);
  for (let y = 132; y < 696; y += 84) g.fillRect(24, y, 976, 2);
  g.font = '800 64px Syne, system-ui, sans-serif';
  g.fillStyle = "#0d0d12";
  g.fillText(title, 56, 110);
  g.font = '700 30px "DM Sans", system-ui, sans-serif';
  const width = Math.min(g.measureText(category).width + 56, 380);
  box(g, 920 - width, 62, width, 58, 29, "#b2ff00");
  g.fillStyle = "#0d0d12";
  g.fillText(category, 948 - width, 101, width - 56);
  text(g, "*", 944, 114, 70, "#ff3d9a");
}

const iconTexture = (big) => canvasTexture(128, 128, (g) => {
  box(g, 0, 0, 128, 128, 64, "#b2ff00");
  g.strokeStyle = "#181466";
  g.lineWidth = 10;
  g.lineCap = "round";
  g.lineJoin = "round";
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y]) => {
    const corner = big ? 12 : 30;
    const end = big ? 30 : 12;
    g.beginPath();
    g.moveTo(64 + x * corner, 64 + y * end);
    g.lineTo(64 + x * corner, 64 + y * corner);
    g.lineTo(64 + x * end, 64 + y * corner);
    g.stroke();
  });
});

const overviewTexture = (p, big) => canvasTexture(1024, 720, (g, update) => {
  frame(g, "Overview", p.category || "Project");
  const height = big ? 260 : 320;
  picture(g, update, p.image_url || p.images?.[0], 48, 150, 928, height, { fit: "contain" });
  const full = String(p.overview || p.description || "");
  const limit = big ? 520 : 210;
  const short = full.length > limit ? `${full.slice(0, limit).trim()}…` : full;
  text(g, short, 56, height + 205, big ? 26 : 30, "#0d0d12", 900);
});

const videoTexture = (p) => canvasTexture(1024, 720, (g, update) => {
  frame(g, "Video", p.category || "Project");
  const playButton = () => {
    box(g, 437, 305, 150, 150, 75, "#b2ff00");
    text(g, "▶", 484, 405, 72, "#181466");
  };
  box(g, 48, 160, 928, 440, 24, "#2b3bcf");
  playButton();
  picture(g, update, p.image_url, 48, 160, 928, 440, { after: playButton });
  text(g, "Tap to play or pause", 56, 660, 34, "#0d0d12");
});

function Panel({ map, onClose, onOpen, onMaximize, big, children, ...motion }) {
  const icon = useMemo(() => iconTexture(big), [big]);
  return (
    <Draggable {...motion} big={big} scale={0.85}>
      <RoundedBox args={[0.77, 0.55, 0.035]} radius={0.017} smoothness={6}>
        <meshStandardMaterial color="#181466" roughness={0.45} metalness={0.25} />
      </RoundedBox>
      <mesh position={[0, 0, 0.019]} onClick={(e) => e.delta < 6 && onOpen && onOpen()}>
        <planeGeometry args={[0.74, 0.52]} />
        <meshBasicMaterial map={map} transparent toneMapped={false} />
      </mesh>
      {children}
      {[-0.278, 0.278].map((y) => (
        <Halo key={`halo${y}`} width={0.86} height={0.12} position={[0, y, 0.03]} />
      ))}
      {[-0.278, 0.278].map((y) => (
        <group key={y} position={[0, y, 0.02]} rotation={[0, 0, Math.PI / 2]}>
          <mesh>
            <capsuleGeometry args={[0.008, 0.64, 8, 16]} />
            <meshBasicMaterial color={LIME} toneMapped={false} />
          </mesh>
          <mesh>
            <capsuleGeometry args={[0.02, 0.64, 8, 16]} />
            <meshBasicMaterial color={LIME} transparent opacity={0.13} depthWrite={false} />
          </mesh>
        </group>
      ))}
      <mesh position={[0.285, 0.268, 0.045]} onPointerDown={(e) => { e.stopPropagation(); onMaximize(); }}>
        <circleGeometry args={[0.038, 32]} />
        <meshBasicMaterial map={icon} toneMapped={false} />
      </mesh>
      <group position={[0.375, 0.268, 0.045]} onPointerDown={(e) => { e.stopPropagation(); onClose(); }}>
        <mesh>
          <circleGeometry args={[0.06, 24]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <mesh>
          <circleGeometry args={[0.038, 32]} />
          <meshBasicMaterial color="#ff3d9a" toneMapped={false} />
        </mesh>
        {[0.785, -0.785].map((a) => (
          <mesh key={a} position={[0, 0, 0.002]} rotation={[0, 0, a]}>
            <planeGeometry args={[0.04, 0.007]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        ))}
      </group>
    </Draggable>
  );
}

function Overview({ project, ...props }) {
  const [big, setBig] = useState(false);
  const map = useMemo(() => overviewTexture(project, big), [project, big]);
  useEffect(() => { if (props.hidden) setBig(false); }, [props.hidden]);
  return <Panel {...props} position={[-1.16, 0.88, -1.65]} bigPosition={[0, 0.62, -1.4]} big={big} onMaximize={() => setBig((v) => !v)} map={map} />;
}

function Video({ project, onPlay, ...props }) {
  const [video, setVideo] = useState(null);
  const [big, setBig] = useState(false);
  const cover = useMemo(() => videoTexture(project), [project]);
  const src = project.video_url;
  const youtube = src?.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1];

  useEffect(() => () => {
    if (!video) return;
    video.el.pause();
    video.map.dispose();
  }, [video]);

  useEffect(() => {
    if (!props.hidden) return;
    setBig(false);
    video?.el.pause();
  }, [props.hidden]);

  const open = () => {
    if (youtube) return onPlay(`https://www.youtube.com/embed/${youtube}?autoplay=1`);
    if (video) return video.el.paused ? video.el.play() : video.el.pause();
    const el = Object.assign(document.createElement("video"), { crossOrigin: "anonymous", src, loop: true, playsInline: true });
    el.play();
    const map = new VideoTexture(el);
    map.colorSpace = SRGBColorSpace;
    setVideo({ el, map });
  };

  return (
    <Panel {...props} position={[1.16, 0.74, -1.65]} bigPosition={[0, 0.6, -1.38]} big={big} onMaximize={() => setBig((v) => !v)} map={cover} onOpen={open}>
      {video && (
        <mesh position={[0, -0.0145, 0.021]} onClick={(e) => { e.stopPropagation(); if (e.delta < 6) open(); }}>
          <planeGeometry args={[0.565, 0.318]} />
          <meshBasicMaterial map={video.map} toneMapped={false} />
        </mesh>
      )}
    </Panel>
  );
}

function useLeaving(project) {
  const [last, setLast] = useState(null);
  useEffect(() => { if (project) setLast(project); }, [project]);
  return [project || last, !project, () => setLast(null)];
}

export default function Panels({ overview, video, onClose, onPlay }) {
  const [first, firstHidden, dropFirst] = useLeaving(overview);
  const [second, secondHidden, dropSecond] = useLeaving(video);

  return (
    <>
      {first && <Overview key={`overview-${first.id}`} project={first} hidden={firstHidden} onHidden={dropFirst} onClose={() => onClose("overview")} />}
      {second && <Video key={`video-${second.id}`} project={second} hidden={secondHidden} onHidden={dropSecond} onClose={() => onClose("video")} onPlay={onPlay} />}
    </>
  );
}