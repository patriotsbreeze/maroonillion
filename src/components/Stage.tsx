"use client";
import { useEffect, useRef, type RefObject } from "react";
import type { Frame, Phase, Theme } from "@/themes/types";

export type StageState = { phase: Phase; target: number; index: number; tier: number | null; clock: () => number };

/** Full-window pixel canvas. Art is drawn small and scaled by whole device pixels, so it stays crisp. */
export function Stage({ theme, state, panel }: { theme: Theme; state: StageState; panel: RefObject<HTMLElement | null> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef(state);
  live.current = state;

  useEffect(() => {
    const el = ref.current!, c = el.getContext("2d", { alpha: false })!;
    const draw = theme.scene();
    const calmQuery = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0, last = performance.now(), t = 0, pos = live.current.target, phase: Phase | "" = "", index = -1, since = 0, scale = 1;

    const size = () => {
      const dpr = window.devicePixelRatio || 1, W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
      // Phones get about 250 art pixels across. Desktops get about artHeight down.
      scale = Math.max(1, Math.round(innerWidth < 720 ? W / 250 : H / theme.artHeight));
      el.width = Math.ceil(W / scale); el.height = Math.ceil(H / scale);
      el.style.width = `${(el.width * scale) / dpr}px`; el.style.height = `${(el.height * scale) / dpr}px`;
      c.imageSmoothingEnabled = false;
    };
    size();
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
    raf = requestAnimationFrame(loop);
    addEventListener("resize", size);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", size); };
  }, [theme, panel]);
  return <canvas ref={ref} className="stage" aria-hidden="true" />;
}
