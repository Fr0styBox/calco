/** The five-band EQ in the rig, as the same biquads Web Audio uses. */
export interface EqBand { id: 'bass' | 'lowmid' | 'mid' | 'treble' | 'presence'; type: BiquadFilterType; freq: number; q: number }
export const EQ: EqBand[] = [
  { id: 'bass', type: 'lowshelf', freq: 120, q: 1 },
  { id: 'lowmid', type: 'peaking', freq: 350, q: 0.8 },
  { id: 'mid', type: 'peaking', freq: 900, q: 0.8 },
  { id: 'treble', type: 'peaking', freq: 2400, q: 0.8 },
  { id: 'presence', type: 'highshelf', freq: 4500, q: 1 },
];
export const EQ_LIMIT = 9;

export function biquad(b: EqBand, gain: number, rate = 48000): number[] {
  const A = 10 ** (gain / 40);
  const w = (2 * Math.PI * b.freq) / rate;
  const c = Math.cos(w);
  const s = Math.sin(w);
  if (b.type === 'peaking') {
    const al = s / (2 * b.q);
    const a0 = 1 + al / A;
    return [1 + al * A, -2 * c, 1 - al * A, -2 * c, 1 - al / A].map((x) => x / a0);
  }
  const al = (s / 2) * Math.SQRT2;
  const k = 2 * Math.sqrt(A) * al;
  const d = b.type === 'lowshelf' ? 1 : -1;
  const a0 = A + 1 + d * (A - 1) * c + k;
  return [
    A * (A + 1 - d * (A - 1) * c + k),
    d * 2 * A * (A - 1 - d * (A + 1) * c),
    A * (A + 1 - d * (A - 1) * c - k),
    d * -2 * (A - 1 + d * (A + 1) * c),
    A + 1 + d * (A - 1) * c - k,
  ].map((x) => x / a0);
}

export function responseDb(b: EqBand, gain: number, freq: number, rate = 48000): number {
  const [b0, b1, b2, a1, a2] = biquad(b, gain, rate);
  const w = (2 * Math.PI * freq) / rate;
  const mag = (x0: number, x1: number, x2: number) =>
    (x0 + x1 * Math.cos(w) + x2 * Math.cos(2 * w)) ** 2 + (x1 * Math.sin(w) + x2 * Math.sin(2 * w)) ** 2;
  return 10 * Math.log10(mag(b0, b1, b2) / mag(1, a1, a2));
}

export function filter(audio: Float32Array, coeffs: number[]): Float32Array {
  const [b0, b1, b2, a1, a2] = coeffs;
  const out = new Float32Array(audio.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < audio.length; i++) {
    const x = audio[i];
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    out[i] = y;
  }
  return out;
}
