import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { BackSide, CylinderGeometry, DoubleSide, Shape } from "three";
import { canvasTexture, text } from "../lib/textures";

const LIME = "#d4ff1f";
const VIOLET = "#8f8cff";
const BLUE = "#25209a";
const WHITE = "#aaa6dc";
const NAVY = "#080621";

function Glow({ color }) {
  return <meshBasicMaterial color={color} toneMapped={false} />;
}

function Paint({ color, rough = 0.35 }) {
  return <meshStandardMaterial color={color} roughness={rough} metalness={0.15} side={DoubleSide} />;
}

function Ring({ radius, thick = 0.02, color = LIME, position, tilt = 0, speed = 0 }) {
  const ref = useRef();
  useFrame((_, d) => (ref.current.rotation.y += d * speed));
  return (
    <group ref={ref} position={position}>
      <mesh rotation={[Math.PI / 2 + tilt, 0, 0]}>
        <torusGeometry args={[radius, thick, 16, 128]} />
        <Glow color={color} />
      </mesh>
      <mesh rotation={[Math.PI / 2 + tilt, 0, 0]}>
        <torusGeometry args={[radius, thick * 2.6, 12, 128]} />
        <meshBasicMaterial color={color} transparent opacity={0.13} depthWrite={false} />
      </mesh>
    </group>
  );
}

function archShape(w, h, t) {
  const s = new Shape();
  const r = w / 2;
  const y = h - r;
  s.moveTo(-r, 0);
  s.lineTo(-r, y);
  s.absarc(0, y, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.lineTo(r - t, 0);
  s.lineTo(r - t, y);
  s.absarc(0, y, r - t, 0, Math.PI, false);
  s.lineTo(t - r, 0);
  return s;
}

function Arch({ position, turn = 0, w, h, color = BLUE, inside = "#3a32b0" }) {
  const t = w * 0.17;
  return (
    <group position={position} rotation={[0, turn, 0]}>
      <mesh>
        <extrudeGeometry args={[archShape(w, h, t), { depth: 0.25, bevelSize: 0.015, bevelThickness: 0.015, curveSegments: 48 }]} />
        <Paint color={color} />
      </mesh>
      <mesh position={[0, 0, 0.12]}>
        <extrudeGeometry args={[archShape(w - t * 2, h - t, 0.035), { depth: 0.04, bevelEnabled: false, curveSegments: 48 }]} />
        <Glow color={LIME} />
      </mesh>
      <mesh position={[0, (h - w / 2) / 2, 0]}>
        <planeGeometry args={[w - t * 2, h - w / 2]} />
        <meshBasicMaterial color={inside} />
      </mesh>
      <mesh position={[0, h - w / 2, 0]}>
        <circleGeometry args={[w / 2 - t, 48, 0, Math.PI]} />
        <meshBasicMaterial color={inside} />
      </mesh>
    </group>
  );
}

function Box({ position, size, color, turn = 0, radius = 0.05 }) {
  return (
    <RoundedBox args={size} radius={radius} smoothness={6} position={position} rotation={[0, turn, 0]}>
      <Paint color={color} rough={0.2} />
    </RoundedBox>
  );
}

function Stairs({ position, turn, width }) {
  return (
    <group position={position} rotation={[0, turn, 0]}>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} position={[0, 0.045 + i * 0.09, -i * 0.18]}>
          <Box position={[0, 0, 0]} size={[width, 0.09, 0.22]} color="#14104c" radius={0.01} />
          <mesh position={[0, 0.046, 0.11]}>
            <boxGeometry args={[width, 0.008, 0.008]} />
            <Glow color="#6a63d8" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Band({ radius, y, height, start, length, color }) {
  return (
    <mesh position={[0, y, 0]}>
      <cylinderGeometry args={[radius, radius, height, 64, 1, true, start, length]} />
      <Paint color={color} />
    </mesh>
  );
}

function Sparks({ position, color, turn = 0 }) {
  return (
    <group position={position} rotation={[0, 0, turn]}>
      {[-0.7, 0, 0.7].map((a) => (
        <mesh key={a} position={[-Math.sin(a) * 0.055, Math.cos(a) * 0.055, 0]} rotation={[0, 0, a]}>
          <capsuleGeometry args={[0.006, 0.04, 4, 8]} />
          <Glow color={color} />
        </mesh>
      ))}
    </group>
  );
}

export default function Room() {
  const band = useRef();
  const wall = useMemo(() => new CylinderGeometry(6, 6, 6, 72, 1, true), []);
  const words = useMemo(() => canvasTexture(4096, 128, (g) => {
    g.fillStyle = "#1a1672";
    g.fillRect(0, 0, 4096, 128);
    const list = [["Game", "#fff"], ["Development", LIME], ["UX/UI", "#fff"], ["Branding", LIME], ["Photography", "#fff"]];
    [0, 2048].forEach((offset) => {
      let x = offset + 20;
      list.forEach(([word, color]) => {
        text(g, word, x, 84, 56, color);
        x += g.measureText(word).width + 40;
        text(g, "*", x, 90, 60, "#ff4fa3");
        x += 60;
      });
    });
  }), []);
  const name = useMemo(() => canvasTexture(1024, 720, (g) => {
    g.fillStyle = "#121030";
    g.fillRect(0, 0, 1024, 720);
    text(g, "Samia", 210, 230, 160, "#fff");
    text(g, "Ahmed", 210, 400, 160, "#fff");
    g.fillStyle = LIME;
    g.fillRect(320, 445, 380, 14);
    g.textAlign = "center";
    text(g, "UX/UI Designer", 510, 570, 64, "#fff");
    text(g, "Frontend Developer", 510, 650, 64, "#fff");
  }), []);
  useFrame((_, d) => (band.current.rotation.y += d * 0.25));

  return (
    <>
      <color attach="background" args={[NAVY]} />
      <fog attach="fog" args={[NAVY, 6, 16]} />
      <mesh geometry={wall} position={[0, 3, 0]}>
        <meshBasicMaterial color="#0c0930" side={BackSide} />
      </mesh>
      <lineSegments position={[0, 3, 0]}>
        <edgesGeometry args={[wall]} />
        <lineBasicMaterial color="#1f1a5e" />
      </lineSegments>
      {[0.9, 1.7, 2.5, 3.3].map((y) => <Ring key={y} radius={5.97} thick={0.006} color="#1f1a5e" position={[0, y, 0]} />)}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[6, 72]} />
        <meshStandardMaterial color="#8c88c8" roughness={0.3} metalness={0.25} />
      </mesh>
      <gridHelper args={[12, 36, "#b9d86a", "#b9d86a"]} position={[0, 0.002, 0]} material-transparent material-opacity={0.25} />
      {[[-1.35, -1.9], [1.55, -2]].map(([x, z]) => (
        <mesh key={x} position={[x, 0.008, z]}>
          <cylinderGeometry args={[0.7, 0.7, 0.012, 64]} />
          <Paint color="#2d2890" rough={0.1} />
        </mesh>
      ))}

      <mesh ref={band} position={[0, 0.12, -2.2]}>
        <cylinderGeometry args={[0.68, 0.68, 0.14, 96]} />
        <meshBasicMaterial attach="material-0" map={words} toneMapped={false} />
        <meshBasicMaterial attach="material-1" color="#181466" />
        <meshBasicMaterial attach="material-2" color="#181466" />
      </mesh>
      <Ring radius={0.69} thick={0.008} position={[0, 0.19, -2.2]} />
      <Ring radius={0.54} thick={0.014} position={[0, 0.195, -2.2]} />
      <Ring radius={0.69} thick={0.008} position={[0, 0.05, -2.2]} />

      <Ring radius={0.86} thick={0.035} position={[0, 1.72, -2.3]} />
      <Ring radius={1.02} thick={0.05} color="#1c1880" position={[0, 1.76, -2.3]} />
      <Ring radius={0.6} thick={0.014} color={VIOLET} position={[0, 1.56, -2.3]} tilt={0.1} speed={0.5} />
      <Ring radius={0.68} thick={0.012} color={VIOLET} position={[0, 1.35, -2.3]} tilt={-0.09} speed={-0.35} />

      <Arch position={[1.4, 0.45, -5]} turn={-0.2} w={0.75} h={1.25} />
      <Arch position={[-2, 0.45, -5]} turn={0.3} w={0.55} h={0.8} />
      <Arch position={[-1.05, 0.45, -5.3]} w={0.6} h={1.1} color={WHITE} inside="#14104a" />
      <Arch position={[2.15, 0.2, -4.6]} turn={-0.4} w={0.8} h={2} inside="#0c0930" />
      <Arch position={[-2.9, 0, -3.7]} turn={0.55} w={1.25} h={2.15} color={WHITE} inside="#0c0930" />
      <Arch position={[-3.5, 0, -3.2]} turn={0.8} w={1.5} h={2.7} inside="#0c0930" />
      <Stairs position={[-1.7, 0, -4]} turn={0.3} width={1.7} />
      <Stairs position={[1.6, 0, -4]} turn={-0.3} width={1.2} />

      <Band radius={4} y={1.85} height={0.4} start={1.9} length={0.82} color={WHITE} />
      <Band radius={3.97} y={1.6} height={0.1} start={1.9} length={0.84} color={BLUE} />
      <Band radius={3.9} y={0.2} height={0.18} start={1.9} length={0.75} color={WHITE} />
      <Box position={[2.6, 0.8, -3.1]} size={[0.9, 1.3, 0.4]} color={WHITE} turn={-0.6} radius={0.04} />
      <Box position={[1.55, 0.12, -2.45]} size={[0.6, 0.2, 0.3]} color="#0e0b36" turn={-0.3} />
      <Box position={[1.75, 0.2, -2]} size={[0.5, 0.4, 0.3]} color="#0e0b36" turn={-0.6} />
      <Box position={[-2.3, 0.22, -2.9]} size={[0.8, 0.44, 0.4]} color={WHITE} turn={0.6} />

      <group position={[-2.3, 0.62, -2.9]}>
        {[-1, -0.5, 0, 0.5, 1].map((a) => (
          <mesh key={a} position={[Math.sin(a) * 0.16, Math.cos(a) * 0.16, 0]} rotation={[0, 0, -a]} scale={[0.4, 1, 0.15]}>
            <sphereGeometry args={[0.16, 24, 16]} />
            <Paint color="#14104a" />
          </mesh>
        ))}
      </group>
      <Sparks position={[-0.62, 0.9, -2.3]} color="#ff4fa3" turn={0.5} />

      <group position={[-1.02, 0.24, -1.75]} rotation={[0, 0.45, 0]}>
        <RoundedBox args={[0.72, 0.48, 0.14]} radius={0.06} smoothness={6}>
          <Paint color={BLUE} rough={0.15} />
        </RoundedBox>
        <RoundedBox args={[0.045, 0.42, 0.02]} radius={0.009} position={[-0.3, 0, 0.07]}>
          <Glow color={LIME} />
        </RoundedBox>
        <mesh position={[0.03, 0, 0.072]}>
          <planeGeometry args={[0.58, 0.41]} />
          <meshBasicMaterial map={name} toneMapped={false} />
        </mesh>
        <Sparks position={[0.22, 0.09, 0.08]} color={LIME} turn={-0.9} />
        <Sparks position={[-0.2, -0.02, 0.08]} color={LIME} turn={1.4} />
      </group>
    </>
  );
}