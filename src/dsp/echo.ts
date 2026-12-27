/**
 * Finds a delay pedal. An echo is a sample-exact copy of what came before, which no
 * player can do by hand, so it leaves one sharp spike in the whitened autocorrelation.
 */
import { FFT } from './fft.ts';
import { RATE } from './features.ts';

const MIN = 0.08;
const MAX = 0.9;
const SMOOTH = 400;
/** Height of the spike over the background. Dry guitar stays below it about 95% of the time. */
export const ECHO_THRESHOLD = 13.5;

/** Weaker echoes are masked by the guitar, and chance repeats reach this far. */
const MIN_MIX = 0.08;

export interface Echo { time: number; mix: number }

export function findEcho(audio: Float32Array): (Echo & { score: number }) | null {
  const x = audio.subarray(0, RATE * 20);
  if (x.length < RATE * 3) return null;
  const n = 2 ** 20;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  re.set(x);
  const fft = new FFT(n);
  fft.forward(re, im);
  const half = n / 2;
  const sum = new Float64Array(half + 1);
  for (let k = 0; k < half; k++) sum[k + 1] = sum[k] + re[k] * re[k] + im[k] * im[k];
  const floor = (sum[half] / half) * 1e-9 + 1e-20;
  const lo = Math.round((150 * n) / RATE);
  const hi = Math.round((5000 * n) / RATE);
  for (let k = 0; k < half; k++) {
    const power = sum[k + 1] - sum[k];
    const a = Math.max(0, k - SMOOTH);
    const b = Math.min(half, k + SMOOTH);
    const w = k >= lo && k <= hi ? power / ((sum[b] - sum[a]) / (b - a) + floor) : 0;
    re[k] = w;
    im[k] = im[n - 1 - k] = 0;
    if (k > 0) re[n - k] = w;
  }
  re[half] = 0;
  fft.inverse(re, im);
  const from = Math.round(MIN * RATE);
  const to = Math.min(Math.round(MAX * RATE), x.length >> 1);
  const lags = re.subarray(from, to);
  let best = 0;
  for (let i = 1; i < lags.length; i++) if (lags[i] > lags[best]) best = i;
  const spread = Float64Array.from(lags, Math.abs).sort()[lags.length >> 1] / 0.6745;
  const peak = lags[best] / re[0];
  const score = spread > 0 ? lags[best] / spread : 0;
  if (score < ECHO_THRESHOLD) return null;
  // One echo at gain g correlates g / (1 + g^2) with the dry sound.
  const g = peak >= 0.5 ? 1 : (1 - Math.sqrt(1 - 4 * peak * peak)) / (2 * peak);
  return g < MIN_MIX ? null : { time: (from + best) / RATE, mix: Math.min(0.8, g), score };
}
