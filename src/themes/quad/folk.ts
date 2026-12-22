import { baked, sprite, type Sprite } from "@/pixel/kit";
import { D, P } from "./pal";

/* ---------- Ash, seen from slightly above: down, up and side ---------- */
const ASH: Record<string, string> = { o: P.K, M: "#a01c2f", m: P.r0, r: "#cf4545", F: "#ff8a2b", Y: P.y2, y: P.y3, C: "#ffe6c2", c: "#efc694", B: "#f6a723", b: P.y1, S: P.W, s: "#cfc6bb", P: "#f27d72", L: P.y1, T: P.w2, W: "#ffffff" };
const crest = {
  a: ["......F.........", ".....FY..F......", ".....FYF.YF.....", "......YyYYF....."],
  b: [".......F........", "....F.FYF.......", "....YFYYF.F.....", ".....YYyYYF....."],
};
const flip = (rows: string[]) => rows.map((r) => [...r].reverse().join(""));
const front = {
  top: ["....ooMMMMoo....", "..ooMMrrrrMMoo..", ".oMMMrrrrrrMMMo.", ".oMMMCCMMCCMMMo.", "oMMMCCCCCCCCMMMo"],
  open: ["oMMCWoCCCCWoCMMo", "oMMCooCCCCooCMMo", "oMmCCCCBBCCCCmMo", ".omCPPCbbCPPCmo."],
  blink: ["oMMCCCCCCCCCCMMo", "oMMCooCCCCooCMMo", "oMmCCCCBBCCCCmMo", ".omCPPCbbCPPCmo."],
  happy: ["oMMCCoCCCCoCCMMo", "oMMCoCoCCoCoCMMo", "oMmCCCCBBCCCCmMo", ".omPPCCrrCCPPmo."],
  sad: ["oMMCCCoCCoCCCMMo", "oMMCooCCCCooCMMo", "oMmCTCCBBCCCCmMo", ".omCTCCbbCCCCmo."],
  scarf: ["..oSSSSSSSSSSo..", "..ossSSssSSsso.."],
  body: [".oMocccossSoCoMo".slice(0, 16), "oMmoCCCoSSsoomMo", ".ooomCCCoooCooo.", "...oomMMMMmoo..."],
  wings: ["oMoCCCCCsSSCCoMo", "omooCCCCSSsCoomo", "...omCCCCCCmo...", "...oomMMMMmoo..."],
};
const back = {
  top: ["....ooMMMMoo....", "..ooMMrrrrMMoo..", ".oMMMrrrrrrMMMo.", ".oMMMMrrrrMMMMo.", "oMMMMMMMMMMMMMMo", "oMMMMMMMMMMMMMMo", "oMMMMmMMMMmMMMMo", "oMmMMMMMMMMMMmMo", ".ommMMMMMMMMmmo."],
  scarf: ["..oSSSSSSSSSSo..", "..osSsSSSsSsso.."],
  body: [".oMoMMMsSMMMoMo.", "oMmoMMmSSmMMomMo", ".ooommMFFMmmooo.", "...oomFYYFmoo..."],
};
const legs = { stand: [".....LL..LL.....", "................"], a: [".....LL.........", "................"], b: [".........LL.....", "................"], tuck: ["......L..L......", "................"] };
const side = {
  top: ["....ooMMMMoo....", "...oMMrrrrMMo...", "..oMMrrrrrrMMo..", "..oMMMMrrCCCCo..", ".oMMMMMCCCCCCCo."],
  open: [".oMMMMMCCCoCCCo.", ".oMMMMMCCWoCCBBo", ".oMMMMMCCCCCCBbo", "..omMMMCCPPCCoo."],
  blink: [".oMMMMMCCCCCCCo.", ".oMMMMMCCooCCBBo", ".oMMMMMCCCCCCBbo", "..omMMMCCPPCCoo."],
  scarf: ["..oSSSSSSSSSSo..", ".SosSsSSSsSSo..."],
  body: ["SsooMMMMCCCCCo..", "FooMMmmMMCCCCo..", "YFomMmmMMCCCo...", ".YYoomMMMMmoo..."],
};
const sideLegs = { stand: [".....LL.LL......", "................"], a: ["....LL....LL....", "................"], b: ["......LLL.......", "................"] };
export type Face = "down" | "up" | "right" | "left";
export type AshLook = "open" | "blink" | "happy" | "sad";
const seen = new Map<string, Sprite>();
export function ashFrame(face: Face, look: AshLook, step: 0 | 1 | 2 | 3, flame: boolean, wings = false): Sprite {
  const key = face + look + step + flame + wings, hit = seen.get(key); if (hit) return hit;
  let rows: string[];
  const cr = flame ? crest.a : crest.b, leg = (["stand", "a", "stand", "b"] as const)[step];
  if (face === "up") rows = [...flip(cr), ...back.top, ...back.scarf, ...back.body, ...legs[leg]];
  else if (face === "down") rows = [...cr, ...front.top, ...front[look], ...front.scarf, ...(wings ? front.wings : front.body), ...(wings ? legs.tuck : legs[leg])];
  else { rows = [...cr, ...side.top, ...side[look === "blink" ? "blink" : "open"], ...side.scarf, ...side.body, ...sideLegs[leg]]; if (face === "left") rows = flip(rows); }
  const s = sprite(rows, ASH); seen.set(key, s); return s;
}
/** Full-size fire wings for the one answer in a maroonillion. Feathers fan out from each shoulder. */
const wingPair = (from: number, to: number): Sprite => baked(100, 76, (c) => {
  const n = 7, ox = 44, oy = 44;
  for (let y = 0; y < 76; y++) for (let x = 0; x < 50; x++) {
    const dx = ox - x, dy = y - oy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), u = (a - from) / (to - from); if (u < 0 || u > 1) continue;
    const f = u * n, k = Math.floor(f), q = Math.abs(f - k - 0.5) * 2, len = (24 + 19 * Math.sin((1 - k / (n - 1)) * 1.9 + 0.35)) * (1 - 0.3 * q * q), z = r / len;
    if (z > 1) continue;
    const seam = q > 0.8 && z > 0.42, col = z > 0.92 ? P.r1 : seam ? P.r2 : z > 0.74 ? "#ff8a2b" : z > 0.5 ? P.y2 : z > 0.26 ? P.y3 : P.W;
    D(c, x, y, col); D(c, 99 - x, y, col);
  }
});
let wingSet: Sprite[] | null = null;
export const fireWings = (k: number) => { wingSet ??= [wingPair(-1.45, 0.25), wingPair(-1.0, 0.65), wingPair(-0.45, 1.05), wingPair(-1.0, 0.65)]; return wingSet[k & 3]; };

/* ---------- Everybody else ---------- */
export type Look = { h: string; hh: string; a: string; aa: string; b: string; s: string; bag?: string; hat?: string };
const H = {
  down: ["...KKKKKK...", "..KHHHHHHK..", ".KHHhHHHHHK.", ".KHHHHHHHHK.", ".KHSSSSSSHK.", ".KHSKSSKSHK.", ".KSSKSSKSSK.", "..KSSSSSSK..", "...KssssK..."],
  up: ["...KKKKKK...", "..KHHHHHHK..", ".KHHhHHHHHK.", ".KHHHHHHHHK.", ".KHHHHHHHHK.", ".KHHHHHHhHK.", ".KhHHHHHhhK.", "..KhHhHhhK..", "...KssssK..."],
  side: ["...KKKKKK...", "..KHHHHHHK..", ".KHHhHHHHHK.", ".KHHHHHHHSK.", ".KHHHHSSSSK.", ".KHHhSSKSSK.", "..KHsSSKSSK.", "..KKSSSSSK..", "....KssK...."],
};
const T = {
  down: ["..KAAAAAAK..", ".KAAAAAAAaK.", ".KAaAAAAaAK.", ".KSaAAAAaSK.", "..KKBBBBKK.."],
  up: ["..KGGGGGGK..", ".KAGGGGGGaK.", ".KAGGGGGGaK.", ".KSGGGGGGSK.", "..KKBBBBKK.."],
  side: ["...KAAAAK...", "..GGAAAAK...", "..GGAaAAK...", "..GGAaSAK...", "...KBBBBK..."],
};
const LG = {
  down: [["...KBKKBK...", "...KOKKOK..."], ["...KBKKOK...", "...KOK.KK..."], ["...KOKKBK...", "...KK.KOK..."]],
  side: [["....KBBK....", "....KOOK...."], ["...KBKBBK...", "..KOK.KOOK.."], ["....KBBK....", "....KOOK...."]],
};
const pal = (l: Look): Record<string, string> => ({ K: P.K, H: l.h, h: l.hh, S: l.s, s: l.s === P.skin ? P.p1 : l.s === P.skin2 ? P.b1 : P.b0, A: l.a, a: l.aa, B: l.b, O: P.b0, G: l.bag ?? l.a });
const cap = (s: Sprite, l: Look): Sprite => { if (!l.hat) return s; const c = s.img.getContext("2d")!; for (let x = 2; x < 10; x++) { for (let y = 1; y < 4; y++) if (!(y === 1 && (x < 3 || x > 8))) D(c, x, y, y === 1 ? P.l4 : l.hat); } D(c, 5, 0, l.hat); D(c, 6, 0, l.hat); return s; };
const cache = new Map<string, Sprite>();
/** 12x16 walker. step 0 stands, 1 and 2 stride. */
export function person(id: number, face: Face, step: 0 | 1 | 2): Sprite {
  const key = id + face + step, got = cache.get(key); if (got) return got;
  const l = LOOKS[id % LOOKS.length], k = face === "left" || face === "right" ? "side" : face;
  let rows = [...H[k], ...T[k], ...(k === "side" ? LG.side : LG.down)[step]];
  if (face === "left") rows = flip(rows);
  const s = cap(sprite(rows, pal(l)), l); cache.set(key, s); return s;
}
const SIT = ["..KAAAAAAK..", ".KAAAAAAAaK.", ".KSaAAAAaSK.", "KBBBSSSSBBBK", "KBBBBBBBBBBK", ".KOOKKKKOOK."];
export function sitting(id: number): Sprite {
  const key = "sit" + id, got = cache.get(key); if (got) return got;
  const l = LOOKS[id % LOOKS.length], s = cap(sprite([...H.down, ...SIT], pal(l)), l); cache.set(key, s); return s;
}
/** Face down on a book. */
export function asleep(id: number): Sprite {
  const key = "zz" + id, got = cache.get(key); if (got) return got;
  const s = sprite([
    ".....KKKKK...............", "....KHHHHHKKKKKKKK.......", "...KHHhHHHHKAAAAAAKKKKKK.", "...KHHHHHHHKAAAAAAaBBBBOK", "...KHHHHhhHKAaAAAAaBBBBOK", ".KKKSHHHhHKSAAAAAaaKKKBOK",
    "KWWWWSSWWWKSSKKKKKK...KK.", "KWWWWWWKWWWWWK...........", "KPPPPPPKPPPPPK...........", ".KKKKKKKKKKKK............"], { ...pal(LOOKS[id % LOOKS.length]), W: P.W, P: P.M });
  cache.set(key, s); return s;
}
export const LOOKS: Look[] = [
  { h: P.b0, hh: P.K, a: P.M, aa: P.r0, b: P.s0, s: P.skin, bag: P.y1 },
  { h: P.K, hh: P.b0, a: P.y2, aa: P.y1, b: P.s1, s: P.skin2, bag: P.blue },
  { h: P.y1, hh: P.b1, a: P.blue, aa: P.s0, b: P.b1, s: P.skin, bag: P.r2 },
  { h: P.K, hh: P.s0, a: P.g1, aa: P.g0, b: P.l1, s: P.skin, bag: P.b0 },
  { h: P.r2, hh: P.r1, a: P.l4, aa: P.l2, b: P.s0, s: P.skin, bag: P.g1 },
  { h: P.b0, hh: P.K, a: P.o2, aa: P.r2, b: P.plum, s: P.skin2, bag: P.s1 },
  { h: P.l2, hh: P.l1, a: P.b1, aa: P.b0, b: P.plum, s: P.skin, bag: P.b0 },          // the professor
  { h: P.b1, hh: P.b0, a: P.w2, aa: P.w1, b: P.s0, s: P.skin, bag: P.w1, hat: P.r1 }, // knit hat
  { h: P.K, hh: P.b0, a: P.r2, aa: P.r1, b: P.s0, s: "#7a4a38", bag: P.l2 },
  { h: P.b0, hh: P.K, a: P.W, aa: P.l3, b: P.W, s: P.skin, bag: P.W },                 // just married
  { h: P.K, hh: P.b0, a: P.K, aa: P.s0, b: P.K, s: P.skin2, bag: P.K },
];

/* ---------- Animals and small things ---------- */
const A = { K: P.K, a: P.b1, b: P.b0, l: P.o2, w: P.W, y: P.y2, o: P.o2, g: P.g1, G: P.g0, L: P.g4, d: P.l1, D: P.l2, r: P.r2, R: P.r1, p: P.p2, q: P.p1, s: P.s1, S: P.s0, M: P.M, u: P.blue, W: P.w3 };
const mk = (rows: string[]) => sprite(rows, A);
export const bits = () => ({
  squirrel: [mk([".KKK......", "KalaK.KK..", "KlalKKaaK.", ".KalKaaKaK", ".KaaaaaaaK", "..KaaaKKK.", "..KaaaaK..", "..KKKKKK.."]), mk(["..KKK.....", ".KalaK.KK.", ".KlalKaaaK", "..KaaaKaaK", ".KaaaaaaK.", ".KaaaaaK..", "KaKKKKaaK.", "KK....KKK."])],
  loot: [mk([".KKK.......", "KalaK.KK...", "KlalKKaaKKK", ".KalKaaKppK", ".KaaaaaaggK", "..KaaaKKppK", "..KaaaaKKK.", "..KKKKKK..."]), mk(["..KKK......", ".KalaK.KKKK", ".KlalKaappK", "..KaaaKaggK", ".KaaaaaappK", ".KaaaaaKKK.", "KaKKKKaaK..", "KK....KKK.."])],
  duck: [mk(["...KKK....", "..KgLgK...", "..KgKgooK.", "K.KwwwKK..", "KKaaaDDK..", "KDDaaDDDK.", ".KDDDDDK..", "..KKKKK..."]), mk(["....KKK...", "...KgLgK..", "...KgKgooK", "K..KwwKK..", "KKaaaDDK..", "KDDaaDDDK.", ".KDDDDDK..", "..KKKKK..."])],
  hen: [mk(["...KKK....", "..KaaaK...", "..KaKaooK.", "K.KaaaKK..", "KKbabaaK..", "KaababaaK.", ".KaaaaaK..", "..KKKKK..."])],
  turtle: [mk(["...KKKKK...", "..KgLgLgKK.", ".KgLGgGLKyK", ".KgGgLgGyyK", ".KKggggKKK.", "..KyK.KyK..", "...K...K..."]), mk(["...KKKKK...", "..KgLgLgK..", ".KgLGgGLgK.", ".KgGgLgGgK.", ".KKKKKKKKK."])],
  pigeon: [mk([".KKK...", "KsKsK..", "KddsKK.", "KDddddK", ".KKKKK.", "..r.r.."]), mk([".......", "KKK....", "KsssK..", "KDdddKK", "KKddddK", "..r.r.."])],
  dog: [mk(["..........KK..", "K.......KKaaKK", "KpK....KaaaaKK", ".KppKKKKaaKaaK", ".KpppppppaaaaK", "..KppppppppKK.", "..KpKKKKpppK..", "..KpK..KpKpK..", "..KKK..KKKKK.."]), mk([".K........KK..", "KpK.....KKaaKK", "KpK....KaaaaKK", ".KppKKKKaaKaaK", ".KpppppppaaaaK", "..KppppppppKK.", ".KppKKKKppKpK.", "KpK....KpKKpK.", "KKK....KKK.KK."])],
  gull: [mk(["KK......KK", "KwwK..KwwK", ".KDwwwwDK.", "...KwwoK..", "....KK...."]), mk(["..........", "...KKKK...", ".KwwwwwwK.", "KDKKwwoKDK", "K...KK...K"])],
  lily: mk([".gLLg..", "gLgLLg.", "gLLg...", ".gLLLg.", "..ggg.."]), lily2: mk([".gg.gg.", "gLLgLLg", "gLwpwLg", "gLLwLLg", ".gLLLg.", "..ggg.."]),
  book: mk(["KKKKKKK", "KwwKwwK", "KwwKwwK", "KMMKMMK", "KKKKKKK"]), sandwich: mk([".KKKKK.", "KppppqK", "KgrgrgK", "KqqqqqK", ".KKKKK."]),
  frisbee: mk([".KKKKK.", "KrrrrrK", ".KRRRK."]), football: mk([".KKKK.", "KaawaK", "KbaabK", ".KKKK."]),
  bench: mk(["KKKKKKKKKKKKKKKKKKKKKK", "KaaaaaaaaaaaaaaaaaaaaK", "KbbbbbbbbbbbbbbbbbbbbK", "KaaaaaaaaaaaaaaaaaaaaK", "KKKKKKKKKKKKKKKKKKKKKK", "KqppppppppppppppppppqK", "KaaaaaaaaaaaaaaaaaaaaK", "KKKKKKKKKKKKKKKKKKKKKK", ".KSK..............KSK.", ".KKK..............KKK."]),
  lamp: mk(["....K....", "...KKK...", "..KKKKK..", ".KwyyyyK.", ".KwyyyyK.", ".KyyyyqK.", "..KyyqK..", "..KKKKK..", "...KSK...", "...KsK...", "....K....", "....s....", "....s....", "....s....", "....s....", "....s....", "....s....", "....s....", "....s....", "....s....", "....s....", "....s....", "....s....", "...KsK...", "...KsK...", "..KKSKK..", "..KSSSK..", "..KKKKK.."].map((r) => r.replace(/^\.{4}s\.{4}$/, "...KsK..."))),
  bike: mk(["......KKK.......", ".KK....K....KK..", "..KKKKKKKKKKK...", "...K.R..R..K....", ".KKKKR.R.KKKKK..", "KK..KKRR.K...KK.", "K..d.KRRK..d..K.", "K.d.d.K.K.d.d.K.", "KK...KK..K...KK.", ".KKKKK....KKKK.."]),
  cup: mk([".KKK.", "KwwwK", "KMMMK", "KwwwK", ".KKK."]),
  couch: baked(44, 34, (c) => {
    const rows = [".............KKKKKKK........................", "............KSSSSSSSK.......................", ".............KKKSKKK........................", "............KwwwwwwwK.......................", "............KwKKwKKwK.......................", "............KwKKwKKwK.......................", ".............KwwKwwK........................", "..KKKKKKKKKKKKKwKwKKKKKKKKKKKKKKKKKKKKKKKK..", ".KrrrrrrrrrrKwKKwKKwKrrrrrrrrrrrrrrrrrrrrrK.", ".KrRRRRRRRRRKKwwwwwKKRRRRRRRKRRRRRRRRRRRRrK.", ".KrRRRRRRRRKwKKKwKKKwKRRRRRRKRRRRRRRRRRRRrK.", "KKKKRRRRRRRKwKwwwwwKwKRRRRRRKRRRRRRRRRRKKKKK", "KrrKRRRRRRRKKKKwwwKKKKRRRRRRKRRRRRRRRRRKrrRK", "KrrKKKKKKKKKKwwKKKwwKKKKKKKKKKKKKKKKKKKKrrRK", "KrrKrrrrrrrKwwKrrrKwwKrrrrrrKrrrrrrrrrrKrrRK", "KrrKKKKKKKKKwKKKKKKKwKKKKKKKKKKKKKKKKKKKrrRK", "KrrRRRRRRRRKwKRRRRRKwKRRRRRRRRRRRRRRRRRRrrRK", "KrRRRRRRRRRKwwKRRRRKwwKRRRRRRRRRRRRRRRRRRRRK", "KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK"];
    rows.forEach((r, j) => [...r].forEach((ch, i) => { const col = (A as Record<string, string>)[ch]; if (col) D(c, i, j, col); }));
  }),
});
export type Bits = ReturnType<typeof bits>;
