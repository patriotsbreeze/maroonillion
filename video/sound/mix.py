"""python3 sound/mix.py <cut> <clips dir> <out.wav>. Music and effects for the film, on the same frame numbers as the picture."""
import json, os, subprocess, sys
from synth import *
cut, clips, dest = sys.argv[1:4]; here = os.path.dirname(os.path.abspath(__file__))
D = json.loads(subprocess.check_output(["node", "-e", "import(process.argv[1]).then(m=>console.log(JSON.stringify({T:m.T,ONE:m.ONE,TWO:m.TWO,D:m.CUTS[process.argv[2]]})))", os.path.join(here, "../cuts.js"), cut]))
T, ONE, TWO = D["T"], D["ONE"], D["TWO"]; S = {k: v / 60 for k, v in T.items()}; B = 0.5
clip = lambda n: json.load(open(f"{clips}/{cut}-wide-{n}/clip.json"))
LEN = S["stop"]; music, fx, wet = Track(LEN), Track(LEN), Track(LEN)

# ---- Instruments ----
def lead(n, at, beats, vol=0.075, duty=0.25, pan=0.0): x = note("pulse", hz(n), beats * B * 0.92, duty, d=0.35, sus=0.55, r=0.06, vib=0.004); music.add(x, at, vol, pan); wet.add(x, at, vol * 0.5, -pan)
def bass(n, at, beats, vol=0.24):
    music.add(note("tri", hz(n), beats * B * 0.86, d=0.6, sus=0.75, r=0.03), at, vol)
    up = hz(n) * (4 if hz(n) < 60 else 2); music.add(lp(note("pulse", up, beats * B * 0.7, 0.5, d=0.22, sus=0.45, r=0.03), 2200), at, vol * 0.30)   # an octave up, because a phone has no bass
def pluck(n, at, vol=0.04, pan=0.0, duty=0.125, length=0.09): x = note("pulse", hz(n), length, duty, d=0.07, sus=0.2, r=0.05); music.add(x, at, vol, pan); wet.add(x, at, vol * 0.6, -pan)
def pad(names, at, secs, vol=0.028):
    for i, n in enumerate(names):
        for det, pan in ((0.998, -0.6), (1.002, 0.6)): k = int((secs + 0.5) * SR); music.add(lp(pulse(hz(n) * det, k, 0.5), 1500) * env(k, 0.18, 9, 1, 0.16, secs), at, vol, pan * (0.5 + i * 0.2))
def drums(at, beats, kicks=(0, 2), snares=(1, 3), hats=2, vol=1.0):
    for b in range(int(beats)):
        if b % 4 in kicks: music.add(kick(), at + b * B, 0.40 * vol), music.add(click(b), at + b * B, 0.10 * vol)
        if b % 4 in snares: music.add(snare(b + 3), at + b * B, 0.15 * vol, 0.08)
        for h in range(hats): music.add(hat(b * 7 + h, long=(h == hats - 1 and b % 4 == 3)), at + (b + h / hats) * B, (0.07 if h == 0 else 0.045) * vol, 0.3)
def arp(names, at, beats, vol=0.034, per=4):
    for i in range(int(beats * per)): pluck(names[i % len(names)], at + i * B / per, vol * (1.15 if i % per == 0 else 0.85), 0.45 if i % 2 else -0.45)
def ring(f, at, vol=0.12, pan=0.0): x = bell(f); music.add(x, at, vol, pan); wet.add(x, at, vol * 0.6, -pan)
# ---- The app's own sounds, by name and by the capture's log ----
APP = {10: [330], 30: [330, 392], 60: [330, 392, 494], 85: [330, 392, 494, 587], 100: [392, 494, 587, 784, 988, 1175]}
GAIN = 3.4
def app(points, at, vol=1.0):
    for i, f in enumerate(APP[points]): x = app_tone({"freq": f, "type": "square", "vol": 0.05, "len": 0.16}); fx.add(x, at + i * 0.075, GAIN * vol, -0.3 + i * 0.12 if points > 10 else 0); wet.add(x, at + i * 0.075, vol * 1.2)
def logged(name, start, upto=None):
    c = clip(name)
    for s in c["sounds"]:
        if upto is None or s["t"] < upto / 60: x = app_tone(s); fx.add(x, start + s["t"], GAIN * (0.62 if s["type"] == "square" and s["freq"] < 180 else 1.6 if s["freq"] == 880 else 1)); wet.add(x, start + s["t"], 0.8)
    for k, v in c["marks"].items():
        if k.startswith("key."): fx.add(click(int(k[4:]) * 5 + v), start + v / 60, 0.42, -0.12 + (v % 5) * 0.06)
def thud(at, vol=0.3): fx.add(kick(), at, vol); fx.add(lp(noise(int(0.08 * SR), 12000, 4), 1800) * np.exp(-np.arange(int(0.08 * SR)) / SR * 50), at, vol * 0.7)   # paper landing

# 1. Hook: the 100 rings straight away, then the lone 10 answers it.
app(100, 0.0, 1.05); ring(196, 0.0, 0.09); app(10, 0.5, 0.9); thud(1.25, 0.26)
pad(["E3", "B3", "G4"], 0.0, 3.0, 0.017); bass("E2", 1.0, 2); bass("E2", 2.0, 1); bass("D2", 2.5, 1)
drums(1.0, 4, kicks=(0, 2), snares=(3,), hats=2, vol=0.85); arp(["E4", "G4", "B4", "D5"], 1.0, 4, 0.034, 2); lead("B4", 1.0, 0.5, 0.05); lead("D5", 1.5, 0.5, 0.05); lead("E5", 2.0, 1, 0.055); lead("D5", 2.5, 1, 0.055)
# 2. Ladder: one step up for each row.
fx.add(whoosh(0.4), S["ladder"] - 0.05, 0.2)
for k, n in enumerate(["E4", "G4", "B4", "D5", "G5"]): at = S["ladder"] + max(0, k * 10 - 2) / 60; lead(n, at, 0.9, 0.095, 0.5, -0.3 + k * 0.15); thud(at, 0.15)
ring(392, S["ladder"] + 38 / 60, 0.10); bass("C2", 3.0, 2); bass("D2", 4.0, 2); drums(3.0, 4, vol=0.85)
# 3. Title: the tune.
TUNE = [("G4", 0, .5), ("B4", .5, .5), ("D5", 1, 1), ("B4", 2, .5), ("D5", 2.5, .5)]
for n, b, l in TUNE: lead(n, S["title"] + b * B, l, 0.085)
bass("G2", S["title"], 1); bass("D2", S["title"] + B, 1); bass("G2", S["title"] + 2 * B, 1); arp(["G4", "D5", "B4", "D5"], S["title"], 3, 0.022); drums(S["title"], 3, vol=0.9)
# 4. The obvious try: half the band, then none of it.
s = S["one"]
for b, n in enumerate(["E2", "E2", "C2", "D2"]): bass(n, s + b * B, 0.6, 0.2)
arp(["E4", "B4", "G4", "B4"], s, 4, 0.046, 2); drums(s, 4, kicks=(0, 2), snares=(), hats=1, vol=0.6); logged("one", s, ONE["back"])
k = int(1.35 * SR); wind = lp(noise(k, SR, 31), 700) * (0.6 + 0.4 * np.sin(np.arange(k) / SR * 3.1)) * np.minimum(1, np.arange(k)[::-1] / 6000) * np.minimum(1, np.arange(k) / 6000); fx.add(wind, s + ONE["yes"] / 60 + 0.1, 0.12)
bass("A1", s + ONE["yes"] / 60 + 0.75, 1.2, 0.14)
rw = s + ONE["back"] / 60; [fx.add(pulse(1150 - i * 95, int(0.03 * SR), 0.25) * 0.8, rw + 0.1 + i * 0.05, 0.08, 0.2 * (-1) ** i) for i in range(7)]; fx.add(whoosh(0.6, True), rw, 0.24); thud(s + (ONE["yes"] + 8) / 60, 0.14)
# 5. The rare try: a held breath, then everything.
s = S["two"]; bass("D2", s, 1.4, 0.2); bass("D2", s + 2 * B, 0.8, 0.2); arp(["D4", "A4"], s, 3, 0.04, 2); bass("A1", s + TWO["ask"] / 60, 1.5, 0.2); arp(["C#5", "A4"], s + TWO["ask"] / 60, 3, 0.036, 4); logged("two", s); hit = s + TWO["yes"] / 60
ring(196, hit, 0.10); ring(392, hit + 0.45, 0.06); music.add(whoosh(0.8), hit + 0.05, 0.16)
for b, (n, c) in enumerate([("G2", ["G4", "B4", "D5", "G5"]), ("D2", ["F#4", "A4", "D5", "F#5"]), ("E2", ["G4", "B4", "E5", "G5"])][:2]): bass(n, hit + b * 2 * B, 1); b < 2 and bass(n, hit + (b * 2 + 1.5) * B, 0.5); arp(c, hit + b * 2 * B, 2 if b < 2 else 1, 0.026); pad(c[:3], hit + b * 2 * B, 0.95 if b < 2 else 0.45, 0.012)
for n, b, l in [("D5", 1, .5), ("G5", 1.5, 1), ("F#5", 2.5, .5), ("D5", 3, 1)]: lead(n, hit + b * B, l, 0.07)
drums(hit, 4)
# 6. The walk: the tune in full, boots in snow, then only the boots.
s = S["walk"]; P = [("C2", ["E4", "G4", "C5", "E5"]), ("G2", ["D4", "G4", "B4", "D5"]), ("A2", ["E4", "A4", "C5", "E5"]), ("D2", ["F#4", "A4", "D5", "F#5"])]
for b, (n, c) in enumerate(P):
    at = s + b * 2 * B; [bass(n, at + x * B, 0.45, 0.25) for x in (0, 0.75, 1.5)]; arp(c, at, 2, 0.026); pad(c[:3], at, 0.98, 0.014)
for n, b, l in [("G4", 0, .5), ("C5", .5, .5), ("E5", 1, 1), ("D5", 2, .5), ("B4", 2.5, .5), ("G4", 3, 1), ("A4", 4, .5), ("C5", 4.5, .5), ("E5", 5, .5), ("G5", 5.5, .5), ("F#5", 6, 1), ("A5", 7, 1)]: lead(n, s + b * B, l, 0.085)
drums(s, 8, hats=4)
for i in range(18): fx.add(step(40 + i), s + i * B / 2, 0.34 if i > 14 else 0.20, -0.15 if i % 2 else 0.15)
k = int(6.0 * SR); q = np.arange(k) / SR; sea = lp(noise(k, SR, 77), 700) * (0.55 + 0.45 * np.sin(q * 1.9)) * np.minimum(1, q / 1.2) * np.minimum(1, q[::-1] / 1.5); fx.add(sea, s + 3.6, 0.13)
# 7. Sunrise: the game's four finish bells, on the beat.
s = S["sun"]; pad(["G3", "D4", "G4"], s, 2.0, 0.026); arp(["G4", "D5"], s + B, 3, 0.016, 2); bass("G1", s, 3.2, 0.22)
for i, f in enumerate([523, 440, 392, 294]): ring(f / 2, s + i * B, 0.20, -0.2 + i * 0.13); ring(f, s + i * B, 0.05)
# 8. Slips: the first second of the film again, ten and then a hundred.
s = S["share"]; thud(s + 0.05); app(10, s + 0.05, 0.85); thud(s + B + 0.05); app(100, s + B + 0.05, 0.9)
for b in range(6): bass(["G2", "G2", "E2", "E2", "C2", "D2"][b], s + b * B, 0.6, 0.23)
arp(["G4", "B4", "D5", "B4"], s + 2 * B, 4, 0.03); drums(s + B, 5, kicks=(1, 3), snares=(2, 4), vol=0.8); lead("B4", s + 3 * B, 1, 0.06); lead("E5", s + 4 * B, 0.5, 0.06); lead("D5", s + 4.5 * B, 1.4, 0.06)
# 9. House Cup: a small pompous march.
s = S["cup"]; thud(s, 0.34)
for b, n in enumerate(["C2", "G2", "D2", "A2", "D2"]): bass(n, s + b * B, 0.5)
for n, b, l in [("G4", 0, .5), ("G4", .5, .25), ("G4", .75, .25), ("C5", 1, 1), ("A4", 2, .5), ("A4", 2.5, .25), ("A4", 2.75, .25), ("D5", 3, 1), ("D5", 4, .5), ("A4", 4.5, .5)]: lead(n, s + b * B, l, 0.075, 0.5); lead({"G4": "E4", "C5": "G4", "A4": "F#4", "D5": "A4"}[n], s + b * B, l, 0.04, 0.5, 0.3)
drums(s, 5, kicks=(0, 1, 2, 3), snares=(1, 3), hats=4, vol=0.85)
# 10. Three worlds, three voices: three beats, two and two.
s = S["worlds"]; ring(1175, s, 0.035); ring(784, s + 0.12, 0.05)
for b, n in enumerate(["E2", "E2", "E2", "C2", "C2", "D2", "D2"]): bass(n, s + b * B, 0.6, 0.24)
for n, b, l in [("G4", 0, .25), ("B4", .5, .25), ("E5", 1, .5), ("B4", 1.5, .25), ("G4", 2, .25), ("B4", 2.5, .25)]: lead(n, s + b * B, l, 0.075, 0.125)
for n, b, l in [("C4", 3, 1), ("E4", 4, 1)]: music.add(note("tri", hz(n), l * B, d=0.5, sus=0.6), s + b * B, 0.22); lead(n, s + b * B, l, 0.035, 0.5)
arp(["C5", "E5"], s + 3 * B, 2, 0.026, 4)
for n, b, l in [("D5", 5, .5), ("F#5", 5.5, .5), ("A5", 6, 1)]: lead(n, s + b * B, l, 0.085, 0.5)
drums(s, 7)
# 11. Your turn: only the clock.
s = S["turn"]; logged("turn", s); thud(s, 0.26)
for b in range(10): f = 1175 if b % 2 == 0 else 880; k = int(0.05 * SR); fx.add(pulse(f, k, 0.25) * np.exp(-np.arange(k) / SR * 70), s + b * B / 2, 0.24 if b % 2 == 0 else 0.15, 0.2 if b % 2 else -0.2)   # tick, tock
for b in range(5): bass("D2", s + b * B, 0.35, 0.2)
# 12. End card.
s = S["end"]; thud(s, 0.34); ring(392, s, 0.10); ring(196, s, 0.12); pad(["G3", "B3", "D4", "G4"], s, 1.9, 0.02); pad(["E3", "C4", "G4"], s + 2.0, 0.95, 0.018)
for n, b, l in [("G4", 0, .5), ("B4", .5, .5), ("D5", 1, 1), ("B4", 2, .5), ("D5", 2.5, .5), ("G5", 3, 1), ("E5", 4, .5), ("D5", 4.5, .5), ("B4", 5, .5), ("A4", 5.5, .5), ("G4", 6, 0.9)]: lead(n, s + b * B, l, 0.085)
for b, n in enumerate(["G2", "D2", "G2", "D2", "C2", "D2"]): bass(n, s + b * B, 0.7)
bass("G1", s + 6 * B, 0.9); ring(392, s + 6 * B, 0.08); arp(["G4", "B4", "D5", "B4"], s, 6, 0.024); drums(s, 6, vol=0.9)

# ---- Mix ----
room = hp(echo(wet.b, 0.375, 0.32, 4), 250) * 0.42; m = hp(music.b, 32); x = m * 0.92 + fx.b + room
x = x / np.abs(x).max(); x = np.tanh(x * 1.7) / np.tanh(1.7)
q = np.arange(len(x)) / SR; x *= np.minimum(1, (LEN - q) / 0.3)[:, None] * np.minimum(1, q / 0.002)[:, None]
raw = dest + ".raw.wav"; save(raw, x * 0.8)
probe = subprocess.run(["ffmpeg", "-hide_banner", "-i", raw, "-af", "loudnorm=I=-14:TP=-1.5:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
j = json.loads(probe[probe.rindex("{"):]); gain = -14 - float(j["input_i"])
subprocess.check_call(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", f"volume={gain}dB,aresample=192000,alimiter=limit=0.8:attack=2:release=60:level=0,aresample=48000", "-ar", "48000", "-c:a", "pcm_s16le", dest]); os.remove(raw)
