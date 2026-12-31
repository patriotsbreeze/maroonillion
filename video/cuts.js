// What each cut asks, answers and says. The pictures come from the real game, so every answer here must be in content/verified.
// `before` are the guesses played off camera to get to a question.
export const CUTS = {
  // Before launch: day 0, open to everybody. Shows 3 of its 7 questions, and answers to 2.
  day0: {
    site: 3201,
    hook: { q: ["Name a Catholic pope."], low: "Leo", high: "Hyginus", highPos: 233 },
    ladder: [["Leo", 10], ["Benedict", 30], ["Urban", 60], ["Valentine", 85], ["Hyginus", 100]],
    tryBefore: [], obvious: "candles", rare: "a reactor", rarePos: 100,
    turnBefore: ["ottoman", "stars", "love", "evaristus", "fries"],
    share: { title: "Maroonillion #0", low: 70, max: 700, n: 7 },
    end: ["Day 0 is open now.", "Day 1 is January 5."],
  },
  // Launch day. Spoils day 1, so it must not go out before January 5.
  day1: {
    site: 3203,
    hook: { q: ["Name a major", "in the College."], low: "Economics", high: "Archaeology", highPos: 233 },
    ladder: [["Economics", 10], ["Physics", 30], ["Linguistics", 60], ["Human Rights", 85], ["Archaeology", 100]],
    tryBefore: [], obvious: "the reg", rare: "southern asia", rarePos: 100,
    turnBefore: ["ida noyes", "medieval studies", "james angell", "stephen smale", "hyatt place bar"],
    share: { title: "Maroonillion #1", low: 70, max: 700, n: 7 },
    end: ["New questions every midnight.", "Seven a day. 25 seconds each."], endTall: ["New questions", "every midnight."],
  },
};
/** Frames at 60 a second. 120 beats a minute, so a beat is 30 frames and every cut lands on one. */
export const T = { hook: 0, ladder: 180, title: 300, one: 390, two: 630, walk: 930, sun: 1200, share: 1320, cup: 1500, worlds: 1650, turn: 1860, end: 2010, stop: 2220 };
export const WORLDS = [["elevator", 0, 90], ["descent", 90, 60], ["quad", 150, 60]];
/** Moments inside the two tries, in frames from the start of each. */
export const ONE = { type: 54, typed: 108, yes: 120, back: 204 }, TWO = { type: 12, typed: 72, ask: 90, yes: 180 };
