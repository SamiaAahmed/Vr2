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

const archTexture = (image) => canvasTexture(1000, 715, (g) => {
  const cover = Math.max(1100 / image.width, 800 / image.height);
  const fit = Math.min(906 / image.width, 620 / image.height);
  const w = image.width * fit;
  const h = image.height * fit;
  g.beginPath();
  g.moveTo(0, 715);
  g.lineTo(0, 275);
  g.ellipse(500, 275, 500, 267, 0, Math.PI, Math.PI * 2);
  g.lineTo(1000, 715);
  g.closePath();
  g.clip();
  g.filter = "blur(28px)";
  g.drawImage(image, 500 - (image.width * cover) / 2, 358 - (image.height * cover) / 2, image.width * cover, image.height * cover);
  g.filter = "none";
  g.fillStyle = "rgba(9,7,40,0.7)";
  g.fillRect(0, 0, 1000, 715);
  g.drawImage(image, 500 - w / 2, 703 - h, w, h);
});

function Screen({ url, angle, order, visible }) {
  const ref = useRef();
  const age = useRef(0);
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
      arch = archTexture(t.image);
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

  useFrame((_, d) => {
    const g = ref.current;
    if (!g) return;
    age.current += d;
    const size = !visible || age.current < order * 0.12 ? 0 : zoom ? Math.min(0.95 / w, 0.75 / h) : 1;
    const ease = 1 - Math.exp(-7 * d);
    g.scale.setScalar(MathUtils.damp(g.scale.x, size, 7, d));
    g.position.lerp(zoom ? front : home.position, ease);
    g.quaternion.slerp(zoom ? facing : home.quaternion, ease);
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
        <meshBasicMaterial map={zoom ? maps.flat : maps.arch} color={tint} transparent toneMapped={false} />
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