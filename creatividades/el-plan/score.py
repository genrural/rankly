# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa>=0.10", "numpy", "scipy", "soundfile"]
# ///
"""El Plan · Rumbo a Asturias: heist-thriller score. 100 BPM (1 beat = 0.6 s), D minor, 37 s.
Same grid as beats.json (offset ~0), so every HITS beat in film.js lands on this music.
Writes audio/music.wav only (beats.json is kept: the grid is identical)."""
import os, sys
from pathlib import Path
import numpy as np
import soundfile as sf

sys.path.insert(0, str(Path(os.environ["MOTION_REEL_SKILL"]) / "scripts"))
from dsp import *  # noqa

HERE = Path(__file__).resolve().parent
BPM, DUR = 100, 43.0
BEAT = 60 / BPM
T = lambda b: b * BEAT
seed(7)
drums, perc, bass, music, fx = (Bus(DUR, BPM) for _ in range(5))

def tick(f=5200, length=0.05):
    n = int(length * SR); t = tvec(n)
    x = filt(rng.standard_normal(n), "bandpass", [f * 0.7, f * 1.3]) + 0.6 * np.sin(2 * np.pi * f * 0.5 * t)
    return x * np.exp(-t / 0.008)

def tock():
    return tick(2600, 0.06) * 0.9

def heartbeat():
    n = int(0.5 * SR); t = tvec(n)
    f = 38 + 30 * np.exp(-t / 0.05)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.12)
    return np.tanh(2 * x)

def strings(notes, length, cutoff=(600, 2400), attack=0.6):
    return pad_chord(notes, length, cutoff, attack=attack, release=0.6, voices=5, detune=0.08)

def boom():
    n = int(3.5 * SR); t = tvec(n)
    noise = filt(rng.standard_normal(n), "lowpass", 900) * np.exp(-t / 0.6)
    crackle = filt(rng.standard_normal(n), "highpass", 3000) * np.exp(-t / 0.25) * 0.5
    return np.tanh(1.5 * (noise + crackle)) * 0.8

# harmony: Dm - Bb - Gm - A  (i - VI - iv - V), 4 beats each
CH = [(["D3", "F3", "A3", "D4"], "D2"), (["Bb2", "D3", "F3", "Bb3"], "Bb1"),
      (["G2", "Bb2", "D3", "G3"], "G1"), (["A2", "C#3", "E3", "A3"], "A1")]
def chord(b): return CH[int(b // 4) % 4]

# ---------------- intro b0-5: drone + clock; hit at 2.3 (EL PLAN)
music.add(strings(["D2", "A2", "D3"], T(5.5), (300, 900), attack=1.2), 0, 0.5)
for b in np.arange(0, 5, 1.0):
    drums.add(tick(), b, 0.35, pan=0.3); drums.add(tock(), b + 0.5, 0.22, pan=-0.3)
fx.add(sub_drop(1.6, 70, 28), 2.3, 0.9)
music.add(strings(["D3", "F3", "A3"], T(2.6), (2000, 700), attack=0.01), 2.3, 0.35)

# ---------------- ostinato b5-44 (silent 44-50), returns 50-56
OST = ["D4", "D4", "F4", "D4", "E4", "D4", "A4", "G4"]
def ost_on(b): return 5 <= b < 44 or 50 <= b < 58
b = 5.0
while b < 58:
    if ost_on(b):
        i = int(round((b - 5) * 2)) % 8
        root_shift = {"D2": 0, "Bb1": -4, "G1": -7, "A1": -5}[chord(b - 5)[1]] if b >= 20 else 0
        nt = note_name(midi(OST[i]) + root_shift)
        g = 0.16 if b < 20 else 0.22
        perc.add(ks_pluck(hz(nt), 0.5, 0.45, 0.15), b, g, pan=0.25 if i % 2 else -0.25)
    b += 0.5

# ---------------- bass pulse (8ths) b5-44 and b50-58
b = 5.0
while b < 58:
    if ost_on(b):
        root = chord(b - 5)[1] if b >= 12 else "D2"
        bass.add(bass_note(root, T(0.45), 500 if b < 20 else 800), b, 0.32 if b < 20 else 0.42)
    b += 0.5

# ---------------- strings pads per bar
for bb in range(5, 44, 4):
    notes, _ = chord(bb - 5) if bb >= 12 else (["D3", "F3", "A3"], None)
    music.add(strings(notes, T(4.2), (500, 1600) if bb < 20 else (800, 3000), attack=0.4), bb, 0.22 if bb < 20 else 0.3)
for bb in range(50, 58, 4):
    music.add(strings(chord(bb - 5)[0], T(4.2), (900, 3200), attack=0.3), bb, 0.32)

# ---------------- clock keeps ticking under the recap
for b in np.arange(5, 20, 1.0):
    drums.add(tick(), b, 0.18, pan=0.3)

# ---------------- reveal riser into 17.5 (LA REALIDAD)
fx.add(riser(T(2.5)), 15.0, 0.1)
fx.add(sub_drop(1.2), 17.5, 0.7)
music.add(crash(1.2), 17.5, 0.05)

# ---------------- drums b20-44: half-time thriller groove, builds at 36
for b in range(20, 44):
    if b % 4 == 0: drums.add(kick(), b, 0.85)
    if b % 4 == 2: drums.add(clap(True), b, 0.38, pan=0.05)
    if b >= 29 and b % 4 == 3: drums.add(kick(True), b + 0.5, 0.5)
    drums.add(hat(), b + 0.5, 0.12 if b < 36 else 0.18, pan=0.25)
    if b >= 36:
        drums.add(hat(), b + 0.25, 0.06, pan=-0.3); drums.add(hat(), b + 0.75, 0.06, pan=-0.3)
        if b % 2 == 1: drums.add(kick(), b, 0.6)
music.add(crash(1.2), 36, 0.05)
fx.add(riser(T(3.0)), 41.0, 0.08)

# ---------------- b44-48.5: everything drops; heartbeat + fast clock, riser to the boom
for k, b in enumerate(np.arange(44, 48.5, 1.0)):
    fx.add(heartbeat(), b, 0.7); fx.add(heartbeat(), b + 0.28, 0.45)
for b in np.arange(44, 48.5, 0.5):
    drums.add(tick(), b, 0.25 + 0.04 * (b - 44), pan=0.2)
music.add(strings(["D2", "D3", "Eb3"], T(4.6), (300, 1400), attack=1.5), 44, 0.3)
fx.add(riser(T(2.5)), 46.0, 0.15)

# ---------------- b48.5 BOOM
fx.add(boom(), 48.5, 1.0)
fx.add(sub_drop(2.2, 80, 24), 48.5, 1.0)
music.add(crash(2.0), 48.5, 0.12)

# ---------------- b50-55 destination: groove returns, four on the floor
for b in range(50, 55):
    drums.add(kick(), b, 0.8); drums.add(hat(), b + 0.5, 0.15, pan=0.25)
    if b % 2 == 1: drums.add(clap(), b, 0.35)
music.add(crash(1.2), 51.2, 0.05)

# ---------------- b55-end countdown: clock on the whole seconds (in sync with the digits), final chord on 58
for s in range(33, 43):
    drums.add(tick(), 0, 0.42, pan=0.2, at=float(s)); drums.add(tock(), 0, 0.3, pan=-0.2, at=s + 0.5)
for b in range(55, 58):
    drums.add(kick(), b, 0.6)
music.add(strings(["D2", "A2", "D3"], T(10), (400, 900), attack=1.5), 62, 0.3)
fx.add(heartbeat(), 0, 0.5, at=39.0); fx.add(heartbeat(), 0, 0.35, at=39.28); fx.add(heartbeat(), 0, 0.5, at=40.0); fx.add(heartbeat(), 0, 0.35, at=40.28)
music.add(strings(["D2", "A2", "D3", "F3", "A3", "D4"], T(6), (2500, 500), attack=0.02), 58, 0.45)
fx.add(sub_drop(1.5), 58, 0.6)

n = int(SR * DUR)
mix = drums.x + perc.x * 1.0 + bass.x + reverb(music.x, 0.35) + fx.x
mix = reverb(mix, 0.12, length=1.2, decay=0.3)[:, :n]
fade = np.ones(n); fade[-int(1.5 * SR):] = np.linspace(1, 0, int(1.5 * SR))
mix = mix * fade
mix = mix / np.max(np.abs(mix)) * 0.89
sf.write(HERE / "music.wav", mix.T, SR)
print("music.wav", mix.shape[1] / SR, "s")
