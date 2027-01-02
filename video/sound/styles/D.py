"""Four channels, no more: two pulses, one 4-bit wave, one noise. A new note cuts the old one, and an effect steals its channel, as on the real thing.
python3 sound/styles/D.py out/D.wav. 3/4 at 128.6 bpm (28 frames a beat), B flat."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from band import *
B = 28; END = 1800; T = dict(cart=0, boot=84, four=252, select=336, kuvia=504, descent=672, elevator=840, quad=1008, rare=1176, fight=1260, end=1596)
n48 = END * 800   # 800 samples a frame
WAVE = np.array([8, 10, 12, 13, 14, 15, 15, 14, 13, 11, 9, 9, 10, 11, 11, 10, 8, 6, 5, 4, 5, 6, 6, 5, 3, 1, 0, 0, 1, 2, 4, 6]) / 7.5 - 1
def lfsr(k, short=False):
    """The 15-bit shift register, or its 7-bit metallic setting."""
    r, out = 0x7FFF, np.empty(k)
    for i in range(k):
        b = (r ^ (r >> 1)) & 1; r = (r >> 1) | (b << 14)
        if short: r = (r & ~0x40) | (b << 6)
        out[i] = 1 - 2 * (r & 1)
    return out
LONG, SHORT = lfsr(32767), lfsr(127, True)
class Channel:
    def __init__(s, kind): s.kind, s.notes, s.sfx = kind, [], []
    def play(s, f, at, dur, vol=1.0, duty=0.5, decay=0.0, to=None, vib=0, arp=None, fx=False):
        """at and dur in frames. decay is volume steps lost each frame, out of 15. to slides the pitch. arp is semitones, one a frame."""
        (s.sfx if fx else s.notes).append((at, dur, f if not isinstance(f, str) else hz(f), vol, duty, decay, to if not isinstance(to, str) else hz(to), vib, arp))
    def render(s):
        def lay(ev):
            b, on = np.zeros(n48), np.zeros(n48, bool); ev = sorted(ev, key=lambda e: e[0])
            for i, (at, dur, f, vol, duty, decay, to, vib, arp) in enumerate(ev):
                stop = min(at + dur, ev[i + 1][0] if i + 1 < len(ev) else 1e9, END); k = int((stop - at) * 800)
                if k <= 0: continue
                a, q = int(at * 800), np.arange(k) / 800; fr = np.floor(q); v = np.maximum(0, np.round(15 * vol - decay * fr)) / 15
                p = np.full(k, float(f)); p = f * (to / f) ** np.clip(q / dur, 0, 1) if to else p
                if vib: p = p * (1 + 0.006 * vib * np.sin(fr / 9 * 2 * np.pi) * (fr > 10))
                if arp: p = p * 2 ** (np.array(arp)[(fr.astype(int) // 2) % len(arp)] / 12)
                ph = np.cumsum(p) / SR
                if s.kind == "pulse": dt = p / SR; x = np.where(ph % 1 < duty, 1.0, -1.0); m = ph % 1; dt = float(dt.mean()); x = x + blep(m, dt) - blep((m + 1 - duty) % 1, dt) - (2 * duty - 1)
                elif s.kind == "wave": x = WAVE[(ph * 32).astype(int) % 32]
                else: t = SHORT if duty else LONG; x = t[ph.astype(int) % len(t)]
                b[a:a + k] = x * v * np.minimum(1, np.arange(k) / 40) * np.minimum(1, np.arange(k)[::-1] / 40); on[a:a + k] = True
            return b, on
        m, _ = lay(s.notes); e, on = lay(s.sfx); return np.where(on, e, m)
P1, P2, WV, NZ = Channel("pulse"), Channel("pulse"), Channel("wave"), Channel("noise")
def tune(ch, at, notes, vol=0.8, duty=0.5, gate=0.88, vib=1, decay=0.12, up=0):
    """notes: 'Bb4:1 D5:.5 -:1'. Lengths in beats."""
    for x in notes.split():
        n, d = x.split(":"); d = float(d) * B
        if n != "-": ch.play(hz(flat(n)) * 2 ** up, at, d * gate, vol, duty, decay, vib=vib)
        at += d
def flat(n): return {"Bb": "A#", "Eb": "D#", "Ab": "G#", "Db": "C#", "Gb": "F#"}.get(n[:2], n[:-1]) + n[-1]
def bass(at, notes, vol=0.95): tune(WV, at, notes, vol, gate=0.8, vib=0, decay=0.1)
def boom(at, vol=0.9): NZ.play(5200, at, 5, vol, 0, 2.6, to=1100)
def snap_(at, vol=0.75): NZ.play(15000, at, 8, vol, 0, 1.6)
def tick(at, vol=0.35, long=False): NZ.play(36000, at, 9 if long else 3, vol, 0, 0.6 if long else 1.8)
def drums(at, bars, busy=1, vol=1.0):
    for b in range(bars):
        t = at + b * 3 * B; boom(t, 0.95 * vol); snap_(t + B, 0.7 * vol); snap_(t + 2 * B, 0.7 * vol)
        if busy: [tick(t + (k + 0.5) * B, 0.35 * vol, k == 2) for k in range(3)]
        if busy > 1: snap_(t + 2.5 * B, 0.5 * vol); boom(t + 1.5 * B, 0.6 * vol)
def chug(at, beats, root, chord, vol=0.42, duty=0.25, per=4):
    """The second pulse carries the whole chord by itself, one note after another."""
    for i in range(int(beats * per)): P2.play(hz(flat(root)) * 2 ** (chord[i % len(chord)] / 12), at + i * B / per, B / per, vol * (1.2 if i % per == 0 else 1), duty, 0.45)
MAJ, MIN, DOM, DIM = [0, 4, 7, 12], [0, 3, 7, 12], [0, 4, 7, 10], [0, 3, 6, 9]
def menu(at): P2.play(hz("F5"), at, 3, 0.8, 0.125, fx=True); P2.play(hz("A#5"), at + 3, 5, 0.8, 0.125, 1.2, fx=True)
def chosen(at):
    for i, n in enumerate(["A#4", "D5", "F5", "A#5", "D6", "F6"]): P2.play(hz(n), at + i * 2.5, 2.5 if i < 5 else 14, 0.95, 0.25, 0 if i < 5 else 0.8, fx=True)
def sweep(at, dur, up=True, vol=0.5): NZ.play(3000 if up else 26000, at, dur, vol, 0, 0, to=26000 if up else 3000, fx=True)

import re; js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../edit/styles/D.js")).read(); F = {k: int(v) for k, v in re.findall(r"(\w+): (\d+)", js[js.index("FIGHT = {"):js.index("}", js.index("FIGHT = {"))])}
# The cartridge: a held breath, then it goes in.
for i in range(5): P1.play(hz("F4"), i * 14, 7, 0.85, 0.25, 0.8); WV.play(hz("A#2"), i * 14, 8, 0.8)
chug(0, 2, "Bb3", MAJ, 0.6, 0.25); [tick(i * 14 + 7, 0.3) for i in range(4)]
P1.play(700, 64, 12, 0.6, 0.5, 0, to=140); NZ.play(9000, 77, 7, 1.0, 0, 1.8, to=1500, fx=True); WV.play(150, 77, 6, 1.0, decay=1.5, to=45, fx=True); NZ.play(30000, 81, 2, 0.8, 1, fx=True)
# The logo falls, and rings when it lands.
t = T["boot"]; 
for i in range(14): P1.play(1500 * (300 / 1500) ** (i / 13), t + i * 2, 2, 0.55, 0.125)   # in steps, like a sprite falling
NZ.play(5200, t + B, 8, 0.9, 0, 1.6, to=900, fx=True); WV.play(130, t + B, 7, 1, decay=1.8, to=42, fx=True)
P1.play(hz("A#5"), t + B, 5, 0.9, 0.5); P1.play(hz("F6"), t + B + 5, 40, 0.95, 0.5, 0.33); P2.play(hz("D6"), t + B + 5, 40, 0.6, 0.25, 0.25)
sweep(t + 46, 14, True, 0.4)
u = t + 2 * B; bass(u, "Bb2:1 Bb2:.5 F2:.5 Bb2:1 Bb2:.5 D3:.5"); tune(P1, u + B, "F4:.5 Bb4:.5 D5:.5 F5:.5", 0.65, 0.25); chug(u + B, 2, "Bb3", MAJ, 0.34); [tick(u + (k + .5) * B) for k in range(3)]; boom(u); snap_(u + B, .5); snap_(u + 2 * B, .5)
P2.play(hz("F5"), t + 2 * B + 8, 4, 0.6, 0.125, fx=True); chosen(t + 5 * B); WV.play(hz("A#2"), t + 5 * B, 20, 0.9)
def slam(at, words, notes):
    """A title card: one hit for each word, then a roll."""
    for w, n in zip(words, notes): P1.play(hz(flat(n)), w, 12, 0.95, 0.25, 0.6); P2.play(hz(flat(n)) * 0.7492, w, 24, 0.7, 0.25, 0.32); WV.play(hz(flat(n)) / 4, w, 24, 1, decay=0.35); boom(w, 1); snap_(w + 2, .8)
    for i in range(6): snap_(at + 2 * B + i * B / 6, 0.35 + i * 0.09); P1.play(hz("F4") * 2 ** ([0, 2, 4, 5, 7, 9][i] / 12), at + 2 * B + i * B / 6, B / 6, 0.6, 0.25)
sweep(T["four"], 12, True, 0.4); slam(T["four"], [T["four"] + 12, T["four"] + B + 7], ["F5", "Bb5"])
# The menu.
t = T["select"]; bass(t, "Bb2:.5 -:.5 F2:.5 -:.5 Bb2:.5 -:.5 Eb3:.5 -:.5 F2:.5 -:.5 F2:1"); tune(P1, t, "D5:.5 F5:.5 D5:.5 C5:.5 Bb4:1 G4:.5 Bb4:.5 C5:1 -:1", 0.8, 0.25); drums(t, 1, 1, .6); boom(t + 3 * B, .6); snap_(t + 4 * B, .45); [tick(t + (3.5 + k) * B, .3) for k in range(2)]
for k in range(1, 5): menu(t + k * B)
chosen(t + 5 * B); sweep(t + 5 * B + 11, 17, True, 0.55)
# Four worlds, one tune, four moods.
t = T["kuvia"]; tune(P1, t, "Bb4:1 D5:.5 F5:.5 Bb5:1 A5:.5 G5:.5 F5:2", 0.85, 0.5); bass(t, "Bb2:1 F2:.5 Bb2:.5 D3:1 F2:1 C3:.5 F2:.5 A2:1"); chug(t, 3, "Bb3", MAJ); chug(t + 3 * B, 3, "F3", MAJ); drums(t, 2, 1, .85)
def scroll(at): sweep(at, 15, False, 0.6)
t = T["descent"]; scroll(t); tune(P1, t, "G3:1 Bb3:.5 D4:.5 G4:1 F#4:.5 A4:.5 D4:2", 0.95, 0.25); bass(t, "G2:.5 G2:.5 -:.5 G2:.5 F#2:.5 G2:.5 D2:.5 D2:.5 -:.5 D2:.5 C#2:.5 D2:.5", 1); chug(t, 3, "G4", [0, 3, 7, 3], .3, .125, 2); chug(t + 3 * B, 3, "D4", [0, 4, 7, 4], .3, .125, 2)
for k in range(6): boom(t + k * B, .8); NZ.play(9000, t + (k + .5) * B, 4, .45, 1, 2)
t = T["elevator"]; scroll(t); tune(P1, t, "G5:.5 Eb5:.5 G5:.5 Bb5:.5 G5:1 E5:.5 G5:.5 Bb5:.5 C6:.5 A5:1", 0.75, 0.125, .7); bass(t, "Eb3:1 G2:1 Bb2:1 C3:1 E3:1 F3:1"); chug(t, 3, "Eb4", [0, 4, 7, 9], .34, .5, 2); chug(t + 3 * B, 2, "C4", DOM, .34, .5, 2); chug(t + 5 * B, 1, "F4", MAJ, .34, .5, 2)
for k in range(6): tick(t + k * B, .45); tick(t + (k + .66) * B, .3); (snap_(t + k * B, .4) if k % 3 else boom(t + k * B, .7))
Y = {k: int(v) for k, v in re.findall(r"(TYPE|ADDR) = (\d+)", js)}   # captions: a blip for every other letter, then the address
for w, a, b_ in (("kuvia", "6 a.m. in January.", "F5"), ("descent", "The basement goes on.", "D5"), ("elevator", "Too many buttons.", "G5"), ("quad", "The map won't help.", "A5")):
    for i, c in enumerate(a):
        if i % 2 == 0 and c != " ": P2.play(620 + 70 * (i * 5 % 3), T[w] + Y["TYPE"] + i, 1.4, .6, .5, fx=True)
    P2.play(hz(b_), T[w] + Y["ADDR"], 3, .8, .125, fx=True); P2.play(hz(b_) * 1.5, T[w] + Y["ADDR"] + 3, 5, .8, .125, 1.2, fx=True)
DOORS = T["elevator"] + 2 * B; P2.play(hz("D6"), DOORS, 7, .95, .5, .3, fx=True); P2.play(hz("A#5"), DOORS + 7, 24, .95, .5, .5, fx=True)
t = T["quad"]; scroll(t); tune(P1, t, "C6:.5 A5:.5 C6:.5 D6:.5 Eb6:1 D6:1 Bb5:.5 F5:.5 Bb5:1", 0.9, 0.5); bass(t, "F2:.5 F3:.5 F2:.5 F3:.5 A2:.5 C3:.5 Bb2:.5 Bb3:.5 F2:.5 F3:.5 Bb2:1", 1); chug(t, 3, "F3", DOM, .45); chug(t + 3 * B, 3, "Bb3", MAJ, .45); drums(t, 2, 2)
t = T["rare"]; sweep(t, 12, True, .4); slam(t, [t + 12, t + B + 7], ["Eb5", "F#5"])
# The encounter, in G minor. A sting, then a walking bass while the letters come out.
t = T["fight"]
for i in range(11): P1.play(hz("G6") * 2 ** (-(i * 3 + (i % 2) * 5) / 12), t + i * 2.5, 2.5, .95, .25)
sweep(t, 26, False, .7); WV.play(hz("G3"), t, 26, 1, to=hz("G2"))
for b in range(1, 8):
    bass(t + b * B, ["G2:.5 D3:.5", "Bb2:.5 G2:.5", "C3:.5 G2:.5", "Eb3:.5 C3:.5", "D3:.5 A2:.5", "C3:.5 Eb3:.5", "D3:.25 D3:.25 -:.5"][b - 1], .95)
    if b != 4: boom(t + b * B, .7)      # nothing helps the obvious answer along
    if b != 7: tick(t + (b + .5) * B, .35)   # and a short hole before the rare one
for b in range(3, 8): P1.play(hz(["A#4", "D5", "C5", "A#4", "F#4"][b - 3]), t + b * B, 12, .55, .125, .3); b < 7 and P1.play(hz(["D5", "G5", "D#5", "C5", "A4"][b - 3]), t + (b + .5) * B, 12, .5, .125, .3)
for i, c in enumerate("Name a Catholic pope."):
    if c != " ": P2.play(620 + 70 * (i * 5 % 3), t + F["ask"] + i * 2, 1.4, .75, .5, fx=True)
for i in range(3): P2.play(hz("D5") * 2 ** (i * 2 / 12), t + F["leo"] + i * 7, 4, .95, .25, fx=True)
for i in range(7): P2.play(hz("D5") * 2 ** (i * 2 / 12), t + F["hyg"] + i * 5, 3.5, .95, .25, fx=True)
P2.play(hz("G3"), t + F["ten"] + 6, 14, .6, .5, 1, to=hz("D3"), fx=True)   # that was not very effective
# A hundred: everything else gets out of the way.
h = t + F["hundred"]; boom(h, 1); sweep(h + 2, 20, True, .7); WV.play(hz("A#2"), h, B, 1); P1.play(hz("A#5"), h, 14, 1, .5, fx=True); P2.play(hz("D6"), h, 14, 1, .5, fx=True); tune(P1, h + 14, "F5:.17 F5:.17 F5:.16 Bb5:1 F5:.5 Bb5:.5 D6:1", 1, .5, .9, 0); bass(h + B, "Bb2:1 Bb2:.5 D3:.5 F3:1"); chug(h + B, 3, "Bb3", MAJ, .55); drums(h + B, 1, 2)
# The loop at the end.
t = T["end"]; tune(P1, t, "Eb6:.5 D6:.5 C6:.5 Bb5:.5 G5:1 A5:.5 Bb5:.5 C6:1 A5:.5 C6:.5", 1, .5); bass(t, "Eb3:.5 Eb2:.5 G2:.5 Eb3:.5 Bb2:.5 G2:.5 F2:.5 F3:.5 C3:.5 F3:.5 A2:.5 F2:.5", 1); chug(t, 3, "Eb4", MAJ, .5); chug(t + 3 * B, 3, "F4", DOM, .5); drums(t, 2, 2)
z = t + 6 * B; P1.play(hz("A#5"), z, 36, 1, .5, .22); P2.play(hz("A#4"), z, 36, .7, .25, .2, arp=[0, 4, 7]); WV.play(hz("A#2"), z, 34, 1, decay=.2); boom(z, 1); NZ.play(20000, z + 6, 24, .5, 0, .35)

b = Band(END / 60, 60 * 60 / B, os.environ.get("CLIPS", ""))
for ch, vol, pan in ((P1, .16, -.22), (P2, .15, .22), (WV, .20, 0), (NZ, .16, 0)): b.music.add(ch.render(), 0, vol, pan)
b.app(10, (T["fight"] + F["ten"]) / 60, 0.6); b.app(100, h / 60, 1.0); b.wet.b[:] = 0   # dry: there was no echo in a handheld
b.finish(sys.argv[1], fade=.08)
