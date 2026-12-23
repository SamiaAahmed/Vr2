import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { MathUtils, Plane, Vector3 } from "three";
import Leaf, { W, H } from "./Leaf";
import { canvasTexture } from "../lib/textures";
import { BUTTONS, PAGE_W, PAGE_H, coverTexture, loadFonts, spread } from "../lib/pages";
import { flipSound, popSound } from "../lib/audio";

const tabTexture = (label, bg, color) => canvasTexture(384, 128, (g) => {
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(0, 0, 384, 128, 64);
  g.fill();
  g.fillStyle = color;
  g.textAlign = "center";
  g.font = '700 46px "DM Sans", system-ui, sans-serif';
  g.fillText(label, 192, 80, 340);
});

export default function Book(props) {
  const [ready, setReady] = useState(false);
  useEffect(() => { loadFonts().then(() => setReady(true)); }, []);
  return ready ? <Journal {...props} /> : null;
}

function Journal({ projects, page, setPage, onOpen }) {
  const root = useRef();
  const dragged = useRef(null);
  const controls = useThree((s) => s.controls);

  const faces = useMemo(() => {
    const list = [coverTexture()];
    projects.forEach((p, i) => list.push(spread(p, i + 1, 0), spread(p, i + 1, 1)));
    list.push(coverTexture());
    return list;
  }, [projects]);
  const count = projects.length;
  const categories = useMemo(() => [...new Set(projects.map((p) => p.category))], [projects]);
  const tabs = useMemo(() => ["Close", ...categories].map((c, i) => tabTexture(c, i ? "#b2ff00" : "#ff3d9a", i ? "#0d0d12" : "#ffffff")), [categories]);

  useFrame(({ clock }, d) => {
    const open = page > 0;
    const g = root.current.position;
    const r = root.current.rotation;
    r.y = MathUtils.damp(r.y, open ? 0 : 0.22, 4, d);
    r.z = MathUtils.damp(r.z, open ? 0 : 0.06, 4, d);
    g.x = MathUtils.damp(g.x, open ? 0 : -W * 0.55, 4, d);
    g.y = MathUtils.damp(g.y, open ? 0.66 : 0.66 + Math.sin(clock.elapsedTime) * 0.02, 4, d);
    g.z = MathUtils.damp(g.z, open ? -1.65 : -2.15, 4, d);
  });

  const turn = (next) => {
    const value = MathUtils.clamp(next, 0, count);
    if (value === page) return;
    flipSound();
    setPage(value);
  };

  const local = (e) => {
    const plane = new Plane().setFromNormalAndCoplanarPoint(new Vector3(0, 0, 1), root.current.getWorldPosition(new Vector3()));
    const point = e.ray.intersectPlane(plane, new Vector3());
    return point ? root.current.worldToLocal(point) : new Vector3();
  };

  const press = (point) => {
    const project = projects[page - 1];
    if (!project) return;
    const x = ((point.x + W) / (2 * W)) * PAGE_W * 2;
    const y = ((H / 2 - point.y) / H) * PAGE_H;
    const hit = BUTTONS.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    const kind = hit && (hit.kind !== "video" || project.video_url) ? hit.kind : undefined;
    popSound();
    onOpen(project, kind);
  };

  const handlers = (index) => ({
    onPointerDown: (e) => {
      e.stopPropagation();
      e.target.setPointerCapture(e.pointerId);
      if (controls) controls.enabled = false;
      const right = index >= page;
      dragged.current = { index, right, start: local(e).x, t: right ? 0 : 1, moved: 0 };
    },
    onPointerMove: (e) => {
      const d = dragged.current;
      if (!d) return;
      const dx = local(e).x - d.start;
      d.moved = Math.max(d.moved, Math.abs(dx));
      d.t = MathUtils.clamp(d.right ? -dx / W : 1 - dx / W, 0, 1);
    },
    onPointerUp: (e) => {
      const d = dragged.current;
      if (!d) return;
      e.stopPropagation();
      dragged.current = null;
      if (controls) controls.enabled = true;
      if (d.moved < 0.03) return page === 0 ? turn(1) : press(local(e));
      if (d.right && d.t > 0.3) turn(d.index + 1);
      if (!d.right && d.t < 0.7) turn(d.index);
    }
  });

  const board = (x, z) => (
    <RoundedBox args={[W + 0.025, H + 0.035, 0.025]} radius={0.01} position={[x, 0, z]}>
      <meshStandardMaterial color="#181466" roughness={0.5} metalness={0.25} />
    </RoundedBox>
  );

  return (
    <group ref={root} position={[-W * 0.55, 0.66, -2.15]} scale={1.2}>
      {board(W / 2, -0.04)}
      {page > 0 && board(-W / 2, -0.04)}
      {page === 0 && (
        <mesh position={[W / 2 + 0.008, 0, -0.016]}>
          <boxGeometry args={[W - 0.005, H - 0.008, 0.022]} />
          <meshStandardMaterial color="#f4f1e8" />
        </mesh>
      )}
      {Array.from({ length: count + 1 }, (_, i) => (
        <Leaf key={i} index={i} front={faces[i * 2]} back={faces[i * 2 + 1]} flipped={i < page} dragged={dragged} handlers={handlers(i)} />
      ))}
      {page > 0 && ["Close", ...categories].map((c, i) => (
        <mesh key={c} position={[W + 0.1, H / 2 - 0.035 - i * 0.07, -0.01]} onClick={(e) => {
          e.stopPropagation();
          turn(i === 0 ? 0 : projects.findIndex((p) => p.category === c) + 1);
        }}>
          <planeGeometry args={[0.165, 0.055]} />
          <meshBasicMaterial map={tabs[i]} transparent toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}