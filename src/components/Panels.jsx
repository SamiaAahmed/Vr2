import { useEffect, useMemo, useState } from "react";
import { SRGBColorSpace, VideoTexture } from "three";
import Draggable from "./Draggable";
import { canvasTexture, text } from "../lib/textures";

const LIME = "#d4ff1f";

function box(g, x, y, w, h, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

function picture(g, update, src, x, y, w, h) {
  if (!src) return;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const s = Math.max(w / img.width, h / img.height);
    g.save();
    g.beginPath();
    g.roundRect(x, y, w, h, 18);
    g.clip();
    g.drawImage(img, x + (w - img.width * s) / 2, y + (h - img.height * s) / 2, img.width * s, img.height * s);
    g.restore();
    update();
  };
  img.src = src;
}

function frame(g, title, icon) {
  box(g, 0, 0, 1024, 720, 48, "#5a52e0");
  box(g, 8, 8, 1008, 704, 42, "#14123a");
  text(g, title, 56, 112, 76, "#fff");
  const x = 90 + g.measureText(title).width;
  box(g, x, 56, 64, 64, 32, "#fff");
  text(g, icon, x + 17, 102, 42, "#14123a");
}

const caseTexture = (p) => canvasTexture(1024, 720, (g, update) => {
  frame(g, "Case Study", "→");
  box(g, 48, 160, 928, 280, 24, "#f4f3ff");
  box(g, 68, 180, 270, 240, 18, "#3a32b0");
  text(g, p.title, 88, 235, 36, "#fff", 230);
  box(g, 358, 180, 290, 240, 18, "#d9d6f7");
  box(g, 666, 180, 290, 240, 18, "#d9d6f7");
  picture(g, update, p.images?.[0] || p.image_url, 358, 180, 290, 240);
  picture(g, update, p.images?.[1], 666, 180, 290, 240);
  [["Overview", p.overview || p.description], ["Research", p.process_research], ["Design", p.process_design], ["Outcome", p.outcome]].forEach(([label, value], i) => {
    const x = 48 + i * 236;
    box(g, x, 464, 220, 208, 20, "#f4f3ff");
    text(g, label, x + 18, 505, 30, "#3a32b0");
    text(g, String(value || "").slice(0, 70), x + 18, 548, 22, "#14123a", 185);
  });
});

const videoTexture = (p, note) => canvasTexture(1024, 720, (g, update) => {
  frame(g, "Video", "▶");
  const gradient = g.createLinearGradient(48, 160, 976, 600);
  gradient.addColorStop(0, "#14104a");
  gradient.addColorStop(0.6, "#4a3fd6");
  gradient.addColorStop(1, "#d45fd0");
  box(g, 48, 160, 928, 440, 24, gradient);
  picture(g, update, p.image_url, 48, 160, 928, 440);
  box(g, 437, 305, 150, 150, 75, "rgba(255,255,255,0.75)");
  text(g, "▶", 484, 405, 72, LIME);
  text(g, note, 56, 665, 34, "#fff");
  box(g, 500, 648, 380, 8, 4, "#777");
  box(g, 500, 648, 130, 8, 4, LIME);
  text(g, "⛶", 925, 668, 44, "#fff");
});

function Panel({ position, map, onClose, onOpen }) {
  return (
    <Draggable position={position}>
      <mesh onClick={(e) => e.delta < 6 && onOpen && onOpen()}>
        <planeGeometry args={[0.74, 0.52]} />
        <meshBasicMaterial map={map} transparent toneMapped={false} />
      </mesh>
      <mesh position={[0.35, 0.25, 0.02]} onClick={(e) => { e.stopPropagation(); onClose(); }}>
        <circleGeometry args={[0.038, 32]} />
        <meshBasicMaterial color={LIME} toneMapped={false} />
      </mesh>
      {[0.785, -0.785].map((a) => (
        <mesh key={a} position={[0.35, 0.25, 0.022]} rotation={[0, 0, a]}>
          <planeGeometry args={[0.04, 0.007]} />
          <meshBasicMaterial color="#14123a" />
        </mesh>
      ))}
    </Draggable>
  );
}

export default function Panels({ project, onClose, onPlay }) {
  const [video, setVideo] = useState(null);
  const src = project.video_url;
  const youtube = src?.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1];
  const study = useMemo(() => caseTexture(project), [project]);
  const cover = useMemo(() => videoTexture(project, src ? "Click to play" : "No video added yet"), [project, src]);

  useEffect(() => () => setVideo(null), [project]);
  useEffect(() => () => {
    if (!video) return;
    video.el.pause();
    video.map.dispose();
  }, [video]);

  const open = () => {
    if (!src) return;
    if (youtube) return onPlay(`https://www.youtube.com/embed/${youtube}?autoplay=1`);
    if (video) return video.el.paused ? video.el.play() : video.el.pause();
    const el = Object.assign(document.createElement("video"), { crossOrigin: "anonymous", src, loop: true, playsInline: true });
    el.play();
    const map = new VideoTexture(el);
    map.colorSpace = SRGBColorSpace;
    setVideo({ el, map });
  };

  return (
    <>
      <Panel position={[-1.02, 0.8, -1.8]} map={study} onClose={onClose} />
      <Panel position={[1.05, 0.62, -1.8]} map={video ? video.map : cover} onClose={onClose} onOpen={open} />
    </>
  );
}