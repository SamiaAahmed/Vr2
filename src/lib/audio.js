let ctx, music, out, master;
let volume = 0.7;

export const getVolume = () => volume;

export function setVolume(value) {
  volume = value;
  if (master) master.gain.value = value * 1.4;
}

function tone(freq, length, volume, type = "sine", delay = 0, end = freq, attack = 0.01) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const t = ctx.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(end, t + length);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + length);
}

const chords = [[262, 330, 392, 494], [220, 262, 330, 392], [175, 220, 262, 330], [196, 247, 294, 330]];
const patterns = [[0, 2, 1, 3], [3, 1, 2], [0, 1, 2, 3, 2], [2, 3]];
const times = [0, 0.4, 1.2, 1.6, 2.8];

function setup() {
  out = ctx.createGain();
  master = ctx.createGain();
  setVolume(volume);
  master.connect(ctx.destination);
  const delay = ctx.createDelay();
  const feedback = ctx.createGain();
  const echo = ctx.createGain();
  delay.delayTime.value = 0.4;
  feedback.gain.value = 0.3;
  echo.gain.value = 0.35;
  out.connect(master);
  out.connect(delay).connect(feedback).connect(delay);
  delay.connect(echo).connect(master);
}

export function startAudio() {
  if (!ctx) {
    ctx = new AudioContext();
    setup();
  }
  ctx.resume();
  if (music) return;
  let step = 0;
  const play = () => {
    const chord = chords[step++ % chords.length];
    chord.slice(0, 3).forEach((f) => tone(f / 2, 5, 0.012, "sine", 0, f / 2, 1.2));
    tone(chord[0] / 4, 1.4, 0.04);
    const pattern = patterns[Math.floor(Math.random() * patterns.length)];
    pattern.forEach((n, i) => {
      const f = chord[n] * 2;
      tone(f, 0.9, 0.028, "sine", times[i], f);
      tone(f * 4, 0.15, 0.004, "sine", times[i], f * 4);
    });
  };
  play();
  music = setInterval(play, 4000);
}
export function flipSound() {
  if (!ctx) return;
  tone(300, 0.3, 0.08, "sine", 0, 1200);
}

export function popSound() {
  if (!ctx) return;
  [659, 880, 1319].forEach((f, i) => tone(f, 0.18, 0.07, "triangle", i * 0.07));
}