import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { AdditiveBlending, BackSide, CylinderGeometry, DoubleSide, NoColorSpace, RepeatWrapping, Shape } from "three";
import { canvasTexture, text } from "../lib/textures";

const LIME = "#d4ff1f";
const VIOLET = "#8f8cff";
const BLUE = "#25209a";
const WHITE = "#c3beee";
const DARK = "#14104c";
const NAVY = "#080621";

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

function Paint({ color, rough = 0.42 }) {
  return <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.06} roughness={rough} metalness={0.2} envMapIntensity={0.9} roughnessMap={grain()} bumpMap={grain()} bumpScale={0.5} side={DoubleSide} />;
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
        <extrudeGeometry args={[archShape(w, h, t), { depth: 0.25, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 6, curveSegments: 96 }]} />
        <Paint color={color} />
      </mesh>
      <mesh position={[0, 0, -0.03]}>
        <extrudeGeometry args={[archShape(w + 0.07, h + 0.035, 0.055), { depth: 0.31, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 4, curveSegments: 96 }]} />
        <Paint color="#6d66d6" rough={0.25} />
      </mesh>
      <mesh position={[0, 0, 0.172]}>
        <shapeGeometry args={[archShape(w - t * 2, h - t, 0.11), 96]} />
        <meshBasicMaterial color={LIME} transparent opacity={0.1} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      {[-1, 1].map((side) => (
        <Box key={side} position={[side * (w / 2 - t / 2), 0.06, 0.125]} size={[t + 0.1, 0.12, 0.38]} color={color} radius={0.015} />
      ))}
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

const at = (a, r, y = 0) => [Math.sin(a) * r, y, Math.cos(a) * r];

function Curve({ r, y, h, from = 0, length = Math.PI * 2, color, glass, glow }) {
  return (
    <mesh position={[0, y, 0]}>
      <cylinderGeometry args={[r, r, h, 96, 1, true, from, length]} />
      {glow ? <meshBasicMaterial color={color} side={DoubleSide} toneMapped={false} />
        : glass ? <meshStandardMaterial color={color} transparent opacity={0.25} roughness={0.05} side={DoubleSide} depthWrite={false} />
        : <Paint color={color} />}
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
  const tiles = useMemo(() => tiled(1024, 10, 10, (g) => {
    g.fillStyle = "#8984c4";
    g.fillRect(0, 0, 1024, 1024);
    speckle(g, 1024, 40000, 0.16);
    g.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      let x = Math.random() * 1024, y = Math.random() * 1024;
      g.strokeStyle = "rgba(230,228,255,0.18)";
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 6; k++) g.lineTo((x += Math.random() * 90 - 30), (y += Math.random() * 90 - 45));
      g.stroke();
    }
    g.strokeStyle = "#5a549c";
    g.lineWidth = 5;
    for (let p = 0; p <= 1024; p += 512) {
      g.strokeRect(p, -5, 0.1, 1034);
      g.strokeRect(-5, p, 1034, 0.1);
    }
  }), []);
  const panels = useMemo(() => tiled(512, 36, 4, (g) => {
    const shade = g.createLinearGradient(0, 0, 512, 0);
    shade.addColorStop(0, "#171254");
    shade.addColorStop(0.5, "#0f0b3c");
    shade.addColorStop(1, "#0a0730");
    g.fillStyle = shade;
    g.fillRect(0, 0, 512, 512);
    speckle(g, 512, 12000, 0.1);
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
      <color attach="background" args={[NAVY]} />
      <fog attach="fog" args={[NAVY, 6, 16]} />
      <mesh geometry={wall} position={[0, 3, 0]}>
        <meshBasicMaterial map={panels} side={BackSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[6, 128]} />
        <meshStandardMaterial map={tiles} roughness={0.22} metalness={0.35} envMapIntensity={1.2} />
      </mesh>
      <Shadow position={[0, 0.004, -2.2]} size={[2.2, 2.2]} />
      <Shadow position={[-1.02, 0.006, -1.75]} size={[1.2, 0.8]} />

      {/* studio reflections, generated in the scene (no download) */}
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
      <Ring radius={0.69} thick={0.008} position={[0, 0.05, -2.2]} />

      <Ring radius={0.86} thick={0.035} position={[0, 1.72, -2.3]} />
      <Ring radius={1.02} thick={0.05} color="#1c1880" position={[0, 1.76, -2.3]} />
      <Ring radius={0.6} thick={0.014} color={VIOLET} position={[0, 1.56, -2.3]} tilt={0.1} speed={0.5} />
      <Ring radius={0.68} thick={0.012} color={VIOLET} position={[0, 1.35, -2.3]} tilt={-0.09} speed={-0.35} />

      {/* three curved steps up to the gallery, all the way around */}
      {[[4.3, 0.1], [4.55, 0.2], [4.8, 0.3]].map(([r, y]) => (
        <group key={r}>
          <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[r, 5.98, 96]} />
            <Paint color="#2d2890" />
          </mesh>
          <Curve r={r} y={y - 0.05} h={0.1} color={DARK} />
          <Curve r={r - 0.005} y={y} h={0.012} color={VIOLET} glow />
        </group>
      ))}

      {/* front wall: the same three doorways mirrored left and right */}
      {[-1, 1].map((side) => (
        <group key={side}>
          {[[0.18, 0.7, 1.3, WHITE], [0.48, 1.1, 2.1, BLUE], [0.82, 1.25, 2.55, WHITE]].map(([offset, w, h, color]) => {
            const a = Math.PI + side * offset;
            return <Arch key={offset} position={at(a, 5.15, 0.3)} turn={a + Math.PI} w={w} h={h} color={color} inside="#0c0930" />;
          })}
          <Plant position={at(Math.PI + side * 0.65, 4.9, 0.3)} />
        </group>
      ))}

      {/* side and back doorways */}
      {[-0.5, -0.25, 0, 0.25, 0.5].map((k, i) => (
        <Arch key={k} position={at(k * Math.PI, 5.15, 0.3)} turn={k * Math.PI + Math.PI} w={i % 2 ? 0.9 : 1.25} h={i % 2 ? 1.8 : 2.4} color={i % 2 ? WHITE : BLUE} inside="#0c0930" />
      ))}

      {/* one upper gallery resting above the doorways */}
      <Curve r={5.25} y={3.1} h={0.35} color={WHITE} />
      <Curve r={5.22} y={2.91} h={0.025} color={LIME} glow />
      <Curve r={5.25} y={3.47} h={0.38} color={VIOLET} glass />
      {Array.from({ length: 48 }, (_, i) => (
        <mesh key={i} position={at((i / 48) * Math.PI * 2, 5.24, 3.47)}>
          <cylinderGeometry args={[0.014, 0.014, 0.4, 12]} />
          <meshStandardMaterial color="#d9d6ff" metalness={0.9} roughness={0.2} />
        </mesh>
      ))}
      <Curve r={5.21} y={3.28} h={0.04} color="#6d66d6" />
      <Curve r={5.25} y={3.67} h={0.025} color={VIOLET} glow />

      {/* name sign, built like the book stand: navy body with glowing lime rims */}
      <group position={[-1.02, 0.27, -1.75]} rotation={[0, 0.45, 0]}>
        <RoundedBox args={[0.76, 0.42, 0.14]} radius={0.065} smoothness={8}>
          <meshStandardMaterial color="#181466" roughness={0.3} metalness={0.25} />
        </RoundedBox>
        <mesh position={[0, 0, 0.0715]}>
          <planeGeometry args={[0.64, 0.35]} />
          <meshBasicMaterial map={name} toneMapped={false} />
        </mesh>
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