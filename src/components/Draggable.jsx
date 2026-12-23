import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, Vector3 } from "three";

export default function Draggable({ position, scale = 1, big, bigPosition, hidden, onHidden, children }) {
  const ref = useRef();
  const drag = useRef(null);
  const target = useRef(null);
  const eye = useRef(new Vector3(0, 0.45, 0));
  const saved = useRef(null);
  const speed = useRef(0);
  const [home] = useState(position);
  const controls = useThree((s) => s.controls);

  useLayoutEffect(() => { ref.current.lookAt(eye.current); }, []);

  useEffect(() => {
    if (big) {
      saved.current = ref.current.position.clone();
      target.current = new Vector3(...bigPosition);
    } else if (saved.current) {
      target.current = saved.current;
      saved.current = null;
    }
  }, [big]);

  useFrame((_, delta) => {
    const g = ref.current;
    const d = Math.min(delta, 0.033);
    const size = hidden ? 0 : (big ? 1.5 : scale) * (drag.current ? 1.08 : 1);
    speed.current = (speed.current + (size - g.scale.x) * 220 * d) * Math.exp(-13 * d);
    g.scale.setScalar(Math.max(0, g.scale.x + speed.current * d));
    if (target.current) {
      const tilt = MathUtils.clamp((g.position.x - target.current.x) * 1.8, -0.22, 0.22);
      g.position.lerp(target.current, 1 - Math.exp(-14 * d));
      g.lookAt(eye.current);
      g.rotateZ(tilt);
      if (!drag.current && g.position.distanceTo(target.current) < 0.002) {
        g.lookAt(eye.current);
        target.current = null;
      }
    }
    if (hidden && g.scale.x < 0.03) onHidden();
  });

  const down = (e) => {
    e.stopPropagation();
    e.target.setPointerCapture(e.pointerId);
    const start = e.ray.at(e.distance, new Vector3());
    drag.current = { distance: e.distance, start, offset: ref.current.position.clone().sub(start), moving: false };
    if (controls) controls.enabled = false;
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    e.stopPropagation();
    const point = e.ray.at(d.distance, new Vector3());
    if (!d.moving && point.distanceTo(d.start) < 0.012) return;
    d.moving = true;
    eye.current.copy(e.ray.origin);
    target.current = point.add(d.offset);
  };
  const up = () => {
    drag.current = null;
    if (controls) controls.enabled = true;
  };

  return (
    <group ref={ref} position={home} scale={0.01} onPointerDown={down} onPointerMove={move} onPointerUp={up}>
      {children}
    </group>
  );
}