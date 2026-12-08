# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa>=0.10", "numpy", "scipy", "soundfile"]
# ///
"""Intro bed (17.78 s) under the hooded-narrator clip: same world as score.py, quieter, rises into the montage."""
import os, sys
from pathlib import Path
import numpy as np, soundfile as sf
sys.path.insert(0, str(Path(os.environ["MOTION_REEL_SKILL"]) / "scripts"))
from dsp import *  # noqa
HERE = Path(__file__).resolve().parent
BPM, DUR = 100, 17.78
T = lambda b: b * 0.6
seed(11)
music, drums, perc, fx = (Bus(DUR, BPM) for _ in range(4))
def tick(f=5200, length=0.05):
    n = int(length * SR); t = tvec(n)
    x = filt(rng.standard_normal(n), "bandpass", [f * 0.7, f * 1.3]) + 0.6 * np.sin(2 * np.pi * f * 0.5 * t)
    return x * np.exp(-t / 0.008)
strings = lambda notes, length, cut, attack=1.0: pad_chord(notes, length, cut, attack=attack, release=0.8, voices=5, detune=0.08)
music.add(strings(["D2", "A2", "D3"], DUR, (250, 1200), attack=2.5), 0, 0.55)
music.add(strings(["F3", "A3", "D4"], 10, (400, 1500), attack=3), 12, 0.25)
for b in np.arange(0, DUR / 0.6, 1.0):
    drums.add(tick(), b, 0.22, pan=0.3); drums.add(tick(2600, 0.06), b + 0.5, 0.14, pan=-0.3)
OST = ["D4", "D4", "F4", "D4", "E4", "D4", "A4", "G4"]
for i, b in enumerate(np.arange(10, DUR / 0.6 - 0.5, 0.5)):
    perc.add(ks_pluck(hz(OST[i % 8]), 0.5, 0.4, 0.1), b, 0.1 + 0.004 * i, pan=0.25 if i % 2 else -0.25)
    if i % 2 == 0: perc.add(bass_note("D2", 0.25, 400), b, 0.22)
fx.add(riser(3.0), 0, 0.18, at=DUR - 3.0)
n = int(SR * DUR)
mix = (music.x + drums.x + perc.x + fx.x)
mix = reverb(mix, 0.25)[:, :n]
mix[:, :int(1.5 * SR)] *= np.linspace(0, 1, int(1.5 * SR))
mix = mix / np.max(np.abs(mix)) * 0.8
sf.write(HERE / "intro_music.wav", mix.T, SR); print("intro_music.wav", DUR)
