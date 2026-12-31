"""Version C: a slow three in D minor that turns to F major when the sun comes up. 75 bpm, so a beat is 48 frames. Bells, pads that breathe, snow, wind.
python3 sound/styles/C.py <clips> <out.wav>"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); from band import *
from PIL import Image
clips, dest = sys.argv[1], sys.argv[2]; b = Band(42 * 0.8, 75, clips); B = 0.8; F = lambda n: n / 60; Q = lambda k: k * B
CUT = dict(gate=0, ducks=4, pond=7, bench=10, bird=12, window=16, choir=18, chapel=20, midway=23, dawn=25, end=38)
FROM = dict(dawn=48)   # the clip frame a shot starts on

# ---- Voices ----
def bell_(n, beat, vol=0.10, pan=0.0, len_=3.6):  # the game's bell, with a soft wooden start so that it speaks on a phone
    f = hz(n); x = bell(f, len_); k = int(0.5 * SR); t = np.arange(k) / SR; m = np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 14) * 0.35 * np.minimum(1, t / 0.003); x[:k] += m
    b.music.add(x, Q(beat), vol, pan); b.wet.add(x, Q(beat), vol * 1.1, -pan)
def breath_(names, beat, beats, vol=0.017, depth=0.45, bright=1500):  # a pad that swells twice a beat
    for i, n in enumerate(names):
        for det, pan in ((0.9975, -0.7), (1.0025, 0.7)):
            k = int((beats * B + 0.9) * SR); t = np.arange(k) / SR; p = 1 - depth * (0.5 + 0.5 * np.cos(2 * np.pi * t / (B / 2)))
            x = lp(pulse(hz(n) * det, k, 0.5), bright) * p * np.minimum(1, t / 0.35) * np.where(t > beats * B, np.exp(-(t - beats * B) / 0.22), 1) * np.minimum(1, t[::-1] / 0.1); b.music.add(x, Q(beat), vol, pan * (0.5 + 0.15 * i))
def low(n, beat, beats, vol=0.20): k = int((beats * B + 0.5) * SR); x = note("tri", hz(n), beats * B * 0.95, a=0.03, d=2.2, sus=0.6, r=0.12); b.music.add(x, Q(beat), vol); b.music.add(lp(note("pulse", hz(n) * 2, beats * B * 0.9, 0.5, a=0.04, d=1.6, sus=0.4, r=0.1), 1100), Q(beat), vol * 0.28)
def song(n, beat, beats, vol=0.085):  # the melody at the sunrise: a reed over the bells
    x = lp(note("pulse", hz(n), beats * B * 0.94, 0.25, a=0.03, d=1.2, sus=0.7, r=0.12, vib=0.005), 4200); b.music.add(x, Q(beat), vol, 0.08); b.wet.add(x, Q(beat), vol * 0.9, -0.3)

# ---- Harmony: the walk is in D minor, the bird brings G major, the train leans on C, the sun is F ----
for names, root, beat, beats in [
    (["D3", "A3", "E4", "F4"], "D2", 0, 4), (["D3", "F3", "A3", "D4"], "A#1", 4, 3), (["C3", "F3", "A3", "E4"], "F2", 7, 3), (["C3", "G3", "D4", "E4"], "C2", 10, 2),
    (["D3", "G3", "B3", "D4", "G4"], "G1", 12, 4), (["C3", "E3", "A3", "D4"], "A1", 16, 2), (["C3", "F3", "A3", "D4"], "D2", 18, 2), (["D3", "F3", "A#3", "D4"], "A#1", 20, 3),
    (["D3", "G3", "A#3", "F4"], "G1", 23, 2), (["C3", "G3", "A#3", "D4"], "C2", 25, 3),
    (["C3", "F3", "A3", "C4", "F4"], "F1", 28, 3), (["D3", "F3", "A#3", "D4", "F4"], "A#1", 31, 3), (["D3", "F3", "A3", "D4"], "D2", 34, 2), (["C3", "G3", "A#3", "E4"], "C2", 36, 2),
    (["D3", "F3", "A#3", "D4"], "A#1", 38, 2), (["C3", "F3", "A3", "C4", "G4"], "F1", 40, 2)]:
    sun = beat >= 28; breath_(names, beat, beats, 0.021 if sun else 0.017, 0.35 if sun else 0.5, 2300 if sun else 1300); low(root, beat, beats, 0.24 if sun else 0.16)
# The tune on bells: four notes going up. It never gets to the top until the sun does.
for n, t, v in [("A4", 0, .11), ("D5", 1, .10), ("E5", 1.5, .09), ("F5", 2, .11), ("E5", 3.5, .07), ("D5", 4, .11), ("F5", 5, .09), ("E5", 5.5, .08), ("C5", 6, .09), ("A4", 7, .11), ("C5", 8, .10), ("F5", 8.5, .08), ("E5", 9, .09), ("D5", 10, .11), ("G4", 11, .09), ("E5", 11.5, .07),
                 ("G4", 12, .10), ("D5", 13.5, .09), ("G5", 14, .10), ("B5", 14.5, .10), ("A5", 15.25, .08), ("E5", 16, .11), ("D5", 17, .08), ("A4", 17.5, .08), ("F5", 18, .09), ("E5", 19, .09), ("D5", 19.5, .08), ("A#4", 20, .11), ("D5", 21, .10), ("F5", 21.5, .09), ("A5", 22, .11), ("G5", 23, .11), ("D5", 24, .10), ("F5", 24.5, .09), ("G5", 25, .11), ("A#5", 26, .10), ("G5", 26.5, .09), ("E5", 27, .09), ("G5", 27.5, .09)]: bell_(n, t, v, 0.25 if (t * 2) % 2 else -0.15)
SONG = [("C5", 28, 1), ("F5", 29, .5), ("G5", 29.5, .5), ("A5", 30, 1.5), ("A#5", 31.5, .5), ("C6", 32, 1), ("A#5", 33, .5), ("A5", 33.5, .5), ("F5", 34, 1), ("A5", 35, 1), ("G5", 36, 2), ("D5", 38, 1), ("F5", 39, .5), ("G5", 39.5, .5), ("F5", 40, 2)]
for n, t, l in SONG: song(n, t, l); bell_(n, t, 0.085, -0.2); bell_(n[:-1] + str(int(n[-1]) - 1), t, 0.045, 0.3)
bell_("C6", 40.5, 0.05, 0.4); bell_("F6", 41, 0.04, -0.4)
# A quiet rocking figure joins at the chapel and opens up at the sunrise.
for beat, beats, names, v in [(18, 2, ["A3", "F4", "D4", "F4"], .015), (20, 3, ["A#3", "F4", "D4", "F4"], .018), (23, 2, ["A#3", "G4", "D4", "G4"], .021), (25, 3, ["C4", "G4", "D4", "G4"], .026), (28, 3, ["F4", "C5", "A4", "C5"], .032), (31, 3, ["F4", "D5", "A#4", "D5"], .032), (34, 2, ["F4", "D5", "A4", "D5"], .030), (36, 2, ["E4", "C5", "G4", "C5"], .030), (38, 2, ["F4", "D5", "A#4", "D5"], .024), (40, 1.5, ["F4", "C5", "A4", "C5"], .018)]:
    for i in range(int(beats * 4)): b.pluck(names[i % 4], Q(beat) + i * B / 4, v, 0.4 if i % 2 else -0.4, 0.25, 0.14)
b.music.add(kick(), Q(28), 0.55); bell_("F3", 28, 0.16, 0, 5)
r = bell(hz("C5"), 1.8)[::-1] * np.linspace(0, 1, int(1.8 * SR)) ** 2; b.music.add(r, Q(28) - 1.8, 0.10, 0.2)   # the bell backwards, into the light

# ---- Boots: a step each time Ash's body comes down in the picture ----
G = dict(gate=184, pond=200, bird=206, choir=120, chapel=236, midway=200, dawn=200); BOX = {k: (326 * 4, (g - 30) * 4, 346 * 4, g * 4) for k, g in G.items()}
HAND = dict(bird=[74, 89, 104])   # steps hidden by the sparks
LAST = dict(gate=192, dawn=469)   # he arrives at the Point on frame 470 and hops: those are not steps
def snow(t, vol, j, soft=1.0): k = int(0.13 * SR); q = np.arange(k) / SR; b.fx.add(lp(noise(k, 11000, 60 + j), 3400 * soft) * (np.exp(-q * 55) + 0.45 * np.exp(-((q - 0.05) / 0.018) ** 2)), t, vol, -0.12 if j % 2 else 0.12)
def boots(name, vol):
    n = b.clip("C-" + name)["frames"]; tops = []; first = FROM.get(name, 0); nxt = list(CUT.values()); stop = first + (nxt[list(CUT).index(name) + 1] - CUT[name]) * 48
    for i in range(n): a = np.asarray(Image.open(f"{clips}/C-{name}/{i:05d}.png").convert("RGB").crop(BOX[name])).astype(int)[::4, ::4]; m = (abs(a - [0xa0, 0x1c, 0x2f]).sum(2) < 12); r_ = np.where(m.any(1))[0]; tops.append(r_[0] if len(r_) else -1)
    hits = []
    for i in sorted(HAND.get(name, []) + [i for i in range(1, n) if tops[i - 1] >= 0 and 1 <= tops[i] - tops[i - 1] <= 2]):
        if first <= i < stop and i <= LAST.get(name, 1e9) and (not hits or i - hits[-1] >= 10): hits.append(i)
    for j, i in enumerate(hits): snow(Q(CUT[name]) + F(i - first), vol * (1 if j % 2 else 0.8), j)
    print(name, len(hits), hits)
for k, v in dict(gate=.20, pond=.18, bird=.14, choir=.12, chapel=.15, midway=.14, dawn=.13).items(): boots(k, v)
for j, i in enumerate((479, 499, 519, 539, 559)): snow(Q(25) + F(i - 48), 0.07, j, 0.7)   # glad to be there: five small landings

# ---- Weather and small things ----
b.wind(0, Q(12), 0.30, 900, 31); b.wind(Q(11.5), Q(12), 0.24, 1100, 32); b.wind(Q(23), Q(6), 0.22, 1300, 33)
b.app(10, Q(7) + F(12), 0.8); b.app(100, Q(12) + F(36), 1.0)
def snore(at, vol, f=120):
    for i, up in enumerate((1, 0)): k = int(0.42 * SR); t = np.arange(k) / SR; b.fx.add(lp(noise(k, 5000, 8 + i), 900 if up else 600) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * (f / 4) * t))) * np.sin(np.pi * t / t[-1]) ** 2, at + i * 0.5, vol * (1 if up else 0.6), 0.2)
snore(Q(10) + 0.15, 0.30)
for i, (t, f) in enumerate([(0.35, 520), (0.52, 470), (1.6, 560)]): k = int(0.09 * SR); q = np.arange(k) / SR; b.fx.add(lp(pulse(f, k, 0.2, slide=f * 0.75), 1800) * np.sin(np.pi * q / q[-1]), Q(4) + t, 0.05, -0.3 + 0.3 * i)   # ducks, talking in their sleep
# The bird: wings five times a second in the picture, light and sparks crossing from left to right.
k = int(3.2 * SR); t = np.arange(k) / SR; near = np.exp(-((t - 1.62) / 0.75) ** 2); wing = 0.35 + 0.65 * np.maximum(0, np.sin(2 * np.pi * 1.25 * (t - 0.67))) ** 2; air = lp(noise(k, SR, 77), 1500) * near * wing
crack = hp(noise(k, 7000, 78), 1800) * (np.random.default_rng(5).random(k // 400 + 1).repeat(400)[:k] > 0.93) * near; pan = np.clip((t - 1.62) / 1.45, -0.9, 0.9)
for s, ch in ((air * 0.42 + crack * 0.10, None),): b.fx.b[int(Q(12) * SR):int(Q(12) * SR) + k, 0] += s * np.cos((pan + 1) * np.pi / 4) * 1.4; b.fx.b[int(Q(12) * SR):int(Q(12) * SR) + k, 1] += s * np.sin((pan + 1) * np.pi / 4) * 1.4
for t in (0.3, 0.98): k = int(0.3 * SR); q = np.arange(k) / SR; b.fx.add(hp(lp(noise(k, SR, 12), 5200), 1200) * np.sin(np.pi * q / q[-1]) ** 3, Q(16) + t, 0.17, 0.1)   # a page
for i, n in enumerate(["D5", "A4", "F4", "D4"]):  # the snowmen, one voice each
    k = int(1.5 * SR); t = np.arange(k) / SR; x = pulse(hz(n), k, 0.42, 0.006); x = lp(x, 1100) + 0.5 * hp(lp(x, 2900), 2200); b.fx.add(x * np.minimum(1, t / 0.07) * np.minimum(1, t[::-1] / 0.3), Q(18) + i * 0.1, 0.036, 0.4 - i * 0.25)
k = int(3.3 * SR); t = np.arange(k) / SR; env_ = np.minimum(1, t / 0.3) * np.minimum(1, t[::-1] / 1.0); b.fx.add(lp(noise(k, SR, 90), 420) * env_, Q(25), 0.42, 0.2)
for i in range(6):
    for d in (0, 0.13): b.fx.add(lp(noise(int(0.06 * SR), 9000, i), 2200) * np.exp(-np.arange(int(0.06 * SR)) / SR * 70), Q(25) + 0.25 + i * 0.52 + d, 0.24 - i * 0.02, 0.25)
for n in ("D4", "F4", "A#4"): k = int(0.9 * SR); t = np.arange(k) / SR; b.fx.add(lp(pulse(hz(n), k, 0.5), 900) * np.minimum(1, t / 0.08) * np.minimum(1, t[::-1] / 0.4), Q(25) + 0.1, 0.035, 0.45)   # its horn, in the key
k = int(Q(14) * SR); t = np.arange(k) / SR; b.fx.add(lp(noise(k, SR, 55), 1300) * (0.35 + 0.65 * np.sin(np.pi * t / 2.4) ** 4) * np.minimum(1, t / 1.5), Q(28), 0.34, 0.3)   # the lake
for at in (30.3, 30.65, 35.2): k = int(0.2 * SR); t = np.arange(k) / SR; b.fx.add(lp(pulse(1500, k, 0.3, slide=1050), 3800) * np.sin(np.pi * t / t[-1]) ** 2, Q(at), 0.06, 0.5)   # a gull
if os.environ.get("STEMS"): np.save(os.environ["STEMS"], np.stack([b.music.b, b.fx.b]))
b.finish(dest, fade=1.2)
