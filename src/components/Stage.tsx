"use client";
import { useEffect, useRef, type RefObject } from "react";
import type { Draw, Frame, Phase, Theme } from "@/themes/types";

export type StageState = { phase: Phase; target: number; index: number; tier: number | null; clock: () => number };

const wait = (ms: number) => new Promise<unknown>((ok) => setTimeout(ok, ms));
/** Lets taps, replies and React go first. scheduler.yield() would not: it comes back ahead of them. */
const turn = () => globalThis.scheduler?.postTask?.(() => {}, { priority: "background" }) ?? wait(0);

/** Full-window pixel canvas. Art is drawn small and scaled by whole device pixels, so it stays crisp. */
export function Stage({ theme, state, panel }: { theme: Theme; state: StageState; panel: RefObject<HTMLElement | null> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef(state);
  live.current = state;

  useEffect(() => {
    const el = ref.current!, calmQuery = matchMedia("(prefers-reduced-motion: reduce)");
    let c: CanvasRenderingContext2D, draw: Draw, gone = false;
    let raf = 0, last = 0, t = 0, pos = 0, phase: Phase | "" = "", index = -1, since = 0, scale = 1;

    const size = () => {
      const dpr = window.devicePixelRatio || 1, W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
      // Phones get about 250 art pixels across. Desktops get about artHeight down.
      scale = Math.max(1, Math.round(innerWidth < 720 ? W / 250 : H / theme.artHeight));
      // Setting a size wipes the canvas, even when it is the same size.
      const w = Math.ceil(W / scale), h = Math.ceil(H / scale);
      if (el.width !== w) el.width = w; if (el.height !== h) el.height = h;
      el.style.width = `${(w * scale) / dpr}px`; el.style.height = `${(h * scale) / dpr}px`;
      c.imageSmoothingEnabled = false;
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
      const s = live.current, calm = calmQuery.matches;
      t += calm ? dt * 0.4 : dt; since += dt;
      if (s.phase !== phase || s.index !== index) { phase = s.phase; index = s.index; since = 0; }
      const gap = s.target - pos, speed = Math.max(45, Math.abs(gap) * 1.5) * dt;
      pos = Math.abs(gap) <= speed || calm ? s.target : pos + Math.sign(gap) * speed;
      const k = (window.devicePixelRatio || 1) / scale, b = panel.current?.getBoundingClientRect();
      const f: Frame = {
        t, dt, w: el.width, h: el.height, phase: s.phase, pos, target: s.target, index: s.index, tier: s.tier,
        clock: s.clock(), since, calm,
        panel: b && b.width ? { x: b.left * k, y: b.top * k, w: b.width * k, h: b.height * k } : null,
      };
      draw(c, f);
    };
    // The canvas is see-through until it has a context and black after that, so it gets one in the same frame as its first picture.
    const first = (now: number) => {
      c = el.getContext("2d", { alpha: false })!; size(); addEventListener("resize", size);
      last = now; pos = live.current.target; loop(now);
    };
    // The page itself is painted first. A hidden tab paints nothing until it is shown.
    const painted = new Promise<unknown>((ok) => { raf = requestAnimationFrame(() => setTimeout(ok)); });
    /** Loads the scene and makes its art in short turns, so nothing the player does has to wait for it. */
    const bake = async () => {
      if (gone) return;
      const made = await theme.scene(); await painted;
      if (typeof made === "function") return made;
      while (!gone) {
        await turn();
        const until = performance.now() + 12;
        do { const r = made.next(); if (r.done) return r.value; } while (!gone && performance.now() < until);
      }
    };
    const begin = async () => {
      // A tab opened in the background loads the code all the same: a deploy could take the file away before it is shown.
      await Promise.race([painted, wait(1000)]);
      // One more try if the code did not load. The game also works on the plain background.
      const made = await bake().catch(() => Promise.all([painted, wait(3000)]).then(bake)).catch((e) => void console.error(e));
      if (made && !gone) { draw = made; raf = requestAnimationFrame(first); }
    };
    void begin();
    return () => { gone = true; cancelAnimationFrame(raf); removeEventListener("resize", size); };
  }, [theme, panel]);
  return <canvas ref={ref} className="stage" aria-hidden="true" />;
}
