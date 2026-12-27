"""Adds synthesised drums and bass to the demo guitar. Usage: demo-band.py guitar.f32 di.wav out.wav"""
import sys
import numpy as np, soundfile as sf
from scipy.signal import stft, butter, sosfilt
R = 48000
g = np.fromfile(sys.argv[1], '<f4'); di, _ = sf.read(sys.argv[2]); n = len(g)
rng = np.random.default_rng(7)
_, t, Z = stft(di, R, nperseg=1024, noverlap=1024 - 240)
o = np.maximum(0, np.diff(np.log1p(100 * abs(Z)), axis=1)).sum(0); o -= o.mean()
def fit(b):
    p = 200 * 60 / b / 2
    return max((sum(o[int(round(ph + k * p))] for k in range(int((len(o) - ph - 1) / p))), ph, b) for ph in np.arange(0, 2 * p, 1))
_, ph, bpm = max(fit(b) for b in np.arange(160, 167, .1))
beat = 60 / bpm; start = ph / 200
while start - beat > 0: start -= beat
print('bpm', round(bpm, 1), 'start', round(start, 3))
out = np.zeros(n + R)
def put(x, at, gain):
    i = int(at * R)
    if 0 <= i < n: out[i:i + len(x)] += (gain * x)[:len(out) - i]
tt = np.arange(int(.35 * R)) / R
kick = np.sin(2 * np.pi * (48 * tt + 9 * (1 - np.exp(-tt * 32)))) * np.exp(-tt * 13)
noise = rng.standard_normal(len(tt))
snare = sosfilt(butter(2, [900, 9000], 'band', fs=R, output='sos'), noise) * np.exp(-tt * 19) + .6 * np.sin(2 * np.pi * 190 * tt) * np.exp(-tt * 24)
hat = sosfilt(butter(4, 7500, 'high', fs=R, output='sos'), noise) * np.exp(-tt * 45)
crash = sosfilt(butter(3, 4500, 'high', fs=R, output='sos'), rng.standard_normal(R * 2)) * np.exp(-np.arange(R * 2) / R * 2.6)
beats = int((n / R - start) / beat)
for b in range(beats):
    at = start + b * beat
    if b % 32 == 0: put(crash, at, .16)
    put(kick if b % 2 == 0 else snare, at, .75 if b % 2 == 0 else .42)
    if b % 4 == 2: put(kick, at + beat / 2, .6)
    for h in (0, .5): put(hat, at + h * beat, .2 if h == 0 else .13)
bass = np.zeros(n + R); last = 55.0
for b in range(beats * 2):
    a = int((start + b * beat / 2) * R); seg = di[a:a + int(beat * R)]
    if len(seg) < 4000 or np.sqrt((seg ** 2).mean()) < 1e-3: continue
    s = abs(np.fft.rfft(seg * np.hanning(len(seg)), 1 << 17)); f = np.fft.rfftfreq(1 << 17, 1 / R)
    c = np.arange(75, 260, .5); sal = [sum(s[int(round(x * h / f[1]))] / h ** .5 for h in range(1, 6)) for x in c]
    p = c[int(np.argmax(sal))]; m = round(12 * np.log2(p / 440)); p = 440 * 2 ** (m / 12)
    while p > 82: p /= 2
    m = int(beat / 2 * R); k = np.arange(m) / R
    w = sum(np.sin(2 * np.pi * p * h * k) / h ** 1.4 for h in range(1, 7)) * np.exp(-k * 3) * np.minimum(1, k * 400) * np.minimum(1, (m / R - k) * 200)
    bass[a:a + m] += w
rms = lambda x: np.sqrt((x ** 2).mean())
mix = g / rms(g) * .1 + out[:n] / rms(out) * .1 + bass[:n] / rms(bass) * .085
mix = np.tanh(mix / abs(mix).max() * 1.5) * .85
sf.write(sys.argv[3], mix, R, subtype='PCM_16')
