import type { Ctx, Sprite } from "@/pixel/kit";
import { Art, type Ink } from "./art";

/** A drawing that is recoloured with the hour: two neighbouring hours are laid over each other. */
export class Tint {
  private made: Sprite[] = [];
  constructor(private art: Art) {}
  get w() { return this.art.w; } get h() { return this.art.h; }
  key(k: number) { return (this.made[k] ??= this.art.at(k)); }
  has(k: number) { return !!this.made[k]; }
  /** Draws with the art's own origin at x,y. */
  draw(c: Ctx, x: number, y: number, d: number, flip = false) {
    const k = Math.min(6, Math.floor(d)), f = d - k, X = Math.round(x), Y = Math.round(y) - this.art.oy;
    const go = (s: Sprite) => { if (!flip) return c.drawImage(s.img, X - this.art.ox, Y); c.save(); c.translate(X + this.art.ox, Y); c.scale(-1, 1); c.drawImage(s.img, 0, 0); c.restore(); };
    if (f < 0.996) go(this.key(k));
    if (f > 0.004) { const g = c.globalAlpha; c.globalAlpha = f < 0.996 ? g * f : g; go(this.key(k + 1)); c.globalAlpha = g; }
  }
}
type Pal = Record<string, Ink>;
/** Rows of characters, feet at the bottom centre, with a dark outline added around them. */
const cut = (rows: string[], pal: Pal, outline = true) => {
  const w = Math.max(...rows.map((r) => r.length)) + 2, h = rows.length + 2, a = new Art(w, h, w >> 1, h - 1);
  a.rows(1 - (w >> 1), 2 - h, rows, pal); if (outline) a.edge(-(w >> 1), 1 - h, w - (w >> 1) - 1, 0);
  return new Tint(a);
};
const LEGS = [
  ["..qQq.qQq....", "..qQq.qQq....", "..QqQ.QqQ....", "..bbb.bbb....", "..bbbbbbbb..."],
  ["..qQqqQq.....", ".qQq..qQq....", ".QqQ...QqQ...", "bbb....bbb...", "bbbb...bbbb.."],
  ["...qQqQq.....", "...qQqQ......", "...QqQq......", "...bbbb......", "...bbbbb....."],
];
const HEAD = ["....ppp......", "...hhhhhh....", "..hhhhhhhh...", "..HHHHHHHH...", "..kkccccc....", "..kccecec....", "..kccccco....", "...kcccc....."];
const COAT = ["..SSSSSSS....", ".sSSSSSSS....", ".Sjjjjjjj....", ".jjjjjjjjj...", ".jjJjjjjjm...", ".jjJjjjjmm...", ".jjJjjjjj....", "..jjjjjjj...."];
const WRAP = ["...WWWWWW....", "..WWWWWWWW...", ".WWWWWWWWWW..", ".WWWkkcccW...", ".WWkccecec...", ".WWkcccccc...", ".WWWkcccc....", ".WVWWWWWWW...", ".WVWWWWVWWW..", ".WWVWWVWWWW..", ".WWWVWWWVWW..", ".WVWWWWWWVW..", ".WWVWWVWWWW..", ".WWWVWWWWVW..", "..WWWWWWWW..."];
const MUG = [...COAT.slice(0, 4), ".jjJjjjjmyy..", ".jjJjjjmmyyy.", ".jjJjjjj.yy..", "..jjjjjjj...."];
const skin = ["#e8b48c", "#8a5638", "#c98f63", "#f0cba6"] as const;
const folk = (top: string[], pal: Pal) => LEGS.map((l) => cut([...top, ...l], { e: "#241a2c", o: "#b8604e", ...pal }));

/** Sun salutation in a blanket, facing right: arms up, fold, plank, look up. Then the way back. */
const stretch = (coat: Ink, dark: Ink, trousers: Ink, hat: Ink, face: Ink, wrap: Ink) => {
  const make = (f: (a: Art) => void) => { const a = new Art(38, 40, 16, 38); f(a); a.edge(-16, -38, 21, 0); return new Tint(a); };
  const boot = "#33283e", eye = "#241a2c";
  const head = (a: Art, x: number, y: number) => { a.r(x + 1, y, 6, 1, hat); a.r(x, y + 1, 8, 2, hat); a.r(x, y + 3, 8, 1, dark); a.p(x + 3, y - 1, dark); a.r(x + 1, y + 4, 7, 3, face); a.r(x + 1, y + 4, 2, 2, boot); a.p(x + 5, y + 5, eye); a.p(x + 7, y + 5, eye); a.r(x + 2, y + 7, 5, 1, face); };
  const legs = (a: Art, x: number) => { a.r(x, -8, 3, 7, trousers); a.r(x + 4, -8, 3, 7, trousers); a.r(x, -2, 4, 2, boot); a.r(x + 4, -2, 4, 2, boot); };
  return [
    make((a) => { a.r(-6, -18, 3, 13, wrap); a.r(-7, -14, 2, 9, wrap); a.r(-6, -10, 3, 1, dark); legs(a, -3); a.r(-3, -17, 8, 10, coat); a.r(-3, -17, 2, 10, dark); a.line(-4, -17, -5, -25, dark, 2); a.line(-5, -25, -1, -30, dark, 2); a.line(5, -17, 7, -25, coat, 2); a.line(7, -25, 3, -30, coat, 2); head(a, -3, -25); a.r(0, -32, 3, 3, face); a.p(1, -33, face); }),
    make((a) => { legs(a, -7); a.r(-7, -15, 9, 8, coat); a.r(-7, -8, 7, 1, dark); a.r(-8, -17, 10, 3, wrap); a.r(0, -16, 5, 4, wrap); a.r(2, -13, 5, 7, coat); a.line(7, -12, 9, -3, coat, 2); a.r(9, -2, 3, 2, face); a.r(3, -7, 5, 4, face); a.r(3, -4, 6, 3, hat); }),
    make((a) => { for (let i = 0; i < 12; i++) a.r(-14 + i, -4 - (i >> 2), 1, 3, trousers); for (let i = 0; i < 12; i++) { a.r(-3 + i, -8 - (i >> 2), 1, 5, coat); a.r(-3 + i, -10 - (i >> 2), 1, 2, wrap); } a.r(-15, -3, 2, 3, boot); a.r(6, -7, 2, 7, dark); a.r(6, -1, 4, 1, face); head(a, 8, -16); }),
    make((a) => { a.r(-14, -4, 14, 3, trousers); a.r(-15, -3, 2, 3, boot); for (let i = 0; i < 8; i++) { a.r(-1 + i, -5 - Math.round(i * 1.3), 3, 6, coat); a.r(-2 + i, -6 - Math.round(i * 1.3), 2, 4, wrap); } a.r(6, -9, 2, 9, dark); a.r(6, -1, 4, 1, face); head(a, 4, -24); }),
  ];
};
const skater = (coat: Ink, scarf: Ink, hat: Ink, face: Ink, only?: string[]) => {
  const top = ["....hhhhh....", "...hhhhhhh...", "...HHHHHHH...", "...kcccec....", "...kccccc....", "sSSSSSSSS....", ".sSSjjjjj....", "mjjjjjjjjjjm.", "...jjjjjj....", "...jjjjjj...."];
  const pal = { h: hat, H: scarf, k: "#33283e", c: face, e: "#241a2c", S: scarf, s: scarf, j: coat, m: "#f1e2c6", q: "#3d4468", b: "#e8e0d2", i: "#241a2c" } satisfies Pal;
  if (only) return [cut([...top, ...only], pal)];
  return [["....qqqq.....", "....qq.qq....", "...qq...qq...", "..bb....bb...", ".ii....iiii.."], ["....qqq......", "...qqqq......", ".qqq.qq......", "bb...bb......", "i...iiii....."]].map((l) => cut([...top, ...l], pal));
};
const DOG = ["...........oo....", "n.........oBBo...", "Bn........oBBBB..", ".B.......nnBeBBn.", ".BBBBBBBBnnBBBBB.", "..BBBBBBBrRBBB...", "..BBBBBBBRrB.....", "..BCCCCBBBB......"];
const DUCK = ["....GGGG...", "....GeGGyy.", "....GGGGy..", "....ccc....", "B...BBB....", "BBBBBBBB...", ".BbbbBBB...", ".BBbbBB...."];
const LING = ["..YYY..", "..YeYy.", "..YYY..", "YYYYY..", ".YYYY.."];
const SQ = ["..qq.........", ".qqqq...q.q..", "qqqqqq..qqqq.", "qqQqqq..qeqq.", "qqQQqq.qqqqqn", ".qqQqqqqcc...", "..qqqqqqccn..", "...qqqqqcc..."];
const duckPal = { G: "#2f7a56", e: "#f1e2c6", y: "#f0b23a", c: "#f1e2c6", B: "#9a7350", b: "#6e4c38" } satisfies Pal;
const with2 = (rows: string[], a: string[], b: string[], pal: Pal) => [cut([...rows, ...a], pal), cut([...rows, ...b], pal)];

export type Extra = { at: number; back: number; bob: number; frames: Tint[]; hop: number };
export function cast() {
  const pj = folk([...HEAD, ...COAT], { p: "#f1e2c6", h: "#a01c2f", H: "#f1e2c6", k: "#33222a", c: skin[2], S: "#e8b53e", s: "#c08a26", j: "#4a5a86", J: "#374468", m: "#a01c2f", q: "#c8dcee", Q: "#c25a68", b: "#7a5236" });
  const wrap = folk(WRAP, { W: "#b9455a", V: "#f1d9b0", k: "#1f1820", c: skin[1], q: "#5a6a4e", Q: "#7c8c66", b: "#33283e" });
  const wrap2 = folk(WRAP, { W: "#3f7d74", V: "#e8b53e", k: "#33222a", c: skin[3], q: "#4a5a86", Q: "#374468", b: "#7a5236" }), wrap3 = folk(WRAP, { W: "#d9a23c", V: "#f6e2b0", k: "#1f1820", c: skin[2], q: "#6b4a86", Q: "#523a68", b: "#33283e" });
  const sat = skater("#3f7d74", "#e8b53e", "#33283e", skin[1], ["..qqqqqqqb...", ".qqqqqqqqbbi.", "........iiii."]);
  const prof = folk([...HEAD.slice(1), ...MUG], { h: "#c8c6d4", H: "#a5a2b4", k: "#c8c6d4", c: skin[3], S: "#3f7d5a", s: "#2c5c42", j: "#80603f", J: "#5e452e", m: skin[3], y: "#f1e2c6", q: "#4b4658", Q: "#4b4658", b: "#33283e" });
  const dog = with2(DOG, ["..B.B...B.B......", "..B.B...B.B......"], ["..BB.....BB......", ".B..B...B..B....."], { o: "#6e4a30", B: "#c98d54", C: "#f1dcb8", n: "#4b3226", e: "#241a2c", r: "#a01c2f", R: "#d84a50" });
  const duck = with2(DUCK, ["...y.y....."], ["..y...y...."], duckPal);
  const sq = with2(SQ, ["...qq..qq...."], ["..qq....qq..."], { q: "#a3623c", Q: "#d79a62", e: "#241a2c", c: "#f1dcb8", n: "#7a4630" });
  const ling = with2([...LING.map((r) => r + ".........."), ].map((r, i) => r.slice(0, 8) + LING[i]), ["..y.y....y.y.."], [".y..y...y..y.."], { Y: "#f0cf6a", e: "#241a2c", y: "#e0862c" });
  const sled = with2(["......ooooo.......", ".....gGgGgGg..GG..", "....gGgGgGgGgGeGG.", "....GgGgGgGgrRGG..", "....gggggggggRr...", "wwwwwwwwwwwwwwwwww", "..b...b....b...bb.", ".bbbbbbbbbbbbbbb.."], [], [], { o: "#2f5f46", g: "#3f7d5a", G: "#7fb878", e: "#241a2c", r: "#a01c2f", R: "#d84a50", w: "#c08a4c", b: "#6e4a30" });
  const parade: Extra[] = [
    { at: 55, back: 21, bob: 9, frames: sq, hop: 4 }, { at: 130, back: 36, bob: 7, frames: duck, hop: 3 }, { at: 205, back: 52, bob: 5, frames: pj, hop: 4 }, { at: 290, back: 71, bob: 8, frames: dog, hop: 5 },
    { at: 370, back: 92, bob: 0, frames: sled, hop: 2 }, { at: 445, back: 110, bob: 5, frames: wrap, hop: 3 }, { at: 525, back: 127, bob: 5, frames: prof, hop: 2 }, { at: 610, back: 146, bob: 9, frames: ling, hop: 4 },
  ];
  return {
    parade,
    yoga: [stretch("#a03c50", "#7a2a40", "#3d4468", "#e8b53e", skin[0], "#5f7fb4"), stretch("#3f7d74", "#2c5a58", "#5a4a68", "#f1e2c6", skin[1], "#d98a4a"), stretch("#d99a3c", "#ab7029", "#37405e", "#a01c2f", skin[2], "#8a5a86"), stretch("#5a6ea6", "#414f80", "#4b3a4a", "#d8604e", skin[3], "#c9526a")],
    skaters: [skater("#a01c2f", "#f1e2c6", "#a01c2f", skin[2]), skater("#3f7d74", "#e8b53e", "#33283e", skin[1]), skater("#e0a03c", "#4a5a86", "#4a5a86", skin[0]), skater("#6b4a86", "#cf5a60", "#f1e2c6", skin[3])],
    sat: sat[0], watch: [wrap2[0], wrap3[0]],
    gull: with2(["ww.....ww", "..ww.ww..", "....w...."], [], [], { w: "sn2" })[0], goose: [cut(["n......", ".nn....", "..nnnnn", "...nn.."], { n: "bk0" }, false), cut(["..nnnnn", "..nnn..", ".nn....", "n......"], { n: "bk0" }, false)],
  };
}
