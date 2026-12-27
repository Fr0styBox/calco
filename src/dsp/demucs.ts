/**
 * The spectral half of HTDemucs. The ONNX graph takes the waveform and its
 * spectrogram, and returns a waveform and a spectrogram per source; the STFT and
 * its inverse live here so the graph stays small enough for WebGPU and WASM.
 */
import { FFT, hann } from './fft.ts';

export const MODEL_RATE = 44100;
export const SEGMENT = 343980; // 7.8 s, fixed by the graph
export const FRAMES = 336;
export const BINS = 2048;
export const SOURCES = 6;
export const GUITAR = 4; // drums, bass, other, vocals, guitar, piano

const N = 4096;
const HOP = 1024;
const PAD = (HOP / 2) * 3;
const SCALE = 1 / Math.sqrt(N);
const fft = new FFT(N);
const window = hann(N);

function reflect(i: number, n: number): number {
  if (i < 0) return -i;
  if (i >= n) return 2 * (n - 1) - i;
  return i;
}

/** [1, 2, 2048, 336, 2]: channel, bin, frame, (re, im). */
export function spectrogram(left: Float32Array, right: Float32Array): Float32Array {
  const out = new Float32Array(2 * BINS * FRAMES * 2);
  const padded = FRAMES * HOP + 2 * PAD;
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  // Two real signals in one complex transform.
  const sample = (ch: Float32Array, i: number) => {
    // torch pads twice: once by demucs, once by the centred STFT.
    const outer = reflect(i, padded);
    return ch[reflect(outer - PAD, SEGMENT)];
  };
  for (let t = 0; t < FRAMES; t++) {
    const start = (t + 2) * HOP - N / 2;
    for (let i = 0; i < N; i++) {
      re[i] = sample(left, start + i) * window[i];
      im[i] = sample(right, start + i) * window[i];
    }
    fft.forward(re, im);
    for (let k = 0; k < BINS; k++) {
      const m = (N - k) % N;
      const l = (k * FRAMES + t) * 2;
      const r = l + BINS * FRAMES * 2;
      out[l] = 0.5 * (re[k] + re[m]) * SCALE;
      out[l + 1] = 0.5 * (im[k] - im[m]) * SCALE;
      out[r] = 0.5 * (im[k] + im[m]) * SCALE;
      out[r + 1] = 0.5 * (re[m] - re[k]) * SCALE;
    }
  }
  return out;
}

/**
 * One source out of the graph's outputs, as stereo audio.
 * freq is [1, 6, 4, 2048, 336] with (L re, L im, R re, R im); time is [1, 6, 2, SEGMENT].
 */
export function reconstruct(freq: Float32Array, time: Float32Array, source: number): [Float32Array, Float32Array] {
  const plane = BINS * FRAMES;
  const base = source * 4 * plane;
  const total = (FRAMES + 4) * HOP + N;
  const accL = new Float64Array(total);
  const accR = new Float64Array(total);
  const norm = new Float64Array(total);
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  // Demucs pads two empty frames each side; they only add to the window sum.
  for (let f = 0; f < FRAMES + 4; f++) {
    const at = f * HOP;
    for (let i = 0; i < N; i++) norm[at + i] += window[i] * window[i];
    const t = f - 2;
    if (t < 0 || t >= FRAMES) continue;
    re.fill(0);
    im.fill(0);
    for (let k = 0; k < BINS; k++) {
      const i = base + k * FRAMES + t;
      const lr = freq[i];
      const li = k === 0 ? 0 : freq[i + plane];
      const rr = freq[i + 2 * plane];
      const ri = k === 0 ? 0 : freq[i + 3 * plane];
      // Spectrum of L + iR.
      re[k] = lr - ri;
      im[k] = li + rr;
      if (k > 0) {
        re[N - k] = lr + ri;
        im[N - k] = rr - li;
      }
    }
    fft.inverse(re, im);
    for (let i = 0; i < N; i++) {
      accL[at + i] += re[i] * window[i] * SCALE;
      accR[at + i] += im[i] * window[i] * SCALE;
    }
  }
  const left = new Float32Array(SEGMENT);
  const right = new Float32Array(SEGMENT);
  const tl = source * 2 * SEGMENT;
  const offset = N / 2 + PAD;
  for (let i = 0; i < SEGMENT; i++) {
    const n = norm[offset + i] || 1;
    left[i] = accL[offset + i] / n + time[tl + i];
    right[i] = accR[offset + i] / n + time[tl + SEGMENT + i];
  }
  return [left, right];
}
