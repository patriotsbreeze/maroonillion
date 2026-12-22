# Maroonillion content spec

Maroonillion is a daily inverse-trivia game about UChicago, in the Krillion format. Seven prompts a
day, 25 seconds each. Any valid answer scores; the more obscure it is, the more it scores. Players
are UChicago students typing fast on phones. Season: Winter Quarter 2027 (day 1 is Jan 5, 2027).

One JSON file per category: `content/raw/<category>.json`, an array of prompts:

```json
{
  "id": "campus-library",
  "category": "campus",
  "prompt": "Name a UChicago library.",
  "hint": "Open or closed, as long as it was one.",
  "rule": "Any library run by the University of Chicago Library, plus Harper reading room.",
  "sources": [{ "url": "https://www.lib.uchicago.edu/...", "title": "Library locations" }],
  "answers": [
    { "a": "Regenstein Library", "tier": 10, "aliases": ["the reg", "regenstein", "reg"], "src": [0] },
    { "a": "Eckhart Library", "tier": 85, "aliases": ["eckhart"], "src": [0], "note": "Math library, closed ..." }
  ]
}
```

## Fields
- `prompt`: under 70 characters, starts with "Name", reads instantly. Must sound like a student wrote it.
- `hint`: optional, under 60 characters, only if scope is ambiguous.
- `rule`: the exact inclusion test. A verifier uses it to accept or reject answers.
- `sources`: pages actually opened. No made-up URLs. Prefer official or primary pages.
- `src`: indexes into `sources` that support THIS answer satisfying the rule.
- `note`: optional, under 110 characters, shown after the answer is revealed. Only facts that a cited
  source states. Funny through specificity, not through jokes. No em dashes. Include for about a third.
- `aliases`: lower case, what a rushed student really types: nicknames, acronyms, last names, missing
  "hall"/"library", common misspellings that fuzzy matching (edit distance 1-2) would not catch.
  Never an alias that fits two answers of the same prompt.

## Tiers (how many players would say it; judge from a UChicago undergrad's point of view)
- 10  the first thing most people say
- 30  common, most students know it
- 60  you have to think
- 85  few people would come up with it
- 100 almost nobody. Real, but deep

Every prompt needs at least one answer in each of 10, 30, 60, 85 and 100.
Aim for 1-3 tens, 3-6 thirties, and a long tail.

## What makes a good prompt
- **The answer list can be complete.** A right answer that we reject is the worst bug in the game. Choose
  sets with an authoritative list (majors, houses, laureates, L stations) or a rule tight enough to
  enumerate. If a set is open-ended, narrow the prompt until it is enumerable.
- At least 8 valid answers, ideally 12-60. Include EVERY valid member, not a sample.
- Specific to UChicago, Hyde Park or Chicago.
- True as of January 2027. Things that close, move or get renamed need a current source, or a prompt
  that says "past or present".

## Never
- Private people, current students by name, rumours, or anything about crimes, deaths or health.
- An answer that you know but could not source. Leave it out and list it in your report.
- Text copied from sources. Facts only, in our words.
