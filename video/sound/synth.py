"""A very small chip: pulse waves, a triangle bass, noise drums, and the bell from src/lib/sound.ts. Everything is made here."""
import numpy as np, wave
SR = 48000
N = {n: i for i, n in enumerate("C C# D D# E F F# G G# A A# B".split())}
def hz(name):
    """'F#4' to hertz."""
    return 440.0 * 2 ** ((N[name[:-1]] + 12 * (int(name[-1]) + 1) - 69) / 12)
def env(n, a, d, s, r, hold):
    """Attack, decay, sustain level, release, in seconds. hold is the note length."""
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-6), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-6)))
    return e * np.where(t > hold, np.exp(-(t - hold) / max(r, 1e-6)), 1)
def blep(ph, dt):
    """Rounds the corners of a square just enough to stop aliasing."""
    o = np.zeros_like(ph); m = ph < dt; x = ph[m] / dt; o[m] = x + x - x * x - 1
    m = ph > 1 - dt; x = (ph[m] - 1) / dt; o[m] = x * x + x + x + 1; return o
def pulse(f, n, duty=0.5, vib=0.0, slide=None):
    t = np.arange(n) / SR; fr = np.full(n, float(f))
    if slide: fr = f * (slide / f) ** np.clip(t / (n / SR), 0, 1)
    if vib: fr = fr * (1 + vib * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.12) / 0.2, 0, 1))
    ph = np.cumsum(fr) / SR; a = ph % 1; b = (ph + 1 - duty) % 1; dt = np.maximum(fr, 1) / SR; dt = float(dt.mean())
    return (np.where(a < duty, 1.0, -1.0) + blep(a, dt) - blep(b, dt)) - (2 * duty - 1)
def tri(f, n, slide=None):
    t = np.arange(n) / SR; fr = np.full(n, float(f)) if not slide else f * (slide / f) ** np.clip(t / (n / SR), 0, 1)
    ph = (np.cumsum(fr) / SR) % 1; x = 4 * np.abs(ph - 0.5) - 1
    return np.round(x * 15) / 15 * 0.85 + x * 0.15   # a hint of the 4-bit staircase
def noise(n, rate=SR, seed=1):
    r = np.random.default_rng(seed); k = max(1, int(SR / rate)); return np.repeat(r.uniform(-1, 1, n // k + 2), k)[:n]
def lp(x, fc):
    """One-pole low pass in blocks of fft, fine for whole tracks."""
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR); g = 1 / np.sqrt(1 + (f / fc) ** 4); return np.fft.irfft(X * (g if x.ndim == 1 else g[:, None]), len(x), axis=0)
def hp(x, fc):
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR); g = f ** 2 / (f ** 2 + fc ** 2); return np.fft.irfft(X * (g if x.ndim == 1 else g[:, None]), len(x), axis=0)
class Track:
    def __init__(s, seconds): s.n = int(seconds * SR); s.b = np.zeros((s.n, 2))
    def add(s, x, at, vol=1.0, pan=0.0):
        i = int(round(at * SR)); 
        if i >= s.n: return
        if i < 0: x = x[-i:]; i = 0
        x = x[: s.n - i]; s.b[i:i + len(x), 0] += x * vol * np.cos((pan + 1) * np.pi / 4) * 1.414; s.b[i:i + len(x), 1] += x * vol * np.sin((pan + 1) * np.pi / 4) * 1.414
def note(kind, f, length, duty=0.5, a=0.004, d=0.25, sus=0.5, r=0.05, vib=0.0):
    n = int((length + r * 5) * SR); w = tri(f, n) if kind == "tri" else np.sin(2 * np.pi * f * np.arange(n) / SR) if kind == "sine" else pulse(f, n, duty, vib)
    return w * env(n, a, d, sus, r, length) * np.minimum(1, np.arange(n)[::-1] / 200)
def bell(f, length=3.2):
    """Same partials as the game's bell."""
    n = int(length * SR); t = np.arange(n) / SR; return sum(np.sin(2 * np.pi * f * m * t) * np.exp(-t * (i + 1) * 5.2 / 2.4) / (i + 1) for i, m in enumerate([1, 2, 2.4, 3, 4.5])) * np.minimum(1, t / 0.004) * np.minimum(1, np.arange(n)[::-1] / 2000)
def kick(): n = int(0.22 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * np.cumsum(48 + 130 * np.exp(-t * 38)) / SR) * np.exp(-t * 15) * np.minimum(1, np.arange(n)[::-1] / 300)
def snare(seed=3): n = int(0.16 * SR); t = np.arange(n) / SR; return (noise(n, 16000, seed) * 0.75 + tri(190, n) * 0.4) * np.exp(-t * 26)
def hat(seed=5, long=False): n = int((0.12 if long else 0.035) * SR); t = np.arange(n) / SR; return hp(noise(n, SR, seed), 6500) * np.exp(-t * (24 if long else 110))
def step(seed): n = int(0.05 * SR); t = np.arange(n) / SR; return lp(noise(n, 9000, seed), 2600) * np.exp(-t * 70)   # a boot in snow
def click(seed): n = int(0.022 * SR); t = np.arange(n) / SR; return lp(noise(n, 14000, seed), 4200) * np.exp(-t * 220) + np.sin(2 * np.pi * (310 + 40 * (seed % 4)) * t) * np.exp(-t * 190) * 0.6  # a key
def whoosh(length=0.5, up=True, seed=9):
    n = int(length * SR); t = np.arange(n) / SR / length; x = noise(n, SR, seed); lo, hi = lp(x, 900), hp(lp(x, 5200), 900); k = t if up else 1 - t
    return (lo * (1 - k) + hi * k) * np.sin(np.pi * t) ** 2
def echo(x, delay, fb=0.35, times=4, damp=3500):
    o = x.copy(); y = x; d = int(delay * SR)
    for i in range(times): y = lp(np.vstack([np.zeros((d, 2)), y])[: len(x)], damp)[:, ::-1] * fb; o += y
    return o
def app_tone(s):
    """One oscillator exactly as src/lib/sound.ts plays it, from the capture's log."""
    n = int((s["len"] + 0.02) * SR); t = np.arange(n) / SR; w = {"square": lambda: pulse(s["freq"], n), "triangle": lambda: tri(s["freq"], n), "sine": lambda: np.sin(2 * np.pi * s["freq"] * t)}[s["type"]]()
    v = s["vol"]; e = np.where(t < 0.008, v * t / 0.008, v * (0.0001 / v) ** np.clip((t - 0.008) / max(s["len"] - 0.008, 1e-3), 0, 1)); return w * e * np.minimum(1, np.arange(n)[::-1] / 60)
def save(path, x):
    y = np.clip(x, -1, 1); y = (y * 32767 + np.random.default_rng(0).uniform(-0.5, 0.5, y.shape)).astype("<i2")
    with wave.open(path, "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes())
