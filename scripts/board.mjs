// Looks after the live board. Uses your own AWS sign-in (aws login), not the site's.
//   node scripts/board.mjs show 1                 everyone who finished day 1
//   node scripts/board.mjs hide 1 "Rude Name"     takes a name off the board, the score still counts
//   node scripts/board.mjs reports                guesses that players say should have counted
//   node scripts/board.mjs feedback               what day 0 testers thought
import { execFileSync } from "node:child_process";
const [cmd, day, who] = process.argv.slice(2), TABLE = process.env.TABLE ?? "maroonillion";
const aws = (op, ...args) => JSON.parse(execFileSync("aws", ["dynamodb", op, "--region", "us-east-2", "--table-name", TABLE, "--output", "json", ...args], { encoding: "utf8", maxBuffer: 1e9 }) || "{}");
/** Without the codes that a terminal would act on. */
const safe = (s) => s.replace(/[\p{Cc}\p{Bidi_Control}]+/gu, " ");
const rows = () => aws("query", "--key-condition-expression", "pk = :p", "--expression-attribute-values", JSON.stringify({ ":p": { S: `board#${Number(day)}` } })).Items
  .map((x) => ({ key: x.sk, name: x.name?.S ?? "", house: x.house?.S ?? "", score: Number(x.score.N) })).sort((a, b) => b.score - a.score);
if (cmd === "show" && day) console.table(rows().map(({ key, ...r }) => r));
else if (cmd === "hide" && day && who) {
  const found = rows().filter((r) => r.name === who);
  for (const r of found) aws("update-item", "--key", JSON.stringify({ pk: { S: `board#${Number(day)}` }, sk: r.key }), "--update-expression", "REMOVE #n", "--expression-attribute-names", '{"#n":"name"}');
  console.log(found.length ? `Hidden: ${found.length}` : "Nobody by that name");
} else if (cmd === "feedback") {
  const under = (pk) => aws("query", "--key-condition-expression", "pk = :p", "--expression-attribute-values", JSON.stringify({ ":p": { S: pk } })).Items;
  for (const x of under("feedback#0").sort((a, b) => a.at.S.localeCompare(b.at.S))) console.log(`${x.at.S.slice(0, 16).replace("T", " ")}  ${safe(x.text.S)}`);
  // Notes sent before each tester had a row of their own.
  for (const x of under("report#feedback")) console.log(`${x.n.N}x  ${safe(x.sk.S)}`);
} else if (cmd === "reports") {
  const items = aws("scan", "--filter-expression", "begins_with(pk, :r)", "--expression-attribute-values", '{":r":{"S":"report#"}}').Items;
  console.table(items.filter((x) => x.pk.S !== "report#feedback").map((x) => ({ prompt: x.pk.S.slice(7), guess: x.sk.S, n: Number(x.n.N) })).sort((a, b) => b.n - a.n));
} else console.log('Usage: board.mjs show <day> | hide <day> "<name>" | reports | feedback');
