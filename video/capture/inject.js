// Runs in the page before the app. Time only moves when window.__step() is called: performance.now, Date,
// requestAnimationFrame, timers and CSS animations all follow it. Sounds are written down instead of played.
(() => {
  const real = { set: window.setTimeout.bind(window), fetch: window.fetch.bind(window), Date };
  const epoch = window.__epoch, MS = 1000 / 60;
  // Taking a screenshot makes Chrome report another pixel ratio, and the scene would move to suit it. Hold on to the real one.
  const dpr = window.__dpr; Object.defineProperty(window, "devicePixelRatio", { get: () => dpr, configurable: true });
  let vt = 0, frame = 0, id = 1, inflight = 0, rafs = new Map(); const timers = new Map();
  const F = (window.__film = { sounds: [], marks: {}, get vt() { return vt; }, get frame() { return frame; } });
  performance.now = () => vt;
  class FakeDate extends real.Date { constructor(...a) { if (a.length) super(...a); else super(epoch + vt); } static now() { return epoch + vt; } }
  window.Date = FakeDate;
  let seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  window.requestAnimationFrame = (f) => { rafs.set(++id, f); return id; };
  window.cancelAnimationFrame = (i) => rafs.delete(i);
  const add = (f, ms, every, a) => { timers.set(++id, { f, at: vt + Math.max(every ? 1 : 0, +ms || 0), every: every ? Math.max(1, +ms || 0) : 0, a }); return id; };
  window.setTimeout = (f, ms, ...a) => add(f, ms, false, a); window.setInterval = (f, ms, ...a) => add(f, ms, true, a);
  window.clearTimeout = window.clearInterval = (i) => timers.delete(i);
  // A request takes no time at all in the film: the clock waits for it.
  window.fetch = async (...a) => {
    inflight++;
    try { const r = await real.fetch(...a), body = await r.arrayBuffer(); return new Response(r.status === 204 || r.status === 304 ? null : body, { status: r.status, headers: r.headers }); }
    finally { real.set(() => inflight--, 4); }
  };
  // The scene is made in background turns. The film waits for those too.
  if (window.scheduler?.postTask) window.scheduler.postTask = async (f) => { inflight++; try { await new Promise((ok) => real.set(ok, 0)); return f(); } finally { real.set(() => inflight--, 0); } };
  const tick = () => new Promise((ok) => real.set(ok, 0));
  const settle = async () => { await tick(); await tick(); while (inflight) await tick(); await tick(); };
  // Sounds
  const param = () => ({ v: 0, pts: [], set value(x) { this.v = x; }, get value() { return this.v; }, setValueAtTime(v, t) { this.pts.push([v, t]); }, linearRampToValueAtTime(v, t) { this.pts.push([v, t]); }, exponentialRampToValueAtTime(v, t) { this.pts.push([v, t]); } });
  window.AudioContext = class {
    state = "running"; destination = {}; get currentTime() { return vt / 1000; } resume() { return Promise.resolve(); }
    createGain() { return { gain: param(), connect(x) { this.to = x; return x; } }; }
    createOscillator() { let g; return { type: "sine", frequency: param(), connect(x) { g = x; return x; }, stop() {}, start(t) { const p = g.gain.pts; F.sounds.push({ t, freq: this.frequency.v, type: this.type, vol: p[1][0], len: p[2][1] - p[0][1] }); } }; }
  };
  // CSS animations and transitions
  const seen = new WeakMap();
  const css = () => { for (const a of document.getAnimations()) {
    if (!seen.has(a)) { a.pause(); seen.set(a, vt); a.currentTime = 0; continue; }
    const t = vt - seen.get(a), end = a.effect.getComputedTiming().endTime; if (t >= end) a.finish(); else a.currentTime = t;
  } };
  // The real text cursor blinks in real time, so draw one that follows the film's clock.
  let caret, lastText = "", typedAt = 0; const pen = document.createElement("canvas").getContext("2d");
  const drawCaret = () => {
    if (!document.body) return;
    if (!caret) { caret = document.createElement("div"); caret.style.cssText = "position:fixed;z-index:9999;pointer-events:none;width:2px"; const s = document.createElement("style"); s.textContent = "input{caret-color:transparent!important}nextjs-portal{display:none!important}:focus-visible{outline:none!important}"; document.head.append(s); }
    const e = document.activeElement, on = e && e.matches?.("input.guess,.who input") && !e.readOnly;
    if (!on) { caret.remove(); return; }
    if (e.value !== lastText) { lastText = e.value; typedAt = vt; }
    const c = getComputedStyle(e), b = e.getBoundingClientRect(), z = e.currentCSSZoom ?? 1, fs = parseFloat(c.fontSize) * z; pen.font = `${c.fontWeight} ${fs}px ${c.fontFamily}`;
    const x = b.left + (parseFloat(c.borderLeftWidth) + parseFloat(c.paddingLeft)) * z + pen.measureText(e.value).width + (e.value ? 1 : -3 * z); // beside the first letter of the placeholder, not on it
    caret.style.left = `${Math.round(x)}px`; caret.style.top = `${Math.round(b.top + b.height / 2 - fs * 0.55)}px`; caret.style.width = `${Math.round(2 * z)}px`; caret.style.height = `${Math.round(fs * 1.1)}px`; caret.style.background = c.color;
    caret.style.visibility = Math.floor((vt - typedAt) / 530) % 2 ? "hidden" : "visible";
    if (!caret.isConnected) document.body.append(caret);
  };
  window.__settle = settle;
  window.__step = async (n = 1) => {
    for (let k = 0; k < n; k++) {
      frame++; const to = frame * MS;
      for (;;) { let best = null; for (const [i, t] of timers) if (t.at <= to && (!best || t.at < best[1].at)) best = [i, t]; if (!best) break; const [i, t] = best; vt = Math.max(vt, t.at); if (t.every) t.at += t.every; else timers.delete(i); if (typeof t.f === "function") t.f(...t.a); if (inflight) await settle(); }
      vt = to; const now = rafs; rafs = new Map(); for (const f of now.values()) f(vt);
      await settle(); css(); window.__each?.(vt); drawCaret();
    }
    return vt;
  };
})();
