/** Work that goes on after a reply. Each test waits for its own, so that none of it lands in the next one's store. */
const after = new Set<Promise<void>>();
type Fresh = typeof import("@/lib/fresh");
export const watched = (m: Fresh): Fresh => ({ ...m, later: (work) => { const p = m.later(work); after.add(p); void p.then(() => after.delete(p)); return p; } });
export const settled = async () => { while (after.size) await Promise.all(after); };
