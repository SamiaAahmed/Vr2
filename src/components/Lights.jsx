import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, Color, DoubleSide } from "three";
import { canvasTexture } from "../lib/textures";

const IDLE = ["#8f8cff", "#ff4fa3", "#4fd8ff", "#d4ff1f"];
const MOODS = ["#ff4fa3", "#4fd8ff", "#d4ff1f", "#ffb347", "#b98cff"];

const fade = (stops, radial) => canvasTexture(256, 256, (g) => {
  const paint = radial ? g.createRadialGradient(128, 128, 0, 128, 128, 128) : g.createLinearGradient(0, 0, 0, 256);
  stops.forEach(([at, alpha]) => paint.addColorStop(at, `rgba(255,255,255,${alpha})`));
  g.fillStyle = paint;
  g.fillRect(0, 0, 256, 256);
});

const moodFor = (name = "") => MOODS[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % MOODS.length];

export default function Lights({ project }) {
  const beams = useRef([]);
  const lamps = useRef([]);
  const dust = useRef();
  const target = useMemo(() => new Color(), []);
  const beamMap = useMemo(() => fade([[0, 0.9], [1, 0]]), []);
  const poolMap = useMemo(() => fade([[0, 0.9], [1, 0]], true), []);
  const motes = useMemo(() => Float32Array.from({ length: 600 }, (_, i) => (i % 3 === 1 ? Math.random() * 3 : Math.random() * 9 - 4.5)), []);

  useFrame(({ clock }, d) => {
    const time = clock.elapsedTime;
    const ease = 1 - Math.exp(-2.5 * d);
    beams.current.forEach((beam, i) => {
      if (!beam) return;
      target.set(project ? moodFor(project.category) : IDLE[(i + Math.floor(time / 6)) % IDLE.length]);
      beam.children.forEach((part) => part.material.color.lerp(target, ease));
      beam.rotation.z = Math.sin(time * 0.4 + i) * 0.14;
      beam.children[0].material.opacity = 0.06 + Math.sin(time * 1.2 + i * 2) * 0.025;
    });
    lamps.current.forEach((lamp, i) => {
      if (!lamp) return;
      target.set(project ? moodFor(project.category) : IDLE[i]);
      lamp.color.lerp(target, ease);
    });
    dust.current.rotation.y += d * 0.03;
    dust.current.position.y = Math.sin(time * 0.3) * 0.08;
  });

  return (
    <>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        return (
          <group key={i} position={[Math.sin(a) * 4.2, 0, Math.cos(a) * 4.2]} rotation={[0, a, 0]}>
            <group ref={(el) => (beams.current[i] = el)} position={[0, 2.95, 0]}>
              <mesh position={[0, -1.4, 0]}>
                <cylinderGeometry args={[0.04, 0.6, 2.8, 32, 1, true]} />
                <meshBasicMaterial map={beamMap} transparent opacity={0.06} side={DoubleSide} blending={AdditiveBlending} depthWrite={false} />
              </mesh>
              <mesh position={[0, -2.63, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.7, 48]} />
                <meshBasicMaterial map={poolMap} transparent opacity={0.14} blending={AdditiveBlending} depthWrite={false} />
              </mesh>
            </group>
          </group>
        );
      })}
      <mesh position={[0, 1.75, -2.2]}>
        <cylinderGeometry args={[0.1, 0.7, 2.4, 48, 1, true]} />
        <meshBasicMaterial color="#cfd0ff" map={beamMap} transparent opacity={0.09} side={DoubleSide} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      {[[-3, 2, -2], [3, 2, -2], [-2, 2, 3], [2, 2, 3]].map((position, i) => (
        <pointLight key={i} ref={(el) => (lamps.current[i] = el)} position={position} color={IDLE[i]} intensity={1.1} distance={6} />
      ))}
      <points ref={dust}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[motes, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#e8e6ff" size={0.015} transparent opacity={0.7} depthWrite={false} />
      </points>
    </>
  );
}