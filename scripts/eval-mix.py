"""
Buries evaluation guitars in a backing track and separates them again.
Usage: EVAL_DIR=... eval-mix.py backing.wav htdemucs_6s_fp16weights.onnx

backing.wav is stereo, 44.1 kHz and at least 22 s long. The published figures used the
vocals, drums and bass of demo/sunday-groove.zip from huggingface.co/Andremi/audioweb-models,
and the model from huggingface.co/StemSplitio/htdemucs-6s-onnx.
Needs numpy, scipy, soundfile and onnxruntime.
"""
import json, os, sys
import numpy as np, onnxruntime, soundfile
from scipy.signal import resample_poly

N = 343980
folder = os.environ["EVAL_DIR"]
RIFFS = ("Raid", "John", "Hotrod")
FIRST = ("deluxe", "ac10", "jc120", "dumble", "jcm800", "v2", "evh5153")
every = sorted((c for c in json.load(open(f"{folder}/cases.json")) if c["id"].endswith("-0") and c["di"] in RIFFS), key=lambda c: c["id"])
amps = sorted({c["amp"] for c in every})
# All three riffs for the first seven amps, one each for the rest.
cases = [c for c in every if c["amp"] in FIRST or c["di"] == RIFFS[amps.index(c["amp"]) % 3]]
model = onnxruntime.InferenceSession(sys.argv[2])
backing = soundfile.read(sys.argv[1], dtype="float32")[0][44100 * 14 : 44100 * 14 + N].T
rms = lambda x: np.sqrt((x**2).mean())
for c in cases:
    guitar = resample_poly(np.fromfile(f"{folder}/{c['id']}.f32", "<f4"), 147, 160)[:N]
    guitar = np.pad(guitar, (0, N - len(guitar)))
    mix = np.stack([guitar, guitar]) / rms(guitar) * rms(backing) * 0.9 + backing
    mix /= abs(mix).max() / 0.9
    stem = model.run(None, {"mix": mix[None].astype("f4")})[0][0, 4].mean(0)
    resample_poly(stem, 160, 147).astype("<f4").tofile(f"{folder}/{c['id']}.sep")
print(len(cases), "separated")
