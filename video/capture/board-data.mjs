// A sample board. The players are obviously invented; every score is a sum the game can really give.
import fs from "node:fs";
const day = Number(process.argv[3] ?? 1);
const P = [["Sleepy Duck", "Snell House", 700 - 85], ["Reg Rat", "Snell House", 545], ["Cold Cobb", "Snell House", 430], ["Ash", "Phoenix House", 600], ["Lantern Guy", "Phoenix House", 500], ["Snow Boot", "Phoenix House", 415], ["C Bench", "Hitchcock House", 585], ["Quad Goose", "Hitchcock House", 455], ["Moss", "Hitchcock House", 385], ["Late Metra", "Baker House", 520], ["Gargoyle 3", "Baker House", 430], ["Wet Sock", "Baker House", 360], ["Book Cart", "Dodd-Mead House", 485], ["Half a Bagel", "Dodd-Mead House", 370], ["Squirrel 12", "Dodd-Mead House", 345]];
const at = (i) => new Date(Date.parse("2027-01-05T14:00:00Z") + i * 6e4).toISOString();
const runs = P.map(([name, house, score], i) => ({ id: `r${i}`, day, player_id: `sample-player-${i}`, name, house, score, finished_at: at(i) }));
fs.mkdirSync(`${process.argv[2]}/.data`, { recursive: true }); fs.writeFileSync(`${process.argv[2]}/.data/db.json`, JSON.stringify({ runs, picks: [], reports: {} }));
