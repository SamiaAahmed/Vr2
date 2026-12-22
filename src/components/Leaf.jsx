import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BackSide, MathUtils, PlaneGeometry, RepeatWrapping } from "three";

export const W = 0.45;
export const H = 0.6;

export default function Leaf({ index, front, back, flipped, dragged, handlers }) {
  const t = useRef(0);
  const geometry = useMemo(() => new PlaneGeometry(W, H, 32, 1), []);
  const reverse = useMemo(() => {
    if (!back) return null;
    back.wrapS = RepeatWrapping;
    back.repeat.x = -1;
    return back;
  }, [back]);

  useFrame((_, d) => {
    const live = dragged.current;
    t.current = live && live.index === index ? live.t : MathUtils.damp(t.current, flipped ? 1 : 0, 6, d);
    const angle = t.current * Math.PI;
    const lift = MathUtils.lerp(-index, index, t.current) * 0.002;
    const p = geometry.attributes.position;
    for (let col = 0; col <= 32; col++) {
      const u = col / 32;
      const a = angle - Math.sin(angle) * 0.6 * u;
      for (const v of [col, col + 33]) p.setXYZ(v, u * W * Math.cos(a), p.getY(v), u * W * Math.sin(a) + lift);
    }
    p.needsUpdate = true;
    geometry.computeBoundingSphere();
  });

  return (
    <group {...handlers}>
      <mesh geometry={geometry}>
        <meshBasicMaterial map={front} toneMapped={false} />
      </mesh>
      <mesh geometry={geometry}>
        <meshBasicMaterial map={reverse} side={BackSide} toneMapped={false} />
      </mesh>
    </group>
  );
}