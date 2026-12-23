import { canvasTexture, picture } from "./textures";

export const PAGE_W = 768;
export const PAGE_H = 672;
export const BUTTONS = [
  { kind: "overview", label: "Overview", x: 64, y: 548, w: 300, h: 88 },
  { kind: "video", label: "Video ▶", x: 392, y: 548, w: 300, h: 88 }
];

const C = { bg: "#e9e9e9", blue: "#2347f5", hero: "#2b3bcf", navy: "#181466", lime: "#b2ff00", pink: "#ff3d9a", ink: "#0d0d12" };
const display = (s) => `800 ${s}px Syne, system-ui, sans-serif`;
const body = (s) => `700 ${s}px "DM Sans", system-ui, sans-serif`;

export async function loadFonts() {
  if (!document.getElementById("portfolio-fonts")) {
    const link = Object.assign(document.createElement("link"), { id: "portfolio-fonts", rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@700&family=Syne:wght@800&display=swap" });
    await new Promise((done) => { link.onload = done; link.onerror = done; setTimeout(done, 2500); document.head.appendChild(link); });
  }
  await Promise.all([document.fonts.load(display(40)), document.fonts.load(body(30))]).catch(() => {});
}

function box(g, x, y, w, h, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

function write(g, value, x, y, font, color, align = "left") {
  g.font = font;
  g.fillStyle = color;
  g.textAlign = align;
  g.fillText(value, x, y);
  g.textAlign = "left";
}

// shrinks the text until it fits the width
function fit(g, value, x, y, size, width, color, align) {
  g.font = display(size);
  const scale = Math.min(1, width / g.measureText(value).width);
  write(g, value, x, y, display(Math.floor(size * scale)), color, align);
}

function title(g, value, x, y, width) {
  let size = 84;
  let lines;
  do {
    g.font = display(size);
    lines = [""];
    String(value).split(" ").forEach((word) => {
      const next = `${lines[lines.length - 1]} ${word}`.trim();
      if (g.measureText(next).width > width && lines[lines.length - 1]) lines.push(word);
      else lines[lines.length - 1] = next;
    });
    size -= 4;
  } while (size > 30 && (lines.length > 3 || lines.some((l) => g.measureText(l).width > width)));
  lines.forEach((l, i) => write(g, l, x, y + i * size * 1.15, g.font, C.ink));
}

export function spread(project, number, side) {
  return canvasTexture(PAGE_W, PAGE_H, (g, update) => {
    g.translate(-side * PAGE_W, 0);
    g.fillStyle = C.bg;
    g.fillRect(0, 0, PAGE_W * 2, PAGE_H);
    g.fillStyle = C.blue;
    for (let x = 1; x < PAGE_W * 2; x += 128) g.fillRect(x, 0, 2, PAGE_H);
    for (let y = 40; y < PAGE_H; y += 84) g.fillRect(0, y, PAGE_W * 2, 2);

    write(g, "Samia · Portfolio 2026", 64, 108, body(30), C.ink);
    g.font = body(28);
    const tag = g.measureText(project.category || "Project").width + 52;
    box(g, 64, 150, tag, 56, 28, C.lime);
    write(g, project.category || "Project", 90, 188, body(28), C.ink);
    title(g, project.title, 64, 310, 640);

    BUTTONS.filter((b) => b.kind !== "video" || project.video_url).forEach((b) => {
      box(g, b.x, b.y, b.w, b.h, 44, C.navy);
      g.strokeStyle = "rgba(255,255,255,0.35)";
      g.lineWidth = 2;
      g.beginPath();
      g.roundRect(b.x + 7, b.y + 7, b.w - 14, b.h - 14, 37);
      g.stroke();
      write(g, b.label, b.x + b.w / 2, b.y + 55, body(34), "#fff", "center");
    });

    const badge = () => {
      box(g, 1320, 499, 160, 92, [32, 0, 32, 0], C.blue);
      write(g, String(number).padStart(2, "0"), 1400, 565, display(60), "#fff", "center");
    };
    box(g, 800, 81, 680, 510, 32, C.hero);
    badge();
    g.save();
    picture(g, update, project.image_url, 824, 105, 632, 462, { fit: "contain", after: badge });
    g.restore();

    const fold = g.createLinearGradient(PAGE_W - 60, 0, PAGE_W + 60, 0);
    fold.addColorStop(0, "rgba(10,15,85,0)");
    fold.addColorStop(0.5, "rgba(10,15,85,0.28)");
    fold.addColorStop(1, "rgba(10,15,85,0)");
    g.fillStyle = fold;
    g.fillRect(PAGE_W - 60, 0, 120, PAGE_H);
  });
}

export function coverTexture() {
  return canvasTexture(PAGE_W, PAGE_H, (g) => {
    box(g, 0, 0, PAGE_W, PAGE_H, 0, C.navy);
    box(g, 28, 28, 712, 616, 36, C.bg);
    g.fillStyle = "rgba(35,71,245,0.25)";
    for (let x = 156; x < 740; x += 128) g.fillRect(x, 28, 2, 616);
    for (let y = 124; y < 644; y += 84) g.fillRect(28, y, 712, 2);

    write(g, "*", 682, 126, body(96), C.pink, "center");
    fit(g, "Samia Ahmed", 72, 144, 56, 540, C.ink);

    box(g, 56, 196, 656, 208, 32, C.hero);
    fit(g, "Portfolio", 384, 336, 112, 570, "#fff", "center");

    [["UX/UI Designer", 456], ["Frontend Developer", 532]].forEach(([role, y]) => {
      g.font = body(32);
      box(g, 72, y, g.measureText(role).width + 56, 60, 30, C.lime);
      write(g, role, 100, y + 41, body(32), C.ink);
    });
    write(g, "2026", 696, 610, display(44), C.blue, "right");
  });
}