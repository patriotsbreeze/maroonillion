// Usage: node scripts/validate-content.mjs content/raw/campus.json [...]
import fs from "node:fs";
export const norm = (s) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ")
    .replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/^the /, "");
let bad = 0;
const err = (m) => { bad++; console.log("ERROR " + m); };
const warn = (m) => console.log("warn  " + m);
const ids = new Set();
const files = process.argv.slice(2);
if (!files.length) files.push(...["campus", "academics", "lore", "people", "hydepark", "chicago", "wildcard", "warmup", "day0"].map((k) => `content/verified/${k}.json`));
for (const file of files) {
  let list;
  try { list = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { err(`${file}: ${e.message}`); continue; }
  for (const p of list) {
    const at = `${p.id}`;
    if (!p.id || ids.has(p.id)) err(`${at}: missing or duplicate id`);
    ids.add(p.id);
    if (/placeholder/i.test(JSON.stringify(p))) err(`${at}: still a placeholder`);
    if (!/^Name /.test(p.prompt || "")) err(`${at}: prompt must start with "Name "`);
    if ((p.prompt || "").length > 78) err(`${at}: prompt too long (${p.prompt.length})`);
    if ((p.hint || "").length > 64) err(`${at}: hint too long`);
    if (!p.rule) err(`${at}: no rule`);
    if (!p.sources?.length) err(`${at}: no sources`);
    if ((p.answers || []).length < 8) err(`${at}: only ${p.answers?.length ?? 0} answers`);
    const seen = new Map(), tiers = {};
    for (const x of p.answers || []) {
      if (![10, 30, 60, 85, 100].includes(x.tier)) err(`${at}/${x.a}: bad tier ${x.tier}`);
      tiers[x.tier] = (tiers[x.tier] || 0) + 1;
      if (!x.src?.length || x.src.some((i) => !p.sources?.[i])) err(`${at}/${x.a}: bad src`);
      if ((x.note || "").length > 120) err(`${at}/${x.a}: note too long`);
      if (/—|–/.test((x.note || "") + p.prompt + (p.hint || ""))) err(`${at}/${x.a}: dash in copy`);
      for (const k of new Set([x.a, ...(x.aliases || [])].map(norm))) {
        if (!k) err(`${at}/${x.a}: empty alias`);
        if (seen.has(k) && seen.get(k) !== x.a) err(`${at}: "${k}" matches both ${seen.get(k)} and ${x.a}`);
        seen.set(k, x.a);
      }
    }
    for (const t of [10, 30, 60, 85, 100]) if (!tiers[t]) err(`${at}: no answer in tier ${t}`);
    if ((tiers[10] || 0) > 5) warn(`${at}: ${tiers[10]} answers in tier 10`);
    console.log(`ok    ${at.padEnd(34)} ${String(p.answers?.length).padStart(3)} answers  ${JSON.stringify(tiers)}`);
  }
}
console.log(bad ? `\n${bad} errors` : "\nclean"); process.exit(bad ? 1 : 0);
