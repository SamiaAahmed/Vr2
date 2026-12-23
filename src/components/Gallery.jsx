import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Object3D, SRGBColorSpace, TextureLoader, Vector3 } from "three";
import { canvasTexture } from "../lib/textures";

const RADIUS = 5.08;
const AW = 1.93;
const AH = 1.38;
const HEIGHT = 0.3 + AH / 2;
export const SPOTS = [
  Math.PI - 0.7, Math.PI + 0.7, Math.PI - 1.48, Math.PI + 1.48,
  Math.PI - 2.27, Math.PI + 2.27, 0
];

const ZOOM = 1.14; // spare image around the edges, used by the parallax

let mask;
const archMask = () => (mask ||= canvasTexture(1000, 715, (g) => {
  g.fillStyle = "#000";
  g.fillRect(0, 0, 1000, 715);
  g.fillStyle = "#fff";
  g.beginPath();
  g.moveTo(0, 715);
  g.lineTo(0, 275);
  g.ellipse(500, 275, 500, 267, 0, Math.PI, Math.PI * 2);
  g.lineTo(1000, 715);
  g.fill();
}));

function Screen({ url, angle, order, visible }) {
  const ref = useRef();
  const age = useRef(0);
  const eye = useRef(new Vector3());
  const [maps, setMaps] = useState(null);
  const [zoom, setZoom] = useState(false);
  const [hover, setHover] = useState(false);

  const home = useMemo(() => {
    const spot = new Object3D();
    spot.position.set(Math.sin(angle) * RADIUS, HEIGHT, Math.cos(angle) * RADIUS);
    spot.lookAt(0, HEIGHT, 0);
    return spot;
  }, [angle]);
  const front = useMemo(() => new Vector3(0, 0.55, -1.25), []);
  const facing = useMemo(() => new Object3D().quaternion, []);

  useEffect(() => {
    let alive = true;
    let arch;
    const flat = new TextureLoader().setCrossOrigin("anonymous").load(url, (t) => {
      if (!alive) return;
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 8;
      // fill the whole arch ("cover" crop)
      arch = t.clone();
      const ratio = AW / AH / (t.image.width / t.image.height);
      arch.repeat.set(Math.min(ratio, 1) / ZOOM, Math.min(1 / ratio, 1) / ZOOM);
      arch.offset.set((1 - arch.repeat.x) / 2, (1 - arch.repeat.y) / 2);
      arch.needsUpdate = true;
      setMaps({ flat: t, arch });
    });
    return () => {
      alive = false;
      flat.dispose();
      arch?.dispose();
    };
  }, [url]);

  const aspect = maps ? maps.flat.image.width / maps.flat.image.height : 1;
  const w = Math.min(1.3, 1.15 * aspect);
  const h = w / aspect;

  useFrame(({ camera, clock }, d) => {
    const g = ref.current;
    if (!g) return;
    age.current += d;
    const size = !visible || age.current < order * 0.12 ? 0 : zoom ? Math.min(0.95 / w, 0.75 / h) : 1;
    const ease = 1 - Math.exp(-7 * d);
    g.scale.setScalar(MathUtils.damp(g.scale.x, size, 7, d));
    g.position.lerp(zoom ? front : home.position, ease);
    g.quaternion.slerp(zoom ? facing : home.quaternion, ease);

    if (!maps) return;
    // parallax: the image slides behind the arch as you look or move around
    camera.worldToLocal(g.getWorldPosition(eye.current));
    const depth = Math.max(-eye.current.z, 1);
    const t = clock.elapsedTime + order;
    const x = MathUtils.clamp((-eye.current.x / depth) * 2 + Math.sin(t * 0.25) * 0.5, -1, 1);
    const y = MathUtils.clamp((-eye.current.y / depth) * 2 + Math.sin(t * 0.18) * 0.8, -1, 1);
    const { offset, repeat } = maps.arch;
    offset.set(((1 - repeat.x) / 2) * (1 + x), ((1 - repeat.y) / 2) * (1 + y));
  });

  if (!maps) return null;
  const stop = (e) => e.stopPropagation();
  const tint = zoom ? "#e6e6e6" : hover ? "#d8d8e0" : "#8a8a9c";

  return (
    <group
      ref={ref}
      position={home.position.toArray()}
      quaternion={home.quaternion.toArray()}
      scale={0.01}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
      onPointerOut={() => setHover(false)}
      onPointerDown={stop}
      onPointerUp={stop}
      onClick={(e) => {
        e.stopPropagation();
        if (e.intersections[0]?.eventObject === ref.current && e.delta < 6) setZoom((v) => !v);
      }}
    >
      <mesh key={zoom ? "flat" : "arch"}>
        <planeGeometry args={zoom ? [w, h] : [AW, AH]} />
        <meshBasicMaterial map={zoom ? maps.flat : maps.arch} alphaMap={zoom ? null : archMask()} color={tint} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}

export default function Gallery({ project }) {
  const [shown, setShown] = useState(project);

  useEffect(() => {
    const timer = setTimeout(() => setShown(project), shown ? 400 : 0);
    return () => clearTimeout(timer);
  }, [project]);

  if (!shown) return null;
  const images = shown.images?.length ? shown.images : [shown.image_url].filter(Boolean);

  return images.slice(0, SPOTS.length).map((url, i) => (
    <Screen key={`${shown.id}-${url}-${i}`} url={url} angle={SPOTS[i]} order={i} visible={shown === project} />
  ));
}