"""Style A, "Same question". 150 beats a minute. D minor while the answers are bad, D major when one is not. python3 sound/styles/A.py <clips> <out.wav>"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from band import *
b = Band(16.0, 150, sys.argv[1]); B = b.beat; at = lambda n: n * B; fr = lambda n: n / 60
def riff(s, beats, hot=1.0):
    for i in range(int(beats * 2)):
        n = ["D2", "D3", "D2", "F2", "D2", "D3", "C2", "C3"][i % 8]; b.bass(n, at(s + i / 2), 0.45, 0.26 * hot)
    for i, n in enumerate(["D4", None, "F4", "D4", None, "A4", "G4", "F4"] * 2):
        if n and i < beats * 2: b.lead(n, at(s + i / 2), 0.4, 0.05 * hot, 0.125); b.pluck(n, at(s + i / 2), 0.11 * hot, 0.25 if i % 2 else -0.25, 0.25, 0.12)
    b.drums(at(s), beats, kicks=(0, 1, 2, 3), snares=(1, 3), hats=2, vol=hot)
# 0. The question. Typing sits on the half beats.
def press(n, vol=1.0):
    """The button: a hard key, and the paper under it."""
    b.fx.add(click(2), fr(n), 1.5 * vol); b.fx.add(hp(lp(noise(int(0.03 * SR), SR, 21), 5000), 900) * np.exp(-np.arange(int(0.03 * SR)) / SR * 160), fr(n), 0.8 * vol); b.thud(fr(n), 0.16 * vol)
riff(0, 3); riff(3, 1, 0.6); b.fx.add(click(4), 0, 0.8); b.logged("A-ask1", 0, keys=0.8); press(72)
# 4. Ten. Everything stops for it.
b.thud(at(4), 0.75); b.fx.add(lp(noise(int(0.3 * SR), 5000, 8), 700) * np.exp(-np.arange(int(0.3 * SR)) / SR * 14), at(4), 0.6); b.app(10, at(4) + 0.02, 1.1); b.bass("D2", at(4), 0.9, 0.3)
b.thud(fr(120), 0.3)
for n, t, l in (("F3", 5, 0.8), ("E3", 6, 0.8), ("D#3", 7, 0.95)): b.lead(n, at(t), l, 0.16, 0.25, 0.0, 0.012); b.bass(n[:-1] + "2", at(t), l, 0.2)
b.drums(at(5), 3, kicks=(), snares=(), hats=1, vol=0.9)
# 8. Same question, twice the speed of typing.
riff(8, 2, 1.0); b.bass("D2", at(10), 0.4); b.drums(at(10), 0.5, kicks=(0,), snares=(), hats=1); b.logged("A-ask2", at(8), 0, 192, keys=0.75); press(246, 0.8)
for n, f, l in (("E5", 252, 0.22), ("A#5", 258, 0.4)): b.lead(n, fr(f), l, 0.085, 0.5, 0.0, 0.0); b.pluck(n, fr(f), 0.05, 0.0, 0.25)   # huh?
# 10.5. "Did you mean": a clock, and a roll that starts late.
for i in range(5): b.fx.add(click(i * 2), at(11 + i), 0.75, -0.3 if i % 2 else 0.3); b.pluck("A5" if i % 2 else "D6", at(11 + i), 0.1, 0.3 if i % 2 else -0.3, 0.5, 0.03)
for i, n in enumerate(["D3", "D3", "D#3", "E3", "F3"]): b.tri(n, at(11 + i), 0.5, 0.2)
for i in range(16): b.music.add(snare(i + 20), at(14 + i / 8), 0.02 + 0.15 * (i / 15) ** 1.6, 0.05)
b.lead("A5", fr(360), 0.2, 0.09, 0.5, 0.0, 0.0); b.fx.add(click(6), fr(360), 0.9); press(372, 1.1)   # chosen, pressed
b.fx.add(whoosh(1.0, True, 12), at(16) - 1.0, 0.35)
# 16. A hundred.
b.thud(at(16), 0.8); b.app(100, at(16) + 0.02, 1.15); b.music.add(hat(3, True), at(16), 0.5); b.fx.add(lp(hp(noise(int(0.5 * SR), SR, 77), 1000), 4200) * np.exp(-np.arange(int(0.5 * SR)) / SR * 9), at(16), 0.5)   # heard on a phone
for n in ("D5", "F#5", "A5", "D6"): b.pluck(n, at(16), 0.1, 0.0, 0.5, 0.4)
b.fx.add(whoosh(1.1, False, 14), at(16), 0.55, -0.2)
for i in range(7): b.fx.add(lp(noise(int(0.14 * SR), 9000, 50 + i), 1300) * np.sin(np.pi * np.linspace(0, 1, int(0.14 * SR))) ** 2, fr(392 + i * 12), 0.42 - i * 0.04, -0.6 + i * 0.2)   # wings
CH = {"D": ("D2", ["D4", "F#4", "A4", "D5"]), "G": ("G2", ["D4", "G4", "B4", "D5"]), "Bb": ("A#1", ["D4", "F4", "A#4", "D5"]), "C": ("C2", ["E4", "G4", "C5", "E5"]), "A": ("A1", ["C#4", "E4", "A4", "C#5"])}
def drive(name, s, beats, vol=1.0, drums=True):
    root, ch = CH[name]; up = root[:-1] + str(int(root[-1]) + 1)
    for i in range(int(beats * 2)): b.bass(up if i % 2 else root, at(s + i / 2), 0.45, 0.25 * vol)
    b.arp(ch, at(s), beats, 0.036 * vol); b.pad(ch[:3], at(s), beats * B - 0.1, 0.013 * vol, 0.02)
    if drums: b.drums(at(s), beats, kicks=(0, 1, 2, 3), snares=(1, 3), hats=2, vol=vol)
for name, s, n in (("D", 16, 4), ("G", 20, 2), ("Bb", 22, 2), ("C", 24, 2), ("A", 26, 2)): drive(name, s, n)
TUNE = [("A4", 16, 1), ("D5", 17, 1.5), ("E5", 18.5, .5), ("F#5", 19, 1), ("G5", 20, 1.5), ("F#5", 21.5, .5),   # the bird
        ("F5", 22, 1), ("D5", 23, .5), ("F5", 23.5, .5), ("G5", 24, 1), ("E5", 25, .5), ("G5", 25.5, .5), ("A5", 26, 1), ("C#6", 27, 1)]   # a place for every beat
for n, t, l in TUNE: b.lead(n, at(t), l, 0.092); b.lead(n[:-1] + str(int(n[-1]) - 1), at(t), l, 0.04, 0.5, 0.3)
b.thud(fr(456), 0.3)
for i in range(6): b.fx.add(click(i + 3), at(22 + i), 0.5); b.steps(at(22 + i), B * 0.99, B / 2, 0.34)
# 28. Morning.
b.music.add(kick(), at(28), 0.45); b.music.add(hat(9, True), at(28), 0.25); b.lead("D6", at(28), 1.8, 0.062); b.bass("D2", at(28), 1.8, 0.26); b.pad(["D4", "F#4", "A4", "D5"], at(28), 1.0, 0.022, 0.01)
for i, n in enumerate(("D5", "A5", "F#5", "D6")): b.ring(n, at(28 + i * 0.5), 0.09, -0.4 + i * 0.27)
# 30. The end card, and a bar that turns back into the start.
b.thud(at(30), 0.6)
for name, s, n in (("D", 30, 4), ("Bb", 34, 2), ("C", 36, 2), ("A", 38, 2)): drive(name, s, n, 0.95)
for n, t, l in [("F#5", 30, 1), ("A5", 31, .5), ("F#5", 31.5, .5), ("D5", 32, 1), ("E5", 33, .5), ("F#5", 33.5, .5), ("F5", 34, 1.5), ("D5", 35.5, .5), ("E5", 36, 1.5), ("C5", 37.5, .5), ("E5", 38, .5), ("C#5", 38.5, .5), ("A4", 39, 1)]: b.lead(n, at(t), l, 0.095)
for i in range(8): b.music.add(snare(i + 60), at(39 + i / 8), 0.05 + 0.10 * i / 7, 0.05)
b.finish(sys.argv[2], fade=0.012)
