import { useRef } from "react";
import { useThree } from "@react-three/fiber";
import { Vector3 } from "three";

export default function Draggable({ position, children }) {
  const ref = useRef();
  const drag = useRef(null);
  const controls = useThree((s) => s.controls);

  const down = (e) => {
    e.stopPropagation();
    e.target.setPointerCapture(e.pointerId);
    drag.current = e.distance;
    if (controls) controls.enabled = false;
  };
  const move = (e) => {
    if (drag.current === null) return;
    e.stopPropagation();
    ref.current.position.copy(e.ray.at(drag.current, new Vector3()));
    ref.current.lookAt(e.ray.origin);
  };
  const up = () => {
    drag.current = null;
    if (controls) controls.enabled = true;
  };

  return (
    <group ref={ref} position={position} onUpdate={(g) => g.lookAt(0, 0.45, 0)} onPointerDown={down} onPointerMove={move} onPointerUp={up}>
      {children}
    </group>
  );
}