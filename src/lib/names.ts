/** Leaderboard names: short, printable, and not a slur. People called Harshit or Nazir keep their names. */
const ANYWHERE = ["nigg", "niqq", "faggot", "fuck", "bitch", "whore", "hitler", "tranny", "retard", "pussy", "asshole"];
const WHOLE = new Set(("fag fags spic spics rape raped rapist cum dick cock chink chinks shit shits shitty shithead bullshit nazi nazis " +
  "kike kikes slut sluts cunt cunts penis kkk kys coon coons gook gooks").split(" "));
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "9": "g", "@": "a", $: "s", "!": "i", "ı": "i" };

export function cleanName(raw: unknown): string | null {
  const kept = String(raw ?? "").slice(0, 200).normalize("NFKC").replace(/[^\p{L}\p{N} _.'!?&-]|\p{Default_Ignorable_Code_Point}/gu, "").replace(/\s+/g, " ").trim();
  const s = [...kept].slice(0, 16).join("").trim(); // by character, so that none is cut in half
  if (!s) return null;
  const mixed = /\p{Script=Latin}/u.test(s) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(s); // look-alike letters
  const plain = s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[0134579@$!ı]/g, (c) => LEET[c]);
  const words = plain.split(/[^a-z]+/).filter(Boolean), tries = words.every((w) => w.length === 1) ? [words.join("")] : words;
  return mixed || tries.some((w) => WHOLE.has(w) || ANYWHERE.some((b) => w.includes(b))) ? "Anonymous Maroon" : s;
}
