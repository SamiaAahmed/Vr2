import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox, useTexture } from "@react-three/drei";
import { MathUtils, Plane, SRGBColorSpace, Vector3 } from "three";
import Leaf, { W, H } from "./Leaf";
import { card } from "../lib/textures";
import { flipSound, popSound } from "../lib/audio";

const colors = ["#a8e063", "#ffd84d", "#ff7ab6", "#5ee0d0", "#c59bff", "#ffa45c"];

export default function Book({ projects, page, setPage, onSelect }) {
  const root = useRef();
  const dragged = useRef(null);
  const controls = useThree((s) => s.controls);
  const cover = useTexture("/cover.jpg");
  cover.colorSpace = SRGBColorSpace;

  const faces = useMemo(() => [cover, ...projects.map((p) => card(768, 1024, "#f6f1e6", "#1b1b3a", p.title, p.description, p.image_url))], [cover, projects]);
  const blank = useMemo(() => card(768, 1024, "#f6f1e6", "#1b1b3a", "", ""), []);
  const leaves = Math.ceil(faces.length / 2);
  const categories = [...new Set(projects.map((p) => p.category))];
  const tabs = useMemo(() => categories.map((c, i) => card(384, 128, colors[i % 6], "#1b1b3a", c, "")), [projects]);

  useFrame(({ clock }, d) => {
    const open = page > 0;
    const g = root.current.position;
    const r = root.current.rotation;
    r.y = MathUtils.damp(r.y, open ? 0 : 0.28, 4, d);
    r.z = MathUtils.damp(r.z, open ? 0 : 0.1, 4, d);
    g.x = MathUtils.damp(g.x, open ? 0 : -W * 0.55, 4, d);
    g.y = MathUtils.damp(g.y, open ? 0.66 : 0.66 + Math.sin(clock.elapsedTime) * 0.02, 4, d);
    g.z = MathUtils.damp(g.z, open ? -1.65 : -2.15, 4, d);
  });

  const turn = (next) => {
    const value = MathUtils.clamp(next, 0, leaves);
    if (value !== page) flipSound();
    setPage(value);
  };

  const localX = (e) => {
    const normal = new Vector3(0, 0, 1);
    const plane = new Plane().setFromNormalAndCoplanarPoint(normal, root.current.getWorldPosition(new Vector3()));
    const point = e.ray.intersectPlane(plane, new Vector3());
    return point ? root.current.worldToLocal(point).x : 0;
  };

  const handlers = (index) => ({
    onPointerDown: (e) => {
      e.stopPropagation();
      e.target.setPointerCapture(e.pointerId);
      if (controls) controls.enabled = false;
      const right = index >= page;
      dragged.current = { index, right, start: localX(e), t: right ? 0 : 1, moved: 0 };
    },
    onPointerMove: (e) => {
      const d = dragged.current;
      if (!d) return;
      const dx = localX(e) - d.start;
      d.moved = Math.max(d.moved, Math.abs(dx));
      d.t = MathUtils.clamp(d.right ? -dx / W : 1 - dx / W, 0, 1);
    },
    onPointerUp: () => {
      const d = dragged.current;
      if (!d) return;
      dragged.current = null;
      if (controls) controls.enabled = true;
      if (d.moved < 0.03) {
        const face = d.right ? d.index * 2 : d.index * 2 + 1;
        if (face === 0) return turn(1);
        const chosen = projects[face - 1];
        if (chosen) {
          popSound();
          onSelect(chosen);
        }
        return;
      }
      if (d.right && d.t > 0.3) turn(d.index + 1);
      if (!d.right && d.t < 0.7) turn(d.index);
    }
  });

  return (
    <group ref={root} position={[-W * 0.55, 0.66, -2.15]} scale={1.2}>
      <RoundedBox args={[W + 0.02, H + 0.03, 0.035]} radius={0.012} position={[W / 2, 0, -0.045]}>
        <meshStandardMaterial color="#1f4f99" roughness={0.6} />
      </RoundedBox>
      {page > 0 && (
        <RoundedBox args={[W + 0.02, H + 0.03, 0.02]} radius={0.008} position={[-W / 2, 0, -0.04]}>
          <meshStandardMaterial color="#1f4f99" roughness={0.6} />
        </RoundedBox>
      )}
      {page === 0 && (
        <mesh position={[W * 0.86, 0, 0.012]}>
          <boxGeometry args={[0.022, H + 0.04, 0.008]} />
          <meshStandardMaterial color="#14306b" />
        </mesh>
      )}
      {Array.from({ length: leaves }, (_, i) => (
        <Leaf key={i} index={i} front={faces[i * 2]} back={faces[i * 2 + 1] || blank} flipped={i < page} dragged={dragged} handlers={handlers(i)} />
      ))}
      {page > 0 && ["Close", ...categories].map((c, i) => (
        <mesh key={c} position={[W + 0.08, H / 2 - 0.06 - i * 0.085, -0.02]} onClick={(e) => {
          e.stopPropagation();
          turn(i === 0 ? 0 : Math.floor((projects.findIndex((p) => p.category === c)) / 2) + 1);
        }}>
          <planeGeometry args={[0.16, 0.065]} />
          <meshBasicMaterial map={i === 0 ? undefined : tabs[i - 1]} color={i === 0 ? "#ff4fa3" : "#ffffff"} />
        </mesh>
      ))}
    </group>
  );
}