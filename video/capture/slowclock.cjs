// Preloaded into the game server while capturing. The server's clock starts at VIDEO_NOW and runs SLOW times slower than
// real life, because a page that is stepped frame by frame takes many real seconds to live through 25 of its own.
const Real = Date, t0 = Real.now(), at = Real.parse(process.env.VIDEO_NOW || "2027-01-05T15:00:00Z"), slow = Number(process.env.SLOW || 40);
const now = () => Math.round(at + (Real.now() - t0) / slow);
class Slow extends Real { constructor(...a) { if (a.length) super(...a); else super(now()); } static now() { return now(); } }
for (const k of ["parse", "UTC"]) Object.defineProperty(Slow, k, { value: Real[k], writable: true, configurable: true }); // Next copies own properties only
globalThis.Date = Slow;
