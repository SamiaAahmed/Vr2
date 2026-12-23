import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Button } from "./Controls";
import { canvasTexture, text } from "../lib/textures";

const STEPS = [
  ["Open the journal", "Tap the cover, then drag a page to flip it."],
  ["See a project", "Tap a page for its overview and video. Use the buttons to enlarge or close."],
  ["Look around you", "Its screens appear in the arches. Tap one to bring it closer."],
  ["Stay in the circle", "Step out to see your real room. Step back in to return."]
];

const card = ([title, body], i) => canvasTexture(1024, 640, (g) => {
  g.fillStyle = "#181466";
  g.beginPath();
  g.roundRect(0, 0, 1024, 640, 56);
  g.fill();
  STEPS.forEach((_, n) => {
    g.fillStyle = n === i ? "#d4ff1f" : "#5a52e0";
    g.beginPath();
    g.roundRect(422 + n * 50, 560, n === i ? 36 : 20, 20, 10);
    g.fill();
  });
  g.textAlign = "center";
  text(g, title, 512, 300, 68, "#ffffff");
  text(g, body, 512, 400, 38, "#cfd0ff", 820);
});

export default function Instructions({ onStart }) {
  const [step, setStep] = useState(0);
  const root = useRef();
  const dot = useRef();
  const age = useRef(0);
  const maps = useMemo(() => STEPS.map(card), []);
  const last = step === STEPS.length - 1;

  useEffect(() => {
    age.current = 0;
    if (last) return;
    const timer = setTimeout(() => setStep(step + 1), 5000);
    return () => clearTimeout(timer);
  }, [step]);

  useFrame(({ clock }, d) => {
    age.current += d;
    const t = clock.elapsedTime;
    const enter = 1 - Math.pow(1 - Math.min(age.current * 2, 1), 3);
    root.current.position.set((1 - enter) * 0.12, 0.6 + Math.sin(t) * 0.008, -1.2);
    root.current.scale.setScalar(0.9 + enter * 0.1);
    const x = [Math.cos(t * 3) * 0.1, 0, Math.sin(t * 2) * 0.22, Math.cos(t * 2) * 0.06][step];
    const y = [0, 0, 0, Math.sin(t * 2) * 0.04][step];
    dot.current.position.set(x, 0.12 + y, 0.01);
    dot.current.scale.setScalar(step === 1 ? 1 + Math.abs(Math.sin(t * 4)) * 0.6 : 1);
  });

  return (
    <group ref={root}>
      <mesh>
        <planeGeometry args={[0.72, 0.45]} />
        <meshBasicMaterial map={maps[step]} transparent toneMapped={false} />
      </mesh>
      <mesh ref={dot}>
        <circleGeometry args={[0.028, 32]} />
        <meshBasicMaterial color="#d4ff1f" toneMapped={false} />
      </mesh>
      <Button text={last ? "Start" : "Next"} bg="#d4ff1f" color="#181466" position={[0.1, -0.275, 0]} onPress={() => (last ? onStart() : setStep(step + 1))} />
      <Button text="Skip" bg="#5a52e0" position={[-0.1, -0.275, 0]} onPress={onStart} />
    </group>
  );
}