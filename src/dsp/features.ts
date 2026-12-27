/**
 * A tone print: what a guitar recording says about its rig, separated into the
 * part an EQ or a cabinet can change (the spectrum) and the part only the amp can
 * (how saturated it is).
 */
import { FFT, hann } from './fft.ts';

export const RATE = 48000;
const N = 4096;
const HOP = 2048;
/** Third-octave centres, 80 Hz to 8 kHz. */
export const BANDS = Array.from({ length: 21 }, (_, i) => 80 * 2 ** (i / 3));
const REGIONS: [number, number][] = [[200, 800], [800, 2500], [2500, 6000]];

export interface Print {
  /** Mean power per band in dB, mean removed. */
  spectrum: number[];
  /** How filled-in the gaps between harmonics are, per region: grows with saturation. */
  drive: number[];
}

const fft = new FFT(N);
const win = hann(N);

export function measure(audio: Float32Array): Print {
  const frames = Math.max(1, Math.floor((audio.length - N) / HOP) + 1);
  const power: Float64Array[] = [];
  const level: number[] = [];
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  for (let f = 0; f < frames; f++) {
    let sum = 1e-12;
    for (let i = 0; i < N; i++) {
      const x = audio[f * HOP + i] ?? 0;
      re[i] = x * win[i];
      im[i] = 0;
      sum += x * x;
    }
    fft.forward(re, im);
    const p = new Float64Array(N / 2);
    for (let k = 0; k < N / 2; k++) p[k] = re[k] * re[k] + im[k] * im[k] + 1e-12;
    power.push(p);
    level.push(10 * Math.log10(sum / N));
  }
  // Only frames where the guitar is sounding.
  const top = percentile(level, 0.95);
  const active = level.map((l, i) => (l > top - 30 ? i : -1)).filter((i) => i >= 0);

  const bins = BANDS.map((c) => [c / 2 ** (1 / 6), c * 2 ** (1 / 6)].map((h) => Math.round((h * N) / RATE)));
  const bands = bins.map(([a, b]) => {
    let s = 0;
    for (const f of active) for (let k = a; k <= b; k++) s += power[f][k];
    return 10 * Math.log10(s / active.length / (b - a + 1));
  });
  const flat = REGIONS.map(([lo, hi]) => {
    const a = Math.round((lo * N) / RATE);
    const b = Math.round((hi * N) / RATE);
    return median(active.map((f) => localFlatness(power[f], a, b)));
  });
  return {
    spectrum: center(bands),
    drive: flat,
  };
}

/** Flatness in dB over short windows, so a filter's slope does not count as tone. */
function localFlatness(p: Float64Array, a: number, b: number): number {
  const w = 24;
  let sum = 0;
  let n = 0;
  for (let s = a; s + w <= b; s += w / 2) {
    let log = 0;
    let lin = 0;
    for (let k = s; k < s + w; k++) {
      log += Math.log(p[k]);
      lin += p[k];
    }
    sum += (10 / Math.LN10) * (log / w - Math.log(lin / w));
    n++;
  }
  return sum / Math.max(1, n);
}

export function percentile(v: number[], q: number): number {
  const s = [...v].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.round(q * (s.length - 1))))] ?? 0;
}
export const median = (v: number[]) => percentile(v, 0.5);
export function center(v: number[]): number[] {
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  return v.map((x) => x - m);
}

/** RMS of the sounding part, in dBFS. The level every DI is brought to. */
export const DI_LEVEL = -24;
export function activeLevel(audio: Float32Array): number {
  const size = 2400;
  const l: number[] = [];
  for (let i = 0; i + size <= audio.length; i += size) {
    let s = 1e-12;
    for (let j = 0; j < size; j++) s += audio[i + j] * audio[i + j];
    l.push(s / size);
  }
  if (!l.length) return -120;
  const gate = Math.max(...l) * 1e-3;
  const on = l.filter((x) => x >= gate);
  return 10 * Math.log10(on.reduce((a, b) => a + b, 0) / on.length);
}

/** The loudest stretch of a recording. */
export function loudest(audio: Float32Array, seconds: number, rate = RATE): Float32Array {
  const len = Math.min(audio.length, Math.round(seconds * rate));
  const step = Math.round(rate / 4);
  let best = 0;
  let at = 0;
  for (let s = 0; s + len <= audio.length; s += step) {
    let e = 0;
    for (let i = s; i < s + len; i += 4) e += audio[i] * audio[i];
    if (e > best) {
      best = e;
      at = s;
    }
  }
  return audio.subarray(at, at + len);
}
