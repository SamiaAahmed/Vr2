import { useMemo, useRef, useState } from "react";
import { useThree } from "@react-three/fiber";
import { useXR } from "@react-three/xr";
import { MathUtils, Plane, Quaternion, Vector3 } from "three";
import Draggable from "./Draggable";
import { canvasTexture } from "../lib/textures";
import { getVolume, setVolume, startAudio } from "../lib/audio";

export const label = (value, bg = "#181466", color = "#ffffff") => canvasTexture(384, 128, (g) => {
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(0, 0, 384, 128, 64);
  g.fill();
  g.fillStyle = color;
  g.textAlign = "center";
  g.font = "700 52px system-ui";
  g.fillText(value, 192, 82, 340);
});

export function Button({ text, bg, color, position, width = 0.18, onPress }) {
  const map = useMemo(() => label(text, bg, color), [text, bg, color]);
  return (
    <mesh position={position} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onPress(); }}>
      <planeGeometry args={[width, width / 3]} />
      <meshBasicMaterial map={map} transparent toneMapped={false} />
    </mesh>
  );
}

function SoundBar() {
  const root = useRef();
  const dragging = useRef(false);
  const last = useRef(getVolume() || 0.7);
  const [value, setValue] = useState(getVolume());
  const controls = useThree((s) => s.controls);

  const change = (next) => {
    startAudio();
    setValue(next);
    setVolume(next);
  };

  const slide = (e) => {
    const normal = new Vector3(0, 0, 1).applyQuaternion(root.current.getWorldQuaternion(new Quaternion()));
    const plane = new Plane().setFromNormalAndCoplanarPoint(normal, root.current.getWorldPosition(new Vector3()));
    const point = e.ray.intersectPlane(plane, new Vector3());
    if (point) change(MathUtils.clamp((root.current.worldToLocal(point).x + 0.1) / 0.36, 0, 1));
  };

  const mute = () => {
    if (value) last.current = value;
    change(value ? 0 : last.current);
  };

  const release = () => {
    dragging.current = false;
    if (controls) controls.enabled = true;
  };

  return (
    <Draggable position={[0.48, 0.32, -1.2]}>
      <group ref={root}>
        <mesh>
          <planeGeometry args={[0.66, 0.15]} />
          <meshBasicMaterial color="#181466" />
        </mesh>
        <Button text={value ? "Mute" : "Unmute"} bg="#ff3d9a" position={[-0.225, 0, 0.004]} width={0.15} onPress={mute} />
        <mesh position={[0.08, 0, 0.003]}>
          <planeGeometry args={[0.36, 0.014]} />
          <meshBasicMaterial color="#5a52e0" />
        </mesh>
        <mesh position={[-0.1 + value * 0.18, 0, 0.004]} scale={[Math.max(value, 0.001), 1, 1]}>
          <planeGeometry args={[0.36, 0.014]} />
          <meshBasicMaterial color="#d4ff1f" toneMapped={false} />
        </mesh>
        <mesh position={[-0.1 + value * 0.36, 0, 0.007]}>
          <circleGeometry args={[0.027, 32]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
        <mesh
          position={[0.08, 0, 0.01]}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.target.setPointerCapture(e.pointerId);
            dragging.current = true;
            if (controls) controls.enabled = false;
            slide(e);
          }}
          onPointerMove={(e) => { if (dragging.current) { e.stopPropagation(); slide(e); } }}
          onPointerUp={release}
        >
          <planeGeometry args={[0.42, 0.09]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </Draggable>
  );
}

export default function Controls({ onExit }) {
  const session = useXR((s) => s.session);
  const [open, setOpen] = useState(false);

  if (!session) return null;

  return (
    <>
      <Button text="♫ Music" bg="#d4ff1f" color="#181466" width={0.42} position={[0.48, 0.14, -1.2]} onPress={() => { startAudio(); setOpen((v) => !v); }} />
      <Button text="Exit VR" bg="#ff3d9a" width={0.28} position={[0.48, 0.01, -1.2]} onPress={onExit} />
      {open && <SoundBar />}
    </>
  );
}