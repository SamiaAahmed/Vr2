let ctx, music;

function tone(freq, length, volume, type = "sine", delay = 0, end = freq) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const t = ctx.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(end, t + length);
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + length);
}

export function startAudio() {
  ctx = ctx || new AudioContext();
  ctx.resume();
  if (music) return;
  const melody = [523, 659, 784, 659, 880, 784, 659, 587, 523, 659, 784, 1047, 880, 784, 587, 659];
  const bass = [131, 110, 87, 98];
  let step = 0;
  music = setInterval(() => {
    const i = step++ % 16;
    tone(melody[i], 0.18, 0.04, "square");
    if (i % 2 === 0) tone(bass[Math.floor(i / 4)], 0.3, 0.09, "triangle");
    if (i % 4 === 0) tone(150, 0.18, 0.18, "sine", 0, 40);
    if (i % 2 === 1) tone(6000, 0.04, 0.012, "square");
  }, 230);
}

export function flipSound() {
  if (!ctx) return;
  tone(300, 0.3, 0.12, "sine", 0, 1200);
}

export function popSound() {
  if (!ctx) return;
  [659, 880, 1319].forEach((f, i) => tone(f, 0.18, 0.1, "triangle", i * 0.07));
}