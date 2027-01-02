"""Sound for version B. A music box waltz at one bar a second, so that every bar is one tick of the clock. A minor while you think, C major when the words arrive.
python3 sound/styles/B.py <clips dir> <out.wav>"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from band import *
clips, dest = sys.argv[1:3]; b = Band(28.0, 180, clips); F = lambda n: n / 60; B = b.beat
def box(n, at, vol=0.085, pan=0.0):
    """A music box tooth: a sine with a hard, short partial on top."""
    f, k = hz(n), int(1.3 * SR); t = np.arange(k) / SR; x = (np.sin(2 * np.pi * f * t) * np.exp(-t * 4.2) + 0.45 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 11) + 0.25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 40)) * np.minimum(1, t / 0.002) * np.minimum(1, np.arange(k)[::-1] / 900)
    b.music.add(x, at, vol, pan); b.wet.add(x, at, vol * 0.5, -pan)
def wood(at, pitch=1.0, vol=0.34, pan=0.0, seed=2):
    """One wooden tile against another."""
    k = int(0.12 * SR); t = np.arange(k) / SR; x = np.sin(2 * np.pi * 620 * pitch * t) * np.exp(-t * 62) + 0.6 * np.sin(2 * np.pi * 1510 * pitch * t) * np.exp(-t * 95) + lp(noise(k, SR, seed), 5000) * np.exp(-t * 210) * 0.7; b.fx.add(x, at, vol, pan)
def tick(at, low=False, vol=0.2):
    k = int(0.05 * SR); t = np.arange(k) / SR; f = 1480 if low else 2100; b.fx.add(np.sin(2 * np.pi * f * t) * np.exp(-t * 120) + hp(noise(k, SR, 8), 3500) * np.exp(-t * 260) * 0.8, at, vol, 0.18 if low else -0.18)
def snow(at, vol=0.12): k = int(0.22 * SR); t = np.arange(k) / SR; b.fx.add(lp(noise(k, 14000, 61), 2400) * np.exp(-t * 15) * np.minimum(1, t / 0.01), at, vol)

# 1. Ten seconds. The clock's own five ticks come from the game's log; ours sit on the same frames before that.
S0 = b.clip("B-clock"); own = [s["t"] for s in S0["sounds"] if s["freq"] == 880]; off = own[0] % 1
wood(0, 0.8, 0.26, -0.2); wood(0.05, 1.0, 0.2, 0.2); box("A5", 0, 0.07); box("E5", 0, 0.07)
for i in range(10): tick(i + off if i else 0, vol=0.12 if i < 5 else 0.11); tick(i + off + 0.5, True, 0.10 if i < 5 else 0.15)
for t in S0["sounds"]: b.fx.add(app_tone(t), t["t"], 1.3 if t["freq"] == 880 else 4.2)   # five ticks, then three notes down when the time is up
BARS = [("A2", "C5", "E5"), ("A2", "C5", "E5"), ("F2", "C5", "A4"), ("F2", "C5", "A4"), ("D2", "D5", "F5"), ("D2", "D5", "F5"), ("E2", "B4", "E5"), ("E2", "B4", "G#4"), ("E2", "D5", "G#4")]
for i, (r, x, y) in enumerate(BARS):
    b.bass(r, i, 0.9 if i < 6 else 0.7, 0.17 + 0.008 * i)
    if i > 0: box(x, i + B, 0.068, -0.3); box(y, i + 2 * B, 0.068, 0.3)
    if i >= 6: b.bass(r, i + 2 * B, 0.5, 0.12)
for n, at in [("E5", 4), ("A5", 4.667), ("G5", 5), ("F5", 5.667), ("E5", 6), ("B5", 6.667), ("A5", 7), ("G#5", 7.667), ("B5", 8), ("D6", 8.667)]: box(n, at, 0.075, 0.1)
for i in range(6): b.pluck(["E4", "G#4", "B4", "D5", "E5", "G#5"][i], 9 + i / 6, 0.035 + i * 0.006, -0.3 + i * 0.12, 0.25)   # wound right up
for at, up in ((30, 0.84), (60, 0.94), (90, 1.05), (120, 1.12), (150, 1.12), (180, 1.26), (300, 1.12), (360, 0.84), (380, 1.26), (440, 0.94), (540, 1.05), (560, 1.12), (570, 0.84)): wood(F(at), up, 0.13, -0.3, at)   # the hops
wood(F(594), 0.7, 0.4); b.thud(F(594), 0.3)   # all six drop at once, and then nothing moves
for at in (240, 320, 400, 480): wood(F(at), 1.25, 0.16, -0.2, at); wood(F(at + 20), 0.92, 0.22, 0.15, at + 1)

# 2. The ladder. One bar to build the word, one to hear what it is worth. The game's own notes sit inside each chord.
RUNGS = [(660, 4, 10, "F2", ["A4", "C5"]), (780, 5, 30, "A2", ["C5", "E5"]), (900, 5, 60, "E2", ["B4", "E5"]), (1020, 4, 85, "G2", ["B4", "D5"]), (1140, 3, 100, "G2", [])]
UP = [1.0, 1.122, 1.26, 1.335, 1.498]
b.thud(F(660), 0.42); b.ring("C5", F(660), 0.07)
LOUD = [1.5, 1.7, 1.9, 2.1, 2.5]
for k, (at, n, pts, root, ch) in enumerate(RUNGS):
    s = F(at); snow(s + 0.05, 0.16)
    for i in range(n): wood(s + F(20 + i * 8), UP[i] * (1 + k * 0.05), 0.18, -0.4 + i * 0.16, 11 + i + k)
    if pts < 100: b.bass(root, s, 0.9, 0.2); b.bass(root, s + 2 * B, 0.5, 0.13)
    else: b.bass("G1", s, 2.6, 0.16); [b.music.add(snare(5 + i), s + i * B / 4 + B, 0.02 + i * 0.008, 0.05) for i in range(8)]
    h = s + 1.0; b.thud(h, 0.40); b.app(pts, h, LOUD[k]); [box(n, h + i * 0.075, 0.10, 0.2) for i, n in enumerate(["E5", "G5", "B5", "D6"][:k + 1]) if pts < 100]
    if pts < 100:
        b.bass(root, h, 0.9, 0.25)
        for j, c in enumerate(ch): box(c, h + (j + 1) * B, 0.06, 0.3 - 0.6 * j); b.pluck(c, h + (j + 1) * B, 0.026, 0.3)
        if k: b.music.add(hat(k), h + B, 0.07, 0.3); b.music.add(hat(k + 4), h + 2 * B, 0.07, 0.3)
        if k > 1: b.music.add(snare(k), h + 2 * B, 0.07)
# The hundred: everything, for two bars.
h = F(1200); [box(x, h, 0.13, p) for x, p in (("C6", -0.3), ("E6", 0), ("G6", 0.3))]; b.fx.add(hp(noise(int(0.09 * SR), SR, 77), 2500) * np.exp(-np.arange(int(0.09 * SR)) / SR * 45), h, 0.22); b.ring("C4", h, 0.12); b.ring("G4", h + 0.45, 0.06); b.fx.add(whoosh(1.1), h, 0.22)
for i, (r, c) in enumerate([("C2", ["E5", "G5", "B5", "D6"]), ("F2", ["A5", "C6", "E6", "C6"])]):
    b.bass(r, h + i, 0.9, 0.27); b.bass(r, h + i + 2 * B, 0.6, 0.18); b.pad([x[:-1] + str(int(x[-1]) - 1) for x in c[:3]], h + i, 0.95, 0.016); b.arp(c, h + i, 3, 0.03, 4)
    b.music.add(kick(), h + i, 0.4); b.music.add(snare(i), h + i + B, 0.11); b.music.add(snare(i + 2), h + i + 2 * B, 0.11); [b.music.add(hat(j), h + i + j * B / 2, 0.05, 0.3) for j in range(6)]
for n, at, l in [("G5", 0.667, 1), ("C6", 1, 1.5), ("B5", 1.5, 0.5), ("A5", 1.667, 1)]: b.lead(n, h + at, l, 0.06)

# 3. Your turn to answer: the band stops and the clock comes back.
q = F(1320); b.thud(q, 0.4); wood(q, 0.7, 0.28); snow(q, 0.14); wood(q + 1, 0.84, 0.15); wood(q + 1.05, 1.12, 0.09, 0.2)
for i, r in enumerate(["G2", "G2", "G2"]): b.bass(r, q + i, 2.4, 0.2); tick(q + i, vol=0.11); tick(q + i + 0.5, True, 0.15)
for n, at in [("D5", 0), ("G5", 0.333), ("B5", 0.667), ("A5", 1.0), ("F5", 1.333), ("D5", 1.667), ("G5", 2), ("F5", 2.333), ("B4", 2.667)]: box(n, q + at, 0.10, 0.1)

# 4. The board, and home.
e = F(1500); b.thud(e, 0.42); wood(e, 0.75, 0.42); wood(e + 0.04, 0.9, 0.3); b.ring("C4", e, 0.10)
for i, (r, c) in enumerate([("C2", ["E5", "G5"]), ("F2", ["A4", "C5"]), ("C2", [])]):
    b.bass(r, e + i, 0.9 if i < 2 else 2.4, 0.24)
    for j, x in enumerate(c): b.pluck(x, e + i + (j + 1) * B, 0.036, 0.3); b.music.add(hat(i + j), e + i + (j + 1) * B, 0.05, 0.3)
    if i < 2: b.music.add(kick(), e + i, 0.3)
b.pad(["E4", "G4", "C5"], e, 0.95, 0.014); b.pad(["F4", "A4", "C5"], e + 1, 0.95, 0.014); b.pad(["E4", "G4", "C5"], e + 2, 0.7, 0.014)
for n, at in [("G5", 0), ("E5", 0.333), ("C6", 0.667), ("A5", 1), ("G5", 1.333), ("D5", 1.667), ("C5", 2), ("E5", 2), ("C6", 2.333)]: box(n, e + at, 0.11, 0.1)
b.wind(0, 28.0, 0.05, 600); b.finish(dest, -13.4)
