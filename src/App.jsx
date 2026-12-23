import { Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useProgress } from "@react-three/drei";
import { XR, XROrigin, createXRStore } from "@react-three/xr";
import Room from "./components/Room";
import Book from "./components/Book";
import Panels from "./components/Panels";
import Zone from "./components/Zone";
import Gallery from "./components/Gallery";
import Lights from "./components/Lights";
import Controls from "./components/Controls";
import SoundControl from "./components/SoundControl";
import Instructions from "./components/Instructions";
import { getProjects } from "./lib/data";
import { startAudio } from "./lib/audio";

const store = createXRStore();
const closed = { overview: null, video: null };

export default function App() {
  const [projects, setProjects] = useState(null);
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(closed);
  const [error, setError] = useState("");
  const [player, setPlayer] = useState("");
  const [inside, setInside] = useState(true);
  const [started, setStarted] = useState(false);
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
    if (!value) setPlayer("");
  };

  const changePage = (value) => {
    setPage(value);
    setOpen(closed);
  };

  const show = (project, kind) => setOpen((o) => ({
    overview: kind === "video" ? o.overview : project,
    video: kind !== "overview" && project.video_url ? project : o.video
  }));
  const close = (kind) => setOpen((o) => ({ ...o, [kind]: null }));

  const current = inside && page > 0 ? projects?.[page - 1] : null;

  return (
    <>
      <Canvas camera={{ position: [0, 0.45, 0], fov: 58 }} dpr={[1, 2]}>
        <XR store={store}>
          <XROrigin position={[0, -0.7, 0]} />
          <ambientLight intensity={0.22} />
          <directionalLight position={[-2, 4, 1]} intensity={0.5} />
          <Zone inside={inside} onChange={changeZone} />
          <Suspense fallback={null}>
            <group visible={inside}>
              <Room />
              <Lights project={current} />
            </group>
            <Gallery project={current} />
            {inside && started && projects && <Book projects={projects} page={page} setPage={changePage} onOpen={show} />}
            {inside && !started && projects && <Instructions onStart={() => setStarted(true)} />}
            {inside && <Controls onExit={() => store.getState().session?.end()} />}
          </Suspense>
          {inside && <Panels overview={open.overview} video={open.video} onClose={close} onPlay={setPlayer} />}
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
        <SoundControl />
        <button onClick={() => store.enterAR()}>Enter VR</button>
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