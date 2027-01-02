"""The band and the mixing desk for the styles. b = Band(seconds, bpm, clips); b.lead("G4", at, beats) ...; b.finish("out.wav"). Times are in seconds."""
import json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from synth import *
APP = {10: [330], 30: [330, 392], 60: [330, 392, 494], 85: [330, 392, 494, 587], 100: [392, 494, 587, 784, 988, 1175]}
class Band:
    def __init__(s, seconds, bpm, clips): s.len, s.beat, s.clips = seconds, 60 / bpm, clips; s.music, s.fx, s.wet = Track(seconds), Track(seconds), Track(seconds)
    def lead(s, n, at, beats, vol=0.075, duty=0.25, pan=0.0, vib=0.004): x = note("pulse", hz(n), beats * s.beat * 0.92, duty, d=0.35, sus=0.55, r=0.06, vib=vib); s.music.add(x, at, vol, pan); s.wet.add(x, at, vol * 0.5, -pan)
    def tri(s, n, at, beats, vol=0.2): s.music.add(note("tri", hz(n), beats * s.beat * 0.9, d=0.5, sus=0.65, r=0.05), at, vol)
    def bass(s, n, at, beats, vol=0.24):
        s.music.add(note("tri", hz(n), beats * s.beat * 0.86, d=0.6, sus=0.75, r=0.03), at, vol); up = hz(n) * (4 if hz(n) < 60 else 2)
        s.music.add(lp(note("pulse", up, beats * s.beat * 0.7, 0.5, d=0.22, sus=0.45, r=0.03), 2200), at, vol * 0.30)   # an octave up, because a phone has no bass
    def pluck(s, n, at, vol=0.04, pan=0.0, duty=0.125, length=0.09): x = note("pulse", hz(n), length, duty, d=0.07, sus=0.2, r=0.05); s.music.add(x, at, vol, pan); s.wet.add(x, at, vol * 0.6, -pan)
    def arp(s, names, at, beats, vol=0.034, per=4):
        for i in range(int(beats * per)): s.pluck(names[i % len(names)], at + i * s.beat / per, vol * (1.15 if i % per == 0 else 0.85), 0.45 if i % 2 else -0.45)
    def pad(s, names, at, secs, vol=0.02, attack=0.18):
        for i, n in enumerate(names):
            for det, pan in ((0.998, -0.6), (1.002, 0.6)): k = int((secs + 0.8) * SR); s.music.add(lp(pulse(hz(n) * det, k, 0.5), 1500) * env(k, attack, 9, 1, 0.16, secs), at, vol, pan * (0.5 + i * 0.2))
    def drums(s, at, beats, kicks=(0, 2), snares=(1, 3), hats=2, vol=1.0):
        for b in range(int(beats)):
            t = at + b * s.beat
            if b % 4 in kicks: s.music.add(kick(), t, 0.40 * vol); s.music.add(click(b), t, 0.10 * vol)
            if b % 4 in snares: s.music.add(snare(b + 3), t, 0.15 * vol, 0.08)
            for h in range(hats): s.music.add(hat(b * 7 + h, long=(h == hats - 1 and b % 4 == 3)), t + h / hats * s.beat, (0.07 if h == 0 else 0.045) * vol, 0.3)
    def ring(s, f, at, vol=0.12, pan=0.0): x = bell(f if not isinstance(f, str) else hz(f)); s.music.add(x, at, vol, pan); s.wet.add(x, at, vol * 0.6, -pan)
    def app(s, points, at, vol=1.0):
        """The game's own sound for an answer."""
        for i, f in enumerate(APP[points]): x = app_tone({"freq": f, "type": "square", "vol": 0.05, "len": 0.16}); s.fx.add(x, at + i * 0.075, 3.4 * vol, -0.3 + i * 0.12 if points > 10 else 0); s.wet.add(x, at + i * 0.075, vol * 1.2)
    def clip(s, name): return json.load(open(f"{s.clips}/{name}/clip.json"))
    def logged(s, name, start, first=0, last=None, speed=1.0, keys=0.42):
        """Everything the game played during a clip, and a click for every key. first and last are clip frames; start is when frame `first` is on screen."""
        c = s.clip(name); last = c["frames"] if last is None else last; when = lambda f: start + (f - first) / 60 / speed
        for t in c["sounds"]:
            if first <= t["t"] * 60 < last: s.fx.add(app_tone(t), when(t["t"] * 60), 3.4 * (0.62 if t["type"] == "square" and t["freq"] < 180 else 1.6 if t["freq"] == 880 else 1))
        for k, v in c["marks"].items():
            if k.startswith("key.") and first <= v < last: s.fx.add(click(int(k[4:]) * 5 + v), when(v), keys, -0.12 + (v % 5) * 0.06)
    def thud(s, at, vol=0.3): s.fx.add(kick(), at, vol); s.fx.add(lp(noise(int(0.08 * SR), 12000, 4), 1800) * np.exp(-np.arange(int(0.08 * SR)) / SR * 50), at, vol * 0.7)   # paper landing
    def steps(s, at, secs, every=0.25, vol=0.2):
        for i in range(int(secs / every)): s.fx.add(step(40 + i), at + i * every, vol, -0.15 if i % 2 else 0.15)   # boots in snow
    def wind(s, at, secs, vol=0.12, cut=700, seed=31): k = int(secs * SR); q = np.arange(k) / SR; s.fx.add(lp(noise(k, SR, seed), cut) * (0.55 + 0.45 * np.sin(q * 1.9)) * np.minimum(1, q / 0.5) * np.minimum(1, q[::-1] / 0.8), at, vol)
    def finish(s, dest, lufs=-14, fade=0.3):
        room = hp(echo(s.wet.b, s.beat * 0.75, 0.32, 4), 250) * 0.42; x = hp(s.music.b, 32) * 0.92 + s.fx.b + room; x = x / np.abs(x).max(); x = np.tanh(x * 1.7) / np.tanh(1.7)
        q = np.arange(len(x)) / SR; x *= np.minimum(1, (s.len - q) / fade)[:, None] * np.minimum(1, q / 0.002)[:, None]; raw = dest + ".raw.wav"; save(raw, x * 0.8)
        probe = subprocess.run(["ffmpeg", "-hide_banner", "-i", raw, "-af", "loudnorm=I=-14:TP=-1.5:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; gain = lufs - float(json.loads(probe[probe.rindex("{"):])["input_i"])
        subprocess.check_call(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", f"volume={gain}dB,aresample=192000,alimiter=limit=0.8:attack=2:release=60:level=0,aresample=48000", "-ar", "48000", "-c:a", "pcm_s16le", dest]); os.remove(raw)
