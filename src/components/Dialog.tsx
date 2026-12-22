"use client";
import { useEffect, useRef, type ReactNode } from "react";
export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className={`sheet${wide ? " wide" : ""}`} aria-label={title} onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className="sheet-in">
        <header><h2>{title}</h2><button type="button" className="icon" onClick={() => ref.current?.close()} aria-label="Close">×</button></header>
        {children}
      </div>
    </dialog>
  );
}
