import { CanvasTexture, SRGBColorSpace } from "three";

export function canvasTexture(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  draw(g, () => (t.needsUpdate = true));
  return t;
}

export function text(g, value, x, y, size, color, width = 9999) {
  g.font = `700 ${size}px system-ui`;
  g.fillStyle = color;
  let line = "";
  String(value || "").split(" ").forEach((word) => {
    if (g.measureText(line + word).width > width && line) {
      g.fillText(line, x, y);
      y += size * 1.3;
      line = "";
    }
    line += word + " ";
  });
  g.fillText(line, x, y);
}

export function card(w, h, bg, color, title, body, image) {
  return canvasTexture(w, h, (g, update) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    text(g, title, 50, 90, 56, color, w - 100);
    text(g, body, 50, image ? h * 0.72 : 240, 34, color, w - 100);
    if (!image) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const s = Math.min((w - 100) / img.width, (h * 0.45) / img.height);
      g.drawImage(img, (w - img.width * s) / 2, h * 0.18, img.width * s, img.height * s);
      update();
    };
    img.src = image;
  });
}