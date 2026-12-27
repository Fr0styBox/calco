import { EQ, biquad, filter } from './eq.ts';

/** The NAM plugin reads this many samples of an impulse response. */
export const IR_LENGTH = 8192;

/** Cab and EQ as one impulse response at 48 kHz, for plugins with no EQ like this one. */
export function bakeIr(cab: Float32Array | null, eq: number[]): Float32Array {
  let ir = new Float32Array(IR_LENGTH);
  if (cab) ir.set(cab.subarray(0, IR_LENGTH));
  else ir[0] = 1;
  EQ.forEach((b, i) => {
    if (eq[i]) ir = filter(ir, biquad(b, eq[i])) as Float32Array<ArrayBuffer>;
  });
  const fade = 512;
  for (let i = 0; i < fade; i++) ir[IR_LENGTH - 1 - i] *= i / fade;
  const peak = ir.reduce((m, x) => Math.max(m, Math.abs(x)), 0) || 1;
  return ir.map((x) => (x / peak) * 0.95);
}
