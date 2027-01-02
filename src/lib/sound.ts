/** Tiny square-wave sounds, plus one bell. Nothing to download. */
let ctx: AudioContext | null = null;
let muted = false;
export const setMuted = (m: boolean) => { muted = m; };
function tone(freq: number, at: number, len: number, type: OscillatorType = "square", vol = 0.05) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.02);
}
const bell = (f: number, at: number) => [1, 2, 2.4, 3, 4.5].forEach((m, i) => tone(f * m, at, 2.4 / (i + 1), "sine", 0.06 / (i + 1)));
export function play(name: "key" | "start" | "miss" | "out" | "tick" | "done" | number) {
  if (muted || typeof window === "undefined") return;
  // Not only when "suspended": after a phone call iOS leaves it "interrupted".
  try { ctx ??= new AudioContext(); if (ctx.state !== "running") ctx.resume().catch(() => {}); } catch { return; }
  if (name === "start") [262, 330, 392].forEach((f, i) => tone(f, i * 0.07, 0.12));
  else if (name === "miss") { tone(170, 0, 0.1); tone(140, 0.08, 0.14); }
  else if (name === "out") [220, 196, 165].forEach((f, i) => tone(f, i * 0.12, 0.18, "triangle", 0.09));
  else if (name === "tick") tone(880, 0, 0.03, "square", 0.02);
  else if (name === "done") [523, 440, 392, 294].forEach((f, i) => bell(f / 2, i * 0.45));
  else if (typeof name === "number") {
    const notes = { 10: [330], 30: [330, 392], 60: [330, 392, 494], 85: [330, 392, 494, 587], 100: [392, 494, 587, 784, 988, 1175] }[name] ?? [330];
    notes.forEach((f, i) => tone(f, i * 0.075, 0.16));
  }
}
