import { Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useProgress } from "@react-three/drei";
import { XR, XROrigin, createXRStore } from "@react-three/xr";
import Room from "./components/Room";
import Book from "./components/Book";
import Panels from "./components/Panels";
import Zone from "./components/Zone";
import { getProjects } from "./lib/data";
import { startAudio } from "./lib/audio";

const store = createXRStore();

export default function App() {
  const [projects, setProjects] = useState(null);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [player, setPlayer] = useState("");
  const [inside, setInside] = useState(true);
  const { active, progress } = useProgress();

  useEffect(() => {
    window.addEventListener("pointerdown", startAudio, { once: true });
    getProjects().then((r) => {
      setProjects(r.projects);
      setError(r.error || "");
    });
  }, []);

  const changeZone = (value) => {
    setInside(value);
    if (value) return;
    setPage(0);
    setSelected(null);
    setPlayer("");
  };

  return (
    <>
      <Canvas camera={{ position: [0, 0.45, 0], fov: 50 }} dpr={[1, 2]}>
        <XR store={store}>
          <XROrigin position={[0, -0.7, 0]} />
          <ambientLight intensity={0.45} />
          <directionalLight position={[-2, 4, 1]} intensity={1.1} />
          <Zone inside={inside} onChange={changeZone} />
          <Suspense fallback={null}>
            <Room />
            {inside && projects && <Book projects={projects} page={page} setPage={(p) => { setPage(p); setSelected(null); }} onSelect={setSelected} />}
          </Suspense>
          {inside && selected && <Panels project={selected} onClose={() => setSelected(null)} onPlay={setPlayer} />}
          {/* drag turns your view from where you stand, like turning your head */}
          <OrbitControls makeDefault target={[0, 0.4513, -0.01]} enablePan={false} enableZoom={false} rotateSpeed={-0.3} minPolarAngle={1.45} maxPolarAngle={1.85} />
        </XR>
      </Canvas>
      {(!projects || active) && (
        <div className="loader">
          <div className="ring" />
          <p>Loading {Math.round(progress)}%</p>
        </div>
      )}
      <div className="bar">
        {error && <span className="notice">{error}</span>}
        <button onClick={() => store.enterVR()}>Enter VR</button>
      </div>
      {player && (
        <div className="player">
          <iframe src={player} title="Project video" allow="autoplay; fullscreen; encrypted-media" allowFullScreen />
          <button onClick={() => setPlayer("")}>Close video</button>
        </div>
      )}
    </>
  );
}