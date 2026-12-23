import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { MathUtils, Plane, Vector3 } from "three";
import Leaf, { W, H } from "./Leaf";
import { canvasTexture } from "../lib/textures";
import { BUTTONS, PAGE_W, PAGE_H, coverTexture, loadFonts, spread } from "../lib/pages";
import { flipSound, popSound } from "../lib/audio";

const THICK = 0.085; // how fat the book is
const NAVY = "#181466";

const tabTexture = (label) => canvasTexture(384, 128, (g) => {
  g.fillStyle = "#b2ff00";
  g.beginPath();
  g.roundRect(0, 0, 384, 128, 64);
  g.fill();
  g.fillStyle = "#0d0d12";
  g.textAlign = "center";
  g.font = '700 46px "DM Sans", system-ui, sans-serif';
  g.fillText(label, 192, 80, 340);
});

const ribbonTexture = () => canvasTexture(160, 320, (g) => {
  g.fillStyle = "#ff3d9a";
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(160, 0);
  g.lineTo(160, 320);
  g.lineTo(80, 262);
  g.lineTo(0, 320);
  g.fill();
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.font = "700 96px system-ui";
  g.fillText("↺", 80, 118);
  g.font = '700 36px "DM Sans", system-ui, sans-serif';
  g.fillText("Restart", 80, 200);
});

// thin lines that look like stacked paper
const edgeTexture = (vertical) => canvasTexture(128, 128, (g) => {
  g.fillStyle = "#f4f1e8";
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#b9b4a4";
  for (let i = 4; i < 128; i += 9) {
    if (vertical) g.fillRect(i, 0, 2, 128);
    else g.fillRect(0, i, 128, 2);
  }
});

function Pages({ x, top, depth }) {
  const [side, flat] = useMemo(() => [edgeTexture(true), edgeTexture(false)], []);
  return (
    <mesh position={[x, 0, top - depth / 2]}>
      <boxGeometry args={[W - 0.006, H - 0.006, depth]} />
      {[side, side, flat, flat, null, null].map((map, i) => (
        <meshBasicMaterial key={i} attach={`material-${i}`} map={map} color={map ? "#d9d6e8" : "#f4f1e8"} toneMapped={false} />
      ))}
    </mesh>
  );
}

function Board({ x, z, width = W + 0.022, height = H + 0.03, depth = 0.014, color = NAVY }) {
  return (
    <RoundedBox args={[width, height, depth]} radius={0.006} position={[x, 0, z]}>
      <meshStandardMaterial color={color} roughness={0.5} metalness={0.25} />
    </RoundedBox>
  );
}

export default function Book(props) {
  const [ready, setReady] = useState(false);
  useEffect(() => { loadFonts().then(() => setReady(true)); }, []);
  return ready ? <Journal {...props} /> : null;
}

function Journal({ projects, page, setPage, onOpen }) {
  const root = useRef();
  const dragged = useRef(null);
  const ribbon = useRef();
  const ribbonMap = useMemo(ribbonTexture, []);
  const controls = useThree((s) => s.controls);

  const faces = useMemo(() => {
    const list = [coverTexture()];
    projects.forEach((p, i) => list.push(spread(p, i + 1, 0), spread(p, i + 1, 1)));
    list.push(coverTexture());
    return list;
  }, [projects]);
  const count = projects.length;
  const categories = useMemo(() => [...new Set(projects.map((p) => p.category))], [projects]);
  const tabs = useMemo(() => categories.map(tabTexture), [categories]);

  useFrame(({ clock }, d) => {
    const open = page > 0;
    const g = root.current.position;
    const r = root.current.rotation;
    // closed: turned so you can see the page edges
    r.y = MathUtils.damp(r.y, open ? 0 : -0.42, 4, d);
    r.z = MathUtils.damp(r.z, open ? 0 : 0.05, 4, d);
    g.x = MathUtils.damp(g.x, open ? 0 : -W * 0.55, 4, d);
    g.y = MathUtils.damp(g.y, open ? 0.66 : 0.66 + Math.sin(clock.elapsedTime) * 0.02, 4, d);
    g.z = MathUtils.damp(g.z, open ? -1.65 : -2.15, 4, d);
    if (ribbon.current) ribbon.current.rotation.z = Math.sin(clock.elapsedTime * 3) * 0.1;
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

  // open book: the stack moves from the right side to the left as you read
  const top = -(count * 0.001 + 0.004);
  const leftDepth = Math.max(0.012, (THICK * page) / count);
  const rightDepth = Math.max(0.012, THICK * (1 - page / count));
  const closedBack = -0.017 - THICK - 0.007;
  const spineDepth = -closedBack + 0.007;

  return (
    <group ref={root} position={[-W * 0.55, 0.66, -2.15]} scale={1.2}>
      {page === 0 ? (
        <>
          <Board x={W / 2} z={-0.01} />
          <Pages x={W / 2} top={-0.017} depth={THICK} />
          <Board x={W / 2} z={closedBack} />
          <Board x={-0.012} z={-spineDepth / 2} width={0.028} depth={spineDepth} />
          {[-0.14, 0.14].map((y) => (
            <mesh key={y} position={[-0.0265, y, -spineDepth / 2]}>
              <boxGeometry args={[0.003, 0.012, spineDepth - 0.012]} />
              <meshBasicMaterial color="#b2ff00" toneMapped={false} />
            </mesh>
          ))}
        </>
      ) : (
        <>
          <Pages x={W / 2} top={top} depth={rightDepth} />
          <Board x={W / 2} z={top - rightDepth - 0.007} />
          <Pages x={-W / 2} top={top} depth={leftDepth} />
          <Board x={-W / 2} z={top - leftDepth - 0.007} />
          <Board x={0} z={top - Math.max(leftDepth, rightDepth) - 0.012} width={0.05} />
        </>
      )}
      {Array.from({ length: count + 1 }, (_, i) => (
        <Leaf key={i} index={i} front={faces[i * 2]} back={faces[i * 2 + 1]} flipped={i < page} dragged={dragged} handlers={handlers(i)} />
      ))}
      {page === count && (
        <group ref={ribbon} position={[W - 0.07, H / 2 + 0.075, 0.035]}>
          <mesh position={[0, -0.06, 0]} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); turn(0); }}>
            <planeGeometry args={[0.075, 0.15]} />
            <meshBasicMaterial map={ribbonMap} transparent toneMapped={false} />
          </mesh>
        </group>
      )}
      {page > 0 && categories.map((c, i) => (
        <mesh key={c} position={[W + 0.1, H / 2 - 0.035 - i * 0.07, -0.01]} onClick={(e) => {
          e.stopPropagation();
          turn(projects.findIndex((p) => p.category === c) + 1);
        }}>
          <planeGeometry args={[0.165, 0.055]} />
          <meshBasicMaterial map={tabs[i]} transparent toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}