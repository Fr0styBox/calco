import { describe, expect, it } from 'vitest';
import { AMPS, family } from '../src/catalog';
import { readFileSync } from 'node:fs';
import { FFT } from '../src/dsp/fft';
import { BINS, FRAMES, SEGMENT, SOURCES, reconstruct, spectrogram } from '../src/dsp/demucs';
import { EQ, biquad, filter, responseDb } from '../src/dsp/eq';
import { convolve } from '../src/dsp/convolve';
import { DI_LEVEL, activeLevel, loudest, measure } from '../src/dsp/features';
import { fitEq, levelAt, match } from '../src/dsp/match';
import { BANDS, center } from '../src/dsp/features';
import { encodeWav } from '../src/dsp/wav';

let seed = 1;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647) * 2 - 1;
const noise = (n: number) => Float32Array.from({ length: n }, rnd);
const { prints, cabs } = JSON.parse(readFileSync('public/prints.json', 'utf8'));

describe('fft', () => {
  it('matches the direct transform and inverts', () => {
    const f = new FFT(16);
    const x = Float64Array.from({ length: 16 }, rnd);
    const re = x.slice(), im = new Float64Array(16);
    f.forward(re, im);
    for (let k = 0; k < 16; k++) {
      let r = 0, i = 0;
      x.forEach((v, n) => { r += v * Math.cos((2 * Math.PI * k * n) / 16); i -= v * Math.sin((2 * Math.PI * k * n) / 16); });
      expect(re[k]).toBeCloseTo(r, 9);
      expect(im[k]).toBeCloseTo(i, 9);
    }
    f.inverse(re, im);
    re.forEach((v, n) => expect(v / 16).toBeCloseTo(x[n], 9));
  });
});

describe('demucs spectrogram', () => {
  it('gives the audio back, both channels, when the model passes it through', () => {
    const tone = (f: number) => Float32Array.from({ length: SEGMENT }, (_, i) => 0.5 * Math.sin((2 * Math.PI * f * i) / 44100));
    const l = tone(220), r = tone(1330);
    const spec = spectrogram(l, r);
    const plane = BINS * FRAMES;
    const freq = new Float32Array(SOURCES * 4 * plane);
    for (let c = 0; c < 2; c++) for (let i = 0; i < plane; i++) {
      freq[(16 + c * 2) * plane + i] = spec[(c * plane + i) * 2];
      freq[(17 + c * 2) * plane + i] = spec[(c * plane + i) * 2 + 1];
    }
    const [a, b] = reconstruct(freq, new Float32Array(SOURCES * 2 * SEGMENT), 4);
    let worst = 0;
    for (let i = 5000; i < SEGMENT - 5000; i++) worst = Math.max(worst, Math.abs(a[i] - l[i]), Math.abs(b[i] - r[i]));
    expect(worst).toBeLessThan(1e-3);
  });
});

describe('eq', () => {
  it.each(EQ)('$id filters audio the way its curve says', (b) => {
    for (const f of [100, 900, 5000]) {
      const x = Float32Array.from({ length: 48000 }, (_, i) => Math.sin((2 * Math.PI * f * i) / 48000));
      const rms = (v: Float32Array) => Math.sqrt(v.slice(24000).reduce((s, y) => s + y * y, 0));
      expect(20 * Math.log10(rms(filter(x, biquad(b, 6))) / rms(x))).toBeCloseTo(responseDb(b, 6, f), 1);
    }
  });
  it('recovers a curve made with its own knobs', () => {
    const want = [3, -2, 1, 4, -3];
    // Neighbouring knobs overlap, so the settings may differ; the curve may not.
    const { error } = fitEq(center(BANDS.map((f) => EQ.reduce((s, b, k) => s + responseDb(b, want[k], f), 0))));
    expect(error).toBeLessThan(0.7);
  });
});

describe('matching', () => {
  it('finds an amp from one of its own prints, whatever the cab', () => {
    let hits = 0;
    const some = prints.filter((_: unknown, i: number) => i % 47 === 0);
    some.forEach((p: any, i: number) => {
      const cab = cabs[i % cabs.length];
      const m = match({ drive: p.drive, spectrum: center(p.spectrum.map((x: number, k: number) => x + cab.response[k])) }, prints, cabs);
      if (m.slice(0, 3).some((x) => family(x.amp) === family(p.amp))) hits++;
    });
    expect(hits / some.length).toBeGreaterThan(0.85); // the gain estimate costs a few
  }, 30_000);
  it('returns each amp once, nearest first', () => {
    const m = match(prints[0], prints, cabs);
    expect(new Set(m.map((x) => family(x.amp)))).toEqual(new Set(AMPS.map((a) => family(a.id))));
    expect(m.length).toBe(22);
    expect(m.map((x) => x.distance)).toEqual(m.map((x) => x.distance).sort((a, b) => a - b));
  });
  it('never puts a cab after a capture that has one', () => {
    const own = prints.filter((p: any) => p.amp === 'v2').map((p: any) => ({ ...p, hasCab: true }));
    expect(match(own[0], own, cabs)[0].cab).toBe('none');
  });
  it('interpolates output level', () => {
    const p: [number, number][] = [[-6, -30], [0, -24], [6, -20]];
    expect([-12, -6, 3, 20].map((g) => levelAt(p, g))).toEqual([-36, -30, -22, -20]);
  });
});

describe('audio helpers', () => {
  it('ignores a change of level when measuring tone', () => {
    const x = noise(48000);
    const a = measure(x), b = measure(x.map((v) => v * 0.1));
    a.spectrum.forEach((v, i) => expect(v).toBeCloseTo(b.spectrum[i], 1));
    a.drive.forEach((v, i) => expect(v).toBeCloseTo(b.drive[i], 1));
  });
  it('measures level only where there is sound', () => {
    const x = new Float32Array(96000);
    x.set(noise(48000).map((v) => Math.sign(v) * 10 ** (DI_LEVEL / 20)));
    expect(activeLevel(x)).toBeCloseTo(DI_LEVEL, 1);
    expect(activeLevel(new Float32Array(0))).toBe(-120);
  });
  it('finds the loudest stretch', () => {
    const x = new Float32Array(48000 * 6);
    x.fill(0.5, 48000 * 3, 48000 * 5);
    expect(loudest(x, 2).every((v) => v === 0.5)).toBe(true);
  });
  it('convolves like the definition', () => {
    const x = noise(500), h = noise(37);
    const y = convolve(x, h);
    for (const n of [0, 20, 300, 499]) {
      let s = 0;
      for (let k = 0; k <= Math.min(n, 36); k++) s += h[k] * x[n - k];
      expect(y[n]).toBeCloseTo(s, 4);
    }
  });
  it('writes a 24-bit mono WAV', () => {
    const v = new DataView(encodeWav(new Float32Array([0, 1, -1]), 48000));
    expect(v.byteLength).toBe(54);
    expect([v.getUint16(22, true), v.getUint32(24, true), v.getUint16(34, true), v.getUint32(40, true)]).toEqual([1, 48000, 24, 9]);
    expect([v.getUint8(47), v.getUint8(48), v.getUint8(49)]).toEqual([255, 255, 127]);
  });
});
