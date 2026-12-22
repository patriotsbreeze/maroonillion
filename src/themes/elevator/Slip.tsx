import type { Phase } from "../types";

type P = { phase: Phase; index: number; total: number; category: string | null; points: number[]; dayLabel: string };
const TILT = [-7, 4, -3, 8, -5, 3, -8], DROP = [1, -2, 2, 0, -1, 3, -2];
/** Top of the date due slip: call number, title, and one box per prompt for the stamps. */
export function Slip({ phase, index, total, points, dayLabel }: P) {
  const no = dayLabel.replace("No. ", "no. "), done = phase === "done";
  return (
    <div className="slip" data-done={done || undefined}>
      <i className="hole" aria-hidden="true" />
      <p className="callno" aria-hidden="true"><span>700</span><span>.M37</span><span>{no}</span></p>
      <p className="slip-title">{done ? "Checked out" : "Date due"}</p>
      <ol className="stamps" aria-label="Points so far">
        {Array.from({ length: total }, (_, i) => {
          const p = points[i], now = phase === "ask" && i === index;
          return <li key={i} data-now={now || undefined}><small aria-hidden="true">{i + 1}</small>
            {p !== undefined && <b data-tier={p} data-new={(phase === "reveal" && i === points.length - 1) || undefined} style={{ rotate: `${TILT[i % 7]}deg`, translate: `0 ${DROP[i % 7]}px` }}>{p || "late"}</b>}</li>;
        })}
      </ol>
    </div>
  );
}
