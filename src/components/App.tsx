"use client";
import type { Status } from "@/lib/api";
import { NAMES } from "@/themes/names";
import type { Theme } from "@/themes/types";
import { Game } from "./Game";

/** pass: this browser has the preview pass, which also shows the version switcher. guess: what the server thought there was to play. */
export type AppProps = { pass?: boolean; guess: Status };
export function App({ theme, pass = false, guess }: AppProps & { theme: Theme }) {
  return (
    <Game key={theme.id} theme={theme} pass={pass} guess={guess} switcher={pass ? (
      <nav className="versions" aria-label="Versions">
        {NAMES.map(([id, name]) => <a key={id} href={`/?v=${id}`} aria-current={id === theme.id ? "page" : undefined}>{name}</a>)}
      </nav>
    ) : null} />
  );
}
