import { FFT } from './fft.ts';

/** Overlap-add convolution, same length as the input. */
export function convolve(x: Float32Array, ir: Float32Array): Float32Array {
  const size = 2 ** Math.ceil(Math.log2(ir.length * 2 + 1));
  const block = size - ir.length + 1;
  const fft = new FFT(size);
  const hr = new Float64Array(size);
  const hi = new Float64Array(size);
  hr.set(ir);
  fft.forward(hr, hi);
  const out = new Float32Array(x.length);
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  for (let at = 0; at < x.length; at += block) {
    re.fill(0);
    im.fill(0);
    re.set(x.subarray(at, at + block));
    fft.forward(re, im);
    for (let k = 0; k < size; k++) {
      const r = re[k] * hr[k] - im[k] * hi[k];
      im[k] = re[k] * hi[k] + im[k] * hr[k];
      re[k] = r;
    }
    fft.inverse(re, im);
    const n = Math.min(size, x.length - at);
    for (let i = 0; i < n; i++) out[at + i] += re[i] / size;
  }
  return out;
}
