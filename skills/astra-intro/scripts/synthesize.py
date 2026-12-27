"""Optional developer build. Recreate the original 510-frame stereo effects.
The packaged WAV is used at runtime. No Python installation is needed to render.
"""
import sys
import wave
from pathlib import Path
import numpy as np
target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / 'assets' / 'sfx.wav'
target.parent.mkdir(parents=True, exist_ok=True)
sr = 44100
dest = np.zeros((510 * 735, 2))
rng = np.random.default_rng(448)

def time(n):
    return n / 60

def add(at, v, gain=1, pan=0):
    offset = round(at * sr)
    size = min(len(v), len(dest) - offset)
    if size <= 0:
        return
    d = v[:size] * gain
    dest[offset:offset + size, 0] += d * np.sqrt(1 - pan)
    dest[offset:offset + size, 1] += d * np.sqrt(1 + pan)

def noise(t, freq, width):
    x = rng.normal(size=len(t))
    d = np.fft.rfft(x)
    hz = np.fft.rfftfreq(len(t), 1 / sr)
    d *= np.exp(-0.5 * ((hz - freq) / width) ** 2) * np.minimum(1, hz / 220)
    q = np.fft.irfft(d, len(t))
    return q / np.std(q)

def click(at, amp=1, pitch=1, pan=0, keyboard=False):
    t = np.arange(round(sr * 0.082)) / sr

    def impulse(hz, k):
        return np.sin(2 * np.pi * t * hz * pitch) * np.exp(-t * k)
    v = 0.108 * impulse(730, 102) + 0.123 * impulse(2830, 260) + 0.091 * impulse(4370, 275) + 0.14 * noise(t, 4000, 2450) * np.exp(-t * 303) + 0.035 * noise(t, 1190, 580) * np.exp(-t * 118)
    v += 0.116 * impulse(242 if keyboard else 340, 64)
    if keyboard:
        v = 0.155 * noise(t, 3700, 2230) * np.exp(-t * 269) + 0.108 * noise(t, 1300, 540) * np.exp(-t * 128) + 0.132 * noise(t, 485, 215) * np.exp(-t * 108) + 0.052 * impulse(225, 91) + 0.036 * impulse(1020, 122)
    else:
        v = 0.39 * v + 0.21 * noise(t, 3490, 2170) * np.exp(-t * 320) + 0.11 * noise(t, 1450, 760) * np.exp(-t * 185) + 0.075 * impulse(402, 180)
    v *= 1 - np.exp(-t * 14000)
    add(at, v, amp, pan)
    add(at + (0.018 if keyboard else 0.042), v[::1] * 0.42, amp, pan * 0.7)

def blip(at, hz, amp=1, pan=0, duration=0.11):
    t = np.arange(int(sr * duration)) / sr
    p = 2 * np.pi * hz * (t - 0.0018 * (1 - np.exp(-t / 0.006)))
    env = (1 - np.exp(-t * 1500)) * np.exp(-6 * t / duration)
    v = (np.sin(p) + 0.22 * np.sin(2 * p + 0.26) + 0.11 * np.sin(p * 3.03)) * env
    add(at, v, 0.205 * amp, pan)
    add(at + 0.022, v, 0.016 * amp, -pan)

def sweep(start, stop, vol, reverse=False):
    dt = time(stop) - time(start)
    t = np.arange(int(sr * dt)) / sr
    p = t / dt
    u = 1 - p if reverse else p
    env = np.sin(p * np.pi) ** 2.4
    for side in [-1, 1]:
        v = (noise(t, 320, 149) * 0.68 + noise(t, 1340, 880) * 0.33 * u + noise(t, 5310, 2138) * 0.14 * u) * env
        add(time(start), v, vol * 0.58, side * 0.65)
sweep(13, 53, 0.061)
click(time(59), 1.03, 1.12, 0.12)
click(time(95), 0.91, 0.89, -0.07)
click(time(120), 0.77, 1.11, -0.22)
for j, (frame, freq) in enumerate(zip([130, 140, 150, 160, 170], [545, 682, 824, 1010, 1250])):
    at = time(frame)
    click(at, 0.37, 0.91 + 0.07 * j, (j - 2) * 0.14)
    blip(at, freq, 0.9 + j * 0.055, (j - 2) * 0.14, 0.103 if j < 4 else 0.195)
click(time(205), 0.97, 1.12, -0.19)
blip(time(205), 1130, 0.63, -0.1, 0.117)
blip(time(205) + 0.043, 1670, 0.56, 0.1, 0.168)
z = np.arange(round(0.102 * sr)) / sr
add(time(205), noise(z, 4910, 2050) * np.exp(-z * 42), 0.053, -0.17)
sweep(219, 247, 0.052, True)
click(time(235), 0.68, 1.06, -0.05)
for j in range(23):
    p = j / 22
    at = time(248 + 80 * p) + rng.uniform(-0.004, 0.004)
    click(at, rng.uniform(0.4, 0.69), rng.uniform(0.61, 1.36), rng.uniform(-0.16, 0.16), True)
click(time(347), 1.04, 0.8, 0.19)
blip(time(349), 657, 0.49, 0.1, 0.146)
sweep(347, 370, 0.048)
for j in range(6):
    click(time(371 + j * 4), 0.28, 1.12 + 0.1 * np.sin(j), -0.12, True)
blip(time(395), 853, 0.53, -0.12, 0.186)
sweep(455, 510, 0.09)
dest *= 0.77 / abs(dest).max()
dest[-512:] *= np.linspace(1, 0, 512)[:, None]
with wave.open(str(target), 'wb') as w:
    w.setparams((2, 2, sr, 0, 'NONE', 'not compressed'))
    w.writeframes(np.round(dest * 32767).astype('<i2').tobytes())
