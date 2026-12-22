import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useXR } from "@react-three/xr";
import { Vector3 } from "three";

const CENTER_Z = -0.6; // circle position: 60 cm in front of the start point
const RADIUS = 0.45;

export default function Zone({ inside, onChange }) {
  const session = useXR((s) => s.session);
  const state = useRef(true);
  const head = useRef(new Vector3());

  useFrame(({ camera }) => {
    let next = true; // on a normal screen the site is always open
    if (session) {
      camera.getWorldPosition(head.current);
      const distance = Math.hypot(head.current.x, head.current.z - CENTER_Z);
      // 10 cm margin so it doesn't flicker at the edge
      next = distance < (state.current ? RADIUS + 0.1 : RADIUS);
    }
    if (next !== state.current) {
      state.current = next;
      onChange(next);
    }
  });

  if (!session) return null;
  const color = inside ? "#d4ff1f" : "#ff4fa3";

  return (
    <group position={[0, 0.015, CENTER_Z]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh>
        <circleGeometry args={[RADIUS, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.2} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, 0.002]}>
        <ringGeometry args={[RADIUS - 0.03, RADIUS, 64]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    </group>
  );
}