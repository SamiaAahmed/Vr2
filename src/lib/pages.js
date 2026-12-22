import { canvasTexture, picture } from "./textures";

export const PAGE_W = 768;
export const PAGE_H = 672;

// the same colours and fonts as the portfolio's variables.css
const C = { bg: "#e9e9e9", blue: "#2347f5", hero: "#2b3bcf", navy: "#0a0f55", lime: "#b2ff00", pink: "#ff3d9a", ink: "#0d0d12" };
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

// breaks a title into lines and shrinks it until it fits in three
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

// one project drawn across both pages; side 0 = left page, 1 = right page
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

    box(g, 800, 48, 680, 500, 32, C.hero);
    g.save();
    picture(g, update, project.image_url, 824, 72, 632, 452, {
      fit: "contain",
      after: () => {
        box(g, 1320, 456, 160, 92, [32, 0, 32, 0], C.blue);
        write(g, String(number).padStart(2, "0"), 1400, 522, display(60), "#fff", "center");
      },
    });
    g.restore();
    if (!project.image_url) write(g, String(number).padStart(2, "0"), 1400, 522, display(60), "#fff", "center");

    g.fillStyle = C.lime;
    g.fillRect(0, 582, PAGE_W * 2, 90);
    ["UX/UI", "Development", "Game", "Branding", "Photography"].forEach((word, i) => {
      write(g, word, 60 + i * 300, 640, display(34), C.ink);
      write(g, "✱", 60 + i * 300 - 36, 640, body(30), C.pink);
    });

    const fold = g.createLinearGradient(PAGE_W - 60, 0, PAGE_W + 60, 0);
    fold.addColorStop(0, "rgba(10,15,85,0)");
    fold.addColorStop(0.5, "rgba(10,15,85,0.28)");
    fold.addColorStop(1, "rgba(10,15,85,0)");
    g.fillStyle = fold;
    g.fillRect(PAGE_W - 60, 0, 120, PAGE_H);
  });
}

const speckle = (g, w, h, count, alpha) => {
  for (let i = 0; i < count; i++) {
    g.fillStyle = `rgba(${i % 2 ? "255,255,255" : "0,0,40"},${Math.random() * alpha})`;
    g.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
};

function star(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    g.lineTo(x + Math.cos(a) * (i % 2 ? r * 0.48 : r), y + Math.sin(a) * (i % 2 ? r * 0.48 : r));
  }
  g.closePath();
  g.lineJoin = "round";
  g.lineWidth = 12;
  g.strokeStyle = "#fff6d8";
  g.stroke();
  g.fillStyle = "#ffcf3f";
  g.fill();
}

// cloth cover, torn paper label and stickers, all drawn in code
export function coverTexture() {
  return canvasTexture(PAGE_W, PAGE_H, (g) => {
    g.fillStyle = "#2a55b0";
    g.fillRect(0, 0, PAGE_W, PAGE_H);
    for (let i = 0; i < PAGE_W; i += 5) {
      g.fillStyle = "rgba(255,255,255,0.05)";
      g.fillRect(i, 0, 2, PAGE_H);
      g.fillStyle = "rgba(0,0,40,0.07)";
      g.fillRect(0, i, PAGE_W, 2);
    }
    speckle(g, PAGE_W, PAGE_H, 9000, 0.14);
    g.setLineDash([16, 12]);
    g.lineWidth = 4;
    g.strokeStyle = "rgba(255,255,255,0.45)";
    g.strokeRect(30, 30, PAGE_W - 60, PAGE_H - 60);
    g.setLineDash([]);

    const jag = () => Math.random() * 16 - 8;
    g.beginPath();
    for (let x = 90; x <= 660; x += 30) g.lineTo(x, 180 + jag());
    for (let y = 210; y <= 480; y += 30) g.lineTo(660 + jag(), y);
    for (let x = 660; x >= 90; x -= 30) g.lineTo(x, 490 + jag());
    for (let y = 460; y >= 200; y -= 30) g.lineTo(90 + jag(), y);
    g.closePath();
    g.shadowColor = "rgba(0,0,30,0.4)";
    g.shadowBlur = 24;
    g.shadowOffsetY = 10;
    g.fillStyle = "#ffd23f";
    g.fill();
    g.shadowColor = "transparent";
    g.save();
    g.clip();
    speckle(g, PAGE_W, PAGE_H, 5000, 0.18);
    g.restore();

    write(g, "PORTFOLIO", 375, 312, display(78), "#24409a", "center");
    write(g, "SAMIA", 375, 384, display(58), "#d23a86", "center");
    box(g, 275, 410, 200, 56, 28, "#2a4bb5");
    write(g, "Journal", 375, 448, body(30), "#fff", "center");
    star(g, 640, 160, 54);
    star(g, 120, 500, 64);
  });
}