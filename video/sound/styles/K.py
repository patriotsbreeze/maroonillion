"""Version K: a soft electric piano, a low sine, brushes of noise. Nothing that sounds like a game console."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); from band import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../out"); CLIPS = os.environ.get("CLIPS", f"{OUT}/clips"); DEST = sys.argv[1] if len(sys.argv) > 1 else f"{OUT}/K.wav"
b = Band(16.8, 100, CLIPS); B, BAR = b.beat, b.beat * 4; rng = np.random.default_rng(4)
def piano(name, at, length, vol, pan=0.0, bright=1.0):
    """Sine partials with a little frequency modulation at the start, two slightly detuned sides."""
    f = hz(name); n = int((length + 0.5) * SR); t = np.arange(n) / SR; e = np.minimum(1, t / 0.006) * np.exp(-t * (0.9 + f / 900)) * np.where(t > length, np.exp(-(t - length) * 9), 1) * np.minimum(1, np.arange(n)[::-1] / 400)
    for det, side in ((0.9992, -0.35), (1.0008, 0.35)):
        w = 2 * np.pi * f * det * t; x = np.sin(w + bright * 0.9 * np.exp(-t * 7) * np.sin(w)) + 0.22 * bright * np.exp(-t * 3) * np.sin(2 * w) + 0.07 * bright * np.exp(-t * 9) * np.sin(3 * w)
        b.music.add(x * e, at, vol, np.clip(pan + side, -1, 1)); b.wet.add(x * e, at, vol * 0.45, np.clip(pan - side, -1, 1))
def sub(name, at, length, vol=0.30): n = int((length + 0.2) * SR); t = np.arange(n) / SR; w = 2 * np.pi * hz(name) * t; b.music.add((np.sin(w) + 0.38 * np.sin(2 * w) + 0.10 * np.sin(3 * w)) * np.minimum(1, t / 0.02) * np.where(t > length, np.exp(-(t - length) * 22), 1) * np.minimum(1, np.arange(n)[::-1] / 400), at, vol)
def soft(at, vol): n = int(0.3 * SR); t = np.arange(n) / SR; b.music.add(np.sin(2 * np.pi * np.cumsum(50 + 60 * np.exp(-t * 45)) / SR) * np.exp(-t * 13) * np.minimum(1, t / 0.002) * np.minimum(1, np.arange(n)[::-1] / 300), at, vol)
def shake(at, vol, seed): n = int(0.07 * SR); t = np.arange(n) / SR; b.music.add(hp(lp(noise(n, SR, seed), 9000), 4200) * np.minimum(1, t / 0.012) * np.exp(-t * 48), at, vol, 0.25)
CHORDS = [("D2", "F#3 A3 C#4 E4"), ("B1", "F#3 A3 C#4 D4"), ("G1", "F#3 A3 B3 D4"), ("A1", "E3 G3 B3 D4"), ("D2", "F#3 A3 C#4 E4"), ("A1", "G3 B3 D4 E4"), ("D2", "F#3 A3 D4 E4")]
LIFT = {4: "F#4 A4 C#5 E5", 5: "E4 G4 B4 D5"}
for i, (low, names) in enumerate(CHORDS):
    at, last, br = i * BAR, i == 6, (0.55, 0.65, 0.75, 1.0, 1.25, 1.1, 0.8)[i]
    for j, n in enumerate(names.split()):
        piano(n, at + j * 0.014 + rng.uniform(0, 0.006), 2.3, 0.085 * (1.15 if i >= 3 else 1), -0.3 + j * 0.2, br)
        if not last: piano(n, at + 2.5 * B + j * 0.008, 0.55, 0.050, -0.3 + j * 0.2, br)   # answers on the off beat
    if i >= 1: sub(low, at, BAR * (0.92 if last else 0.60)); (None if last else sub(low, at + 2.5 * B, B * 1.3, 0.22))
    for j, n in enumerate(LIFT.get(i, "").split()): piano(n, at + (j * 1.0) * B, 1.1, 0.062, 0.3 - 0.2 * j, 1.1)
    drums = 1.0 if i in (1, 2) else 0.55 if i in (4, 5) else 0
    if drums:
        for beat in (0, 2): soft(at + beat * B, 0.42 * drums)
    if i == 2 or i in (4, 5):
        for k in range(8): shake(at + k * B / 2 + (0.02 if k % 2 else 0), (0.050 if k % 2 else 0.028) * (1 if i == 2 else 0.8), 60 + k)
piano("D5", 6 * BAR + B, 1.6, 0.05, 0.2); piano("A4", 6 * BAR + 2 * B, 1.4, 0.045, -0.2)
# What you see. The same frames as edit/styles/K.js.
def tap(at, vol, seed): n = int(0.03 * SR); t = np.arange(n) / SR; b.fx.add(lp(noise(n, SR, seed), 2600) * np.exp(-t * 190) * 0.8 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 120) * 0.35, at, vol, 0.3)
for clip, start, hit in (("K-c", 0, 144), ("K-r", 216, 288)):
    for k, v in b.clip(clip)["marks"].items():
        if k.startswith("key.") or k == "down": tap((start + v) / 60, 0.13 if k != "down" else 0.2, 20 + v)
piano("D4", 144 / 60, 0.16, 0.10, 0.2, 0.3)
for j, n in enumerate("D4 A4 D5 F#5".split()): piano(n, 288 / 60 + j * 0.035, 1.5, 0.085, 0.1 * j, 1.2)
k = int(1.0 * SR); q = np.arange(k) / k; b.fx.add(hp(lp(noise(k, SR, 9), 1500), 250) * np.sin(np.pi * q) ** 2, 435 / 60, 0.16); b.fx.add(hp(lp(noise(k, SR, 10), 1300), 250) * np.sin(np.pi * q) ** 2, 718 / 60, 0.10)
b.steps(480 / 60, 1.6, 0.30, 0.12); b.wind(552 / 60, 7.4, 0.05, 900, 12)   # boots, then the lake
b.finish(DEST, fade=0.4)
