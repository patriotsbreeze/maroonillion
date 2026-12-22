import { mix } from "@/pixel/kit";

/**
 * The whole walk is drawn in named colours. Each name has a value for eight moments between 6 a.m. and
 * sunrise, one per station, so one drawing can be recoloured for any time of the morning.
 */
type Five = [night: string, indigo: string, rose: string, peach: string, gold: string];
const TABLE = {
  ink:  ["#121432", "#1a1740", "#2b1f4c", "#3a2750", "#432a4c"],
  st0:  ["#262a56", "#363264", "#51406f", "#6d5682", "#83688a"],
  st1:  ["#363b6a", "#4b4578", "#745686", "#9a7391", "#b48a8c"],
  st2:  ["#4a5080", "#645b8f", "#a3728f", "#cc9a96", "#e6bd8c"],
  st3:  ["#69709c", "#8a80aa", "#d899a0", "#f6caa4", "#ffe6b0"],
  rf0:  ["#2c1c3e", "#3c2449", "#592a4d", "#6e3452", "#7e3c50"],
  rf1:  ["#432a4c", "#57314f", "#87395a", "#a54a54", "#b95248"],
  rf2:  ["#5b3a58", "#71425f", "#b05260", "#d56a56", "#ea8050"],
  sn0:  ["#2b3a72", "#3d3b7c", "#574a88", "#7a6ba6", "#8f90c4"],
  sn1:  ["#3f5190", "#545299", "#7f64a2", "#a88cb8", "#c4b2cb"],
  sn2:  ["#5a70ae", "#726fb4", "#b482b2", "#e2b2ba", "#fbdca2"],
  sn3:  ["#88a0d4", "#9f9bd6", "#eeb0bf", "#ffdcc0", "#fff4cc"],
  gl0:  ["#151a42", "#221f52", "#3c2f66", "#57497f", "#5f6c9c"],
  gl1:  ["#26305f", "#353172", "#6a4a80", "#a37e9c", "#a9bfd4"],
  lit0: ["#c97a35", "#c97a40", "#d98450", "#e59a5c", "#efb468"],
  lit1: ["#ffb84e", "#ffba58", "#ffc06a", "#ffcf80", "#ffdf96"],
  lit2: ["#ffe59a", "#ffe49c", "#ffe6ac", "#fff0c0", "#fff6d2"],
  bk0:  ["#1b1836", "#241c42", "#38264c", "#4a3050", "#52344a"],
  bk1:  ["#2c274c", "#382e5a", "#553a5e", "#6f4a5e", "#7c5250"],
  bk2:  ["#433d68", "#524676", "#7f5674", "#a57470", "#b98664"],
  ir0:  ["#0f1230", "#17163a", "#241c44", "#2e2348", "#332848"],
  ir1:  ["#2f3a63", "#3c3b6e", "#5f4c7c", "#80668a", "#8c7a8e"],
  ic0:  ["#2f4d86", "#3f4c92", "#6a5c9e", "#8f86bc", "#86a6cc"],
  ic1:  ["#4b71aa", "#5d70b4", "#9a7cb6", "#cda6c4", "#bcd2dc"],
  ic2:  ["#83aed8", "#8d9fd8", "#dfa4c4", "#fbd6cc", "#fbf0d4"],
  ev0:  ["#152b45", "#1f2b50", "#2f3054", "#3d4660", "#3f5a5c"],
  ev1:  ["#22405a", "#2f4064", "#4c4668", "#5f6a72", "#67866c"],
  cu0:  ["#1f4354", "#2c4662", "#4a5474", "#587a84", "#5a8f86"],
  cu1:  ["#356474", "#456680", "#75788c", "#8fb0a2", "#96c6a4"],
  br0:  ["#331f3e", "#432648", "#5e2e50", "#793f56", "#8a4a50"],
  br1:  ["#4b2d4c", "#5e3656", "#87415c", "#aa5b5e", "#c0695a"],
  fa0:  ["#141d47", "#252259", "#5c437f", "#a37aa4", "#b9a5bd"],
  fa1:  ["#1a2553", "#2e2967", "#6e4b88", "#b586a6", "#cdb4bf"],
  mi0:  ["#19204c", "#28245a", "#4d3a72", "#79608f", "#93789a"],
  mi1:  ["#232c5c", "#352f6b", "#634681", "#96759a", "#b28f9e"],
  mi2:  ["#33406f", "#48417d", "#865a8c", "#c096a2", "#d9b8a4"],
  wa0:  ["#0f1c44", "#1d2258", "#4a3c7c", "#6a6aa6", "#5a86b4"],
  wa1:  ["#17295a", "#2b2f6e", "#76548f", "#9f87b4", "#84aac6"],
  wa2:  ["#24407a", "#434389", "#b57099", "#e3a9a4", "#ffd98e"],
  cl0:  ["#161f4a", "#2f2b68", "#a3568a", "#e09a98", "#f3c39c"],
  cl1:  ["#1f2a59", "#403878", "#e8848f", "#ffc79c", "#fff0c0"],
} satisfies Record<string, Five>;
export type Name = keyof typeof TABLE;
export const NAMES = Object.keys(TABLE) as Name[];

const AT = [0, 3, 5, 6, 7];
const five = (v: readonly string[], k: number) => {
  let i = 0; while (i < 3 && k > AT[i + 1]) i++;
  return mix(v[i], v[i + 1], (k - AT[i]) / (AT[i + 1] - AT[i]));
};
/** Colour of a named material at time k, 0 (night) to 7 (sunrise). */
export const named = (n: Name, k: number) => five(TABLE[n], k);

const AIR = ["#1a2560", "#352e78", "#9a4c7c", "#f0a08c", "#ffd48c"], THICK = [0.4, 0.34, 0.2, 0.1, 0.06];
/** Any plain daylight colour as it looks at time k. For animals, coats and scarves. */
export const inAir = (hex: string, k: number) => {
  let i = 0; while (i < 3 && k > AT[i + 1]) i++;
  const f = (k - AT[i]) / (AT[i + 1] - AT[i]);
  return mix(hex, mix(AIR[i], AIR[i + 1], f), THICK[i] + (THICK[i + 1] - THICK[i]) * f);
};

/** Sky from the top of the window to the horizon. */
export const SKY: string[][] = [
  ["#090d28", "#0b1130", "#0e1639", "#121d45", "#172652", "#1e3160", "#273f70", "#33507f"],
  ["#0b0f2e", "#0e1337", "#131a42", "#19234f", "#212d5d", "#2b3a6c", "#384a7c", "#495c8a"],
  ["#100f34", "#15143e", "#1c1c4b", "#26265a", "#32326a", "#424079", "#555087", "#6b6192"],
  ["#15143f", "#1b194b", "#252159", "#322a69", "#433579", "#594388", "#735394", "#8f669c"],
  ["#1d1a4b", "#28215b", "#38296c", "#4d347c", "#67418a", "#855094", "#a7639a", "#c97b9d"],
  ["#2c2763", "#3d3074", "#563b84", "#754991", "#985a98", "#bd6e98", "#de8593", "#f7a28e"],
  ["#48529a", "#6266a8", "#847bb0", "#a98fb0", "#cda2a9", "#ebb09c", "#fbc593", "#ffdc9c"],
  ["#3f74b8", "#5f90c8", "#8daace", "#bfb3c4", "#e8ac9f", "#fd9f77", "#ff9257", "#ffa94f"],
];
