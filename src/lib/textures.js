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

// Draws a spinner while the image loads, then the image.
// "after" redraws anything that must stay on top of the image.
export function picture(g, update, src, x, y, w, h, { fit = "cover", after } = {}) {
  if (!src) return;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = Math.min(w, h) * 0.13;
  let angle = 0;

  const paint = (content) => {
    g.save();
    g.beginPath();
    g.roundRect(x, y, w, h, 18);
    g.clip();
    g.fillStyle = "#14123a";
    g.fillRect(x, y, w, h);
    content();
    g.restore();
    if (after) after();
    update();
  };

  const label = (value, top) => {
    g.textAlign = "center";
    text(g, value, cx, top, 26, "#fff");
    g.textAlign = "left";
  };

  const spin = () => paint(() => {
    g.lineWidth = r * 0.25;
    g.lineCap = "round";
    g.strokeStyle = "#2b25a8";
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = "#d4ff1f";
    g.beginPath();
    g.arc(cx, cy, r, angle, angle + Math.PI / 2);
    g.stroke();
    label("Loading...", cy + r + 40);
    angle += 0.5;
  });

  spin();
  const timer = setInterval(spin, 100);
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    clearInterval(timer);
    const pick = fit === "cover" ? Math.max : Math.min;
    const s = pick(w / img.width, h / img.height);
    paint(() => g.drawImage(img, x + (w - img.width * s) / 2, y + (h - img.height * s) / 2, img.width * s, img.height * s));
  };
  img.onerror = () => {
    clearInterval(timer);
    paint(() => label("Image unavailable", cy));
  };
  img.src = src;
}

export function card(w, h, bg, color, title, body, image) {
  return canvasTexture(w, h, (g, update) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    text(g, title, 50, 90, 56, color, w - 100);
    picture(g, update, image, 50, h * 0.22, w - 100, h * 0.7, { fit: "contain" });
  });
}