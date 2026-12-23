import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useXR } from "@react-three/xr";
import { Vector3 } from "three";

const RADIUS = 0.5;

export default function Zone({ inside, onChange }) {
  const session = useXR((s) => s.session);
  const state = useRef(true);
  const head = useRef(new Vector3());

  useFrame(({ camera }) => {
    let next = true;
    if (session) {
      camera.getWorldPosition(head.current);
      next = Math.hypot(head.current.x, head.current.z) < (state.current ? RADIUS + 0.1 : RADIUS);
    }
    if (next !== state.current) {
      state.current = next;
      onChange(next);
    }
  });

  if (!session) return null;

  return (
    <mesh position={[0, inside ? 0.015 : -0.69, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[RADIUS - 0.035, RADIUS, 96]} />
      <meshBasicMaterial color={inside ? "#d4ff1f" : "#ff4fa3"} toneMapped={false} />
    </mesh>
  );
}