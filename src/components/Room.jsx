import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { AdditiveBlending, BackSide, Color, CylinderGeometry, DoubleSide, NoColorSpace, RepeatWrapping, Shape } from "three";
import Halo from "./Halo";
import { SPOTS } from "./Gallery";
import { canvasTexture, text } from "../lib/textures";

const LIME = "#d4ff1f";
const VIOLET = "#8f8cff";
const BLUE = "#25209a";
const WHITE = "#c3beee";
const DARK = "#14104c";
const NAVY = "#080621";

const dim = (color, amount = 0.3) => new Color(color).multiplyScalar(amount);

function Glow({ color }) {
  return <meshBasicMaterial color={color} toneMapped={false} />;
}

const tiled = (size, x, y, draw) => {
  const t = canvasTexture(size, size, draw);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(x, y);
  return t;
};

const speckle = (g, size, count, alpha) => {
  for (let i = 0; i < count; i++) {
    g.fillStyle = `rgba(${i % 2 ? "255,255,255" : "0,0,40"},${Math.random() * alpha})`;
    g.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
};

let grainMap;
function grain() {
  if (grainMap) return grainMap;
  grainMap = tiled(512, 3, 3, (g) => {
    g.fillStyle = "#e8e8e8";
    g.fillRect(0, 0, 512, 512);
    speckle(g, 512, 26000, 0.35);
  });
  grainMap.colorSpace = NoColorSpace;
  return grainMap;
}

const plasterMaps = {};
function plaster([x, y]) {
  const key = `${x}-${y}`;
  if (!plasterMaps[key]) plasterMaps[key] = tiled(512, x, y, (g) => {
    g.fillStyle = "#f2f2f2";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = i % 2 ? "rgba(255,255,255,0.35)" : "rgba(60,50,130,0.12)";
      g.beginPath();
      g.ellipse(Math.random() * 512, Math.random() * 512, 6 + Math.random() * 26, 3 + Math.random() * 10, Math.random() * 3, 0, Math.PI * 2);
      g.fill();
    }
    speckle(g, 512, 9000, 0.5);
  });
  return plasterMaps[key];
}

function Paint({ color, rough = 0.42, repeat = [2, 2] }) {
  return <meshStandardMaterial map={plaster(repeat)} color={dim(color)} emissive={dim(color)} emissiveIntensity={0.06} roughness={rough} metalness={0.2} envMapIntensity={0.18} roughnessMap={grain()} bumpMap={grain()} bumpScale={1} side={DoubleSide} />;
}

function Shadow({ position, size }) {
  const map = useMemo(() => canvasTexture(256, 256, (g) => {
    const fade = g.createRadialGradient(128, 128, 20, 128, 128, 128);
    fade.addColorStop(0, "rgba(5,3,30,0.75)");
    fade.addColorStop(1, "rgba(5,3,30,0)");
    g.fillStyle = fade;
    g.fillRect(0, 0, 256, 256);
  }), []);
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={map} transparent depthWrite={false} />
    </mesh>
  );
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
        <meshBasicMaterial color={color} transparent opacity={0.22} depthWrite={false} />
      </mesh>
      {color === LIME && (
        <mesh rotation={[Math.PI / 2 + tilt, 0, 0]}>
          <torusGeometry args={[radius, thick * 5, 12, 128]} />
          <meshBasicMaterial color={color} transparent opacity={0.08} blending={AdditiveBlending} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

function archShape(w, h, t, rise) {
  const s = new Shape();
  const r = w / 2;
  const y = h - rise;
  s.moveTo(-r, 0);
  s.lineTo(-r, y);
  s.absellipse(0, y, r, rise, Math.PI, 0, true);
  s.lineTo(r, 0);
  if (t) {
    s.lineTo(r - t, 0);
    s.lineTo(r - t, y);
    s.absellipse(0, y, r - t, rise - t, 0, Math.PI, false);
    s.lineTo(t - r, 0);
  }
  return s;
}

function Arch({ position, turn = 0, w, h, t = w * 0.17, rise = w / 2, color = BLUE, inside = "#3a32b0" }) {
  const iw = w - t * 2;
  const ih = h - t;
  const ir = rise - t;
  return (
    <group position={position} rotation={[0, turn, 0]}>
      <mesh>
        <extrudeGeometry args={[archShape(w, h, t, rise), { depth: 0.25, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 6, curveSegments: 96 }]} />
        <Paint color={color} rough={0.7} />
      </mesh>
      <mesh position={[0, 0, -0.03]}>
        <extrudeGeometry args={[archShape(w + 0.07, h + 0.035, 0.055, rise + 0.035), { depth: 0.31, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 4, curveSegments: 96 }]} />
        <Paint color="#6d66d6" rough={0.55} />
      </mesh>
      <mesh position={[0, 0, 0.176]}>
        <shapeGeometry args={[archShape(iw + 0.16, ih + 0.08, 0.09, ir + 0.08), 96]} />
        <meshBasicMaterial color={LIME} transparent opacity={0.1} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {[-1, 1].map((side) => (
        <Box key={side} position={[side * (w / 2 - t / 2), 0.06, 0.125]} size={[t + 0.1, 0.12, 0.38]} color={color} radius={0.015} />
      ))}
      <mesh position={[0, 0, 0.12]}>
        <extrudeGeometry args={[archShape(iw, ih, 0.028, ir), { depth: 0.04, bevelEnabled: false, curveSegments: 96 }]} />
        <Glow color={dim(LIME, 0.6)} />
      </mesh>
      <mesh>
        <shapeGeometry args={[archShape(iw, ih, 0, ir), 96]} />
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

const at = (a, r, y = 0) => [Math.sin(a) * r, y, Math.cos(a) * r];

function Curve({ r, y, h, from = 0, length = Math.PI * 2, color, glass, glow }) {
  return (
    <mesh position={[0, y, 0]}>
      <cylinderGeometry args={[r, r, h, 96, 1, true, from, length]} />
      {glow ? <meshBasicMaterial color={color === LIME ? color : dim(color)} side={DoubleSide} toneMapped={false} />
        : glass ? <meshStandardMaterial color={color} transparent opacity={0.25} roughness={0.05} side={DoubleSide} depthWrite={false} />
        : <Paint color={color} repeat={[48, 1]} />}
    </mesh>
  );
}

function Plant({ position, size = 1 }) {
  return (
    <group position={position} scale={size}>
      <Box position={[0, 0.14, 0]} size={[0.34, 0.28, 0.3]} color={WHITE} />
      {[-1.1, -0.7, -0.35, 0, 0.35, 0.7, 1.1].map((a, i) => (
        <group key={a} position={[0, 0.28, 0]} rotation={[0, (i % 3) * 0.5, a]}>
          <mesh position={[0, 0.2, 0]} scale={[0.32, 1, 0.08]}>
            <sphereGeometry args={[0.2, 16, 12]} />
            <Paint color={i % 2 ? "#2f7a8c" : "#1d5470"} />
          </mesh>
        </group>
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
  const floor = useMemo(() => canvasTexture(1024, 1024, (g) => {
    const glow = g.createRadialGradient(512, 512, 0, 512, 512, 512);
    glow.addColorStop(0, "#221d63");
    glow.addColorStop(1, "#090728");
    g.fillStyle = glow;
    g.fillRect(0, 0, 1024, 1024);
    g.strokeStyle = "rgba(143,140,255,0.16)";
    g.lineWidth = 2;
    for (let radius = 130; radius < 512; radius += 95) {
      g.beginPath();
      g.arc(512, 512, radius, 0, Math.PI * 2);
      g.stroke();
    }
  }), []);
  const panels = useMemo(() => tiled(512, 36, 4, (g) => {
    const shade = g.createLinearGradient(0, 0, 512, 0);
    shade.addColorStop(0, "#171254");
    shade.addColorStop(0.5, "#0f0b3c");
    shade.addColorStop(1, "#0a0730");
    g.fillStyle = shade;
    g.fillRect(0, 0, 512, 512);
    for (let x = 18; x < 512; x += 62) {
      const flute = g.createLinearGradient(x, 0, x + 62, 0);
      flute.addColorStop(0, "rgba(0,0,0,0.45)");
      flute.addColorStop(0.45, "rgba(150,140,255,0.22)");
      flute.addColorStop(1, "rgba(0,0,0,0.4)");
      g.fillStyle = flute;
      g.fillRect(x, 8, 62, 504);
    }
    speckle(g, 512, 16000, 0.22);
    g.fillStyle = "#050320";
    g.fillRect(0, 0, 14, 512);
    g.fillRect(0, 0, 512, 8);
    g.fillStyle = "#2c2580";
    g.fillRect(14, 0, 4, 512);
  }), []);
  const name = useMemo(() => canvasTexture(1024, 560, (g) => {
    g.fillStyle = "#1a1672";
    g.fillRect(0, 0, 1024, 560);
    g.textAlign = "center";
    text(g, "Samia Ahmed", 512, 230, 130, "#fff");
    text(g, "UX/UI Designer", 512, 370, 70, LIME);
    text(g, "Frontend Developer", 512, 470, 70, "#fff");
    text(g, "*", 110, 390, 90, "#ff4fa3");
    text(g, "*", 914, 390, 90, "#ff4fa3");
  }), []);
  useFrame((_, d) => (band.current.rotation.y += d * 0.25));

  return (
    <>
      <mesh geometry={wall} position={[0, 3, 0]}>
        <meshBasicMaterial map={panels} color="#4a4a58" side={BackSide} />
      </mesh>
      <mesh position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[6, 72]} />
        <meshBasicMaterial color={NAVY} fog={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[6, 128]} />
        <meshStandardMaterial map={floor} roughness={0.35} metalness={0.3} envMapIntensity={0.4} />
      </mesh>
      <Shadow position={[0, 0.004, -2.2]} size={[2.2, 2.2]} />
      <Shadow position={[-1.18, 0.006, -1.7]} size={[1.2, 0.8]} />

      <Environment resolution={256} frames={1}>
        <Lightformer position={[0, 5, -2]} rotation={[Math.PI / 2, 0, 0]} scale={[6, 6, 1]} intensity={1.2} color="#cfd0ff" />
        <Lightformer position={[-5, 2, -2]} rotation={[0, Math.PI / 2, 0]} scale={[5, 1, 1]} intensity={2} color="#6f66ff" />
        <Lightformer position={[5, 2, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[5, 1, 1]} intensity={1.6} color={LIME} />
        <Lightformer position={[0, 2, 5]} rotation={[0, Math.PI, 0]} scale={[8, 3, 1]} intensity={0.6} />
      </Environment>
      <pointLight position={[-2.6, 2.6, -3]} color="#b9b4ff" intensity={4} distance={5} />
      <pointLight position={[2.6, 2.6, -3]} color="#8f86ff" intensity={4} distance={5} />
      <mesh ref={band} position={[0, 0.12, -2.2]}>
        <cylinderGeometry args={[0.68, 0.68, 0.14, 96]} />
        <meshBasicMaterial attach="material-0" map={words} toneMapped={false} />
        <meshBasicMaterial attach="material-1" color="#181466" />
        <meshBasicMaterial attach="material-2" color="#181466" />
      </mesh>
      <Ring radius={0.69} thick={0.008} position={[0, 0.19, -2.2]} />
      <Ring radius={0.54} thick={0.014} position={[0, 0.195, -2.2]} />

      <Ring radius={0.86} thick={0.035} position={[0, 1.72, -2.3]} />
      <Ring radius={1.02} thick={0.05} color="#1c1880" position={[0, 1.76, -2.3]} />
      <Ring radius={0.6} thick={0.014} color={VIOLET} position={[0, 1.56, -2.3]} tilt={0.1} speed={0.5} />
      <Ring radius={0.68} thick={0.012} color={VIOLET} position={[0, 1.35, -2.3]} tilt={-0.09} speed={-0.35} />

      {[[4.3, 0.1], [4.55, 0.2], [4.8, 0.3]].map(([r, y]) => (
        <group key={r}>
          <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[r, 5.98, 96]} />
            <Paint color="#3a34a8" repeat={[14, 14]} />
          </mesh>
          <Curve r={r} y={y - 0.05} h={0.1} color={DARK} />
          <Curve r={r - 0.005} y={y} h={0.012} color={VIOLET} glow />
        </group>
      ))}

      {SPOTS.map((a, i) => (
        <Arch key={a} position={at(a, 5.15, 0.3)} turn={a + Math.PI} w={2.4} h={1.6} t={0.2} rise={0.75} color={i % 4 < 2 ? BLUE : WHITE} inside="#0c0930" />
      ))}
      <Arch position={at(Math.PI, 5.15, 0.3)} turn={0} w={1.1} h={2.1} color={WHITE} inside="#0c0930" />
      {[-1, 1].map((side) => (
        <Plant key={side} position={at(Math.PI + side * 1.09, 4.9, 0.3)} />
      ))}

      <pointLight position={[-1.18, 0.3, -1.45]} color={LIME} intensity={0.7} distance={1.6} />
      <pointLight position={[0, 0.35, -1.45]} color={LIME} intensity={0.8} distance={1.8} />

      <Curve r={5.25} y={3.1} h={0.35} color={WHITE} />
      <Curve r={5.22} y={2.91} h={0.025} color={LIME} glow />
      <mesh position={[0, 2.91, 0]}>
        <cylinderGeometry args={[5.2, 5.2, 0.16, 96, 1, true]} />
        <meshBasicMaterial color={LIME} transparent opacity={0.14} side={DoubleSide} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      <Curve r={5.25} y={3.47} h={0.38} color={VIOLET} glass />
      {Array.from({ length: 48 }, (_, i) => (
        <mesh key={i} position={at((i / 48) * Math.PI * 2, 5.24, 3.47)}>
          <cylinderGeometry args={[0.014, 0.014, 0.4, 12]} />
          <meshStandardMaterial color="#d9d6ff" metalness={0.9} roughness={0.2} />
        </mesh>
      ))}
      <Curve r={5.21} y={3.28} h={0.04} color="#6d66d6" />
      <Curve r={5.25} y={3.67} h={0.025} color={VIOLET} glow />

      <group position={[-1.18, 0.27, -1.7]} rotation={[0, 0.55, 0]}>
        <RoundedBox args={[0.76, 0.42, 0.14]} radius={0.065} smoothness={8}>
          <meshStandardMaterial color="#181466" roughness={0.45} metalness={0.25} />
        </RoundedBox>
        <mesh position={[0, 0, 0.0715]}>
          <planeGeometry args={[0.64, 0.35]} />
          <meshBasicMaterial map={name} toneMapped={false} />
        </mesh>
        {[-0.195, 0.195].map((y) => (
          <Halo key={y} width={0.86} height={0.13} position={[0, y, 0.08]} />
        ))}
        {[-1, 1].map((side) => (
          <group key={side} position={[0, side * 0.195, 0.072]} rotation={[0, 0, Math.PI / 2]}>
            <mesh>
              <capsuleGeometry args={[0.009, 0.62, 8, 16]} />
              <Glow color={LIME} />
            </mesh>
            <mesh>
              <capsuleGeometry args={[0.022, 0.62, 8, 16]} />
              <meshBasicMaterial color={LIME} transparent opacity={0.13} depthWrite={false} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
}