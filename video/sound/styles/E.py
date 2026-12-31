"""Version E: the game's own sounds, thumbs, keys and a quiet room. No music."""
import json, re, subprocess, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); from band import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../out"); CLIPS = os.environ.get("CLIPS", f"{OUT}/clips"); DEST = sys.argv[1] if len(sys.argv) > 1 else f"{OUT}/E.wav"
m = lambda n: json.load(open(f"{CLIPS}/E-{n}/clip.json")); D, P = m("dorm")["marks"], m("pope")["marks"]; J = 34
# The same plan as edit/styles/E.js.
plan = [("chat", 176, 0), ("home", 78, 0), ("dorm", D["hit"] + 94, 6), ("j2", J, 0), ("j3", J, 0), ("pope", P["hit"] + 172, 0), ("j5", J, 0), ("j6", J, 0), ("j7", J + 10, 0), ("done", 124, 0), ("sent", 350, 0), ("end", 192, 0)]
at, t = {}, 0
for n, k, f in plan: at[n] = t; t += k
b = Band(t / 60, 100, CLIPS); F = lambda n, i=0: (at[n] + i) / 60
def thumb(when, vol=0.5):
    n = int(0.07 * SR); q = np.arange(n) / SR; b.fx.add((lp(noise(n, 14000, 8), 1500) * 0.8 + np.sin(2 * np.pi * (210 - 900 * q) * q)) * np.exp(-q * 75), when, vol)
    b.fx.add(click(6), when, vol * 0.25)
def blip(f0, f1, when, vol=0.30): n = int(0.11 * SR); q = np.arange(n) / SR; b.fx.add(np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f1, n)) / SR) * np.minimum(1, q / 0.004) * np.exp(-q * 26), when, vol)
for n, k, f in plan:
    if n in ("home", "dorm", "pope", "done"):
        b.logged(n if False else f"E-{n}", F(n), first=f, last=f + k, keys=0.17)
        for tap in m(n)["taps"]: thumb(F(n, tap[0] - f))
for n, pts in (("j2", 30), ("j3", 85), ("j5", 60), ("j6", 85), ("j7", 100)): b.app(pts, F(n, 1)); thumb(F(n) - 1 / 60, 0.3)
def bells(when, vol):  # play("done") in src/lib/sound.ts; it starts just before the results are filmed
    for i, f in enumerate((523, 440, 392, 294)):
        for j, mul in enumerate((1, 2, 2.4, 3, 4.5)): b.fx.add(app_tone({"freq": f / 2 * mul, "type": "sine", "vol": 0.06 / (j + 1), "len": 2.4 / (j + 1)}), when + i * 0.45, 3.4 * vol, -0.2 + i * 0.13)
bells(F("done"), 0.62); bells(F("end"), 0.5)
thumb(F("chat", 160)); b.fx.add(click(3), F("chat", 20), 0.06)
blip(420, 880, F("sent", 12), 0.20); b.fx.add(click(3), F("sent", 90), 0.08); blip(760, 640, F("sent", 130), 0.20); blip(420, 880, F("sent", 250), 0.20)
# The room: a low hush and a radiator that ticks now and then.
k = int(b.len * SR); room = lp(noise(k, SR, 77), 420) * 0.030 + hp(lp(noise(k, SR, 78), 2600), 500) * 0.007; b.fx.add(room * np.minimum(1, np.arange(k) / 2000), 0, 1.0)
for i, when in enumerate((0.9, 1.35, 2.1, 25.0, 26.3)): b.fx.add(click(20 + i), when, 0.035, 0.6)
b.finish(DEST)
print("length", b.len, at)
