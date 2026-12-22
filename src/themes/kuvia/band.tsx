/** The knitted cuff of the card: one motif per question. Snowflakes thaw into suns as you answer. */
const FLAKE = ["...#...", ".#.#.#.", "..###..", "###.###", "..###..", ".#.#.#.", "...#..."];
const LAMP = ["..ooo..", ".o...o.", ".ooooo.", ".o***o.", ".o*+*o.", ".o***o.", ".ooooo."];
const HALF = ["...#...", ".#...#.", "...#...", "..###..", ".#####.", ".#####.", "~~~~~~~"];
const FULL = [".#.#.#.", "#.###.#", ".#+++#.", "##+++##", ".#+++#.", "#.###.#", ".#.#.#."];
const LUMP = [".......", ".......", "..##...", ".####..", ".#####.", "#######", "~~~~~~~"];
const Motif = ({ rows, tier }: { rows: string[]; tier?: number }) => (
  <svg viewBox="0 0 7 7" data-tier={tier} shapeRendering="crispEdges">
    {rows.flatMap((r, y) => [...r].map((c, x) => c !== "." && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" className={{ "#": "a", o: "o", "*": "b", "+": "c", "~": "w" }[c]} />))}
  </svg>
);
export function Band({ index, total, points, phase }: { index: number; total: number; points: number[]; phase: string }) {
  const sum = points.reduce((a, b) => a + b, 0), dawn = Math.min(7, Math.floor((sum / Math.max(1, total) / 100) * 7));
  return (
    <div className="knit" data-dawn={dawn} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => {
        const p = points[i];
        if (p === undefined) return <Motif key={i} rows={i === index && phase !== "done" ? LAMP : FLAKE} />;
        return <Motif key={i} tier={p} rows={p === 0 ? LUMP : p >= 85 ? FULL : HALF} />;
      })}
    </div>
  );
}
