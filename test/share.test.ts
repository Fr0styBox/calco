import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { bakeIr, IR_LENGTH } from '../src/dsp/cab-ir';
import { ECHO_THRESHOLD, findEcho } from '../src/dsp/echo';
import { EQ, responseDb } from '../src/dsp/eq';
import { FFT } from '../src/dsp/fft';
import { zip } from '../src/dsp/zip';
import { fromHash, slug, toHash } from '../src/share';
import sounds from '../public/sounds.json';

const sound = { song: 'Música & más #1, Ñu', amp: 'jcm800', cab: 'mesa', gain: -3.5, eq: [1, -2, 0.5, 0, 9], reverb: 0.2, delay: 0.35, time: 0.412 };

it('brings a sound back from its link', () => expect(fromHash(toHash(sound))).toEqual(sound));

it('refuses unknown gear and keeps hostile values in range', () => {
  expect(fromHash('#song=x&amp=../../evil&cab=mesa')).toBeNull();
  expect(fromHash('#song=x&amp=jcm800&cab=evil')).toBeNull();
  const s = fromHash('#song=%3Cb%3Ehi%0A&amp=jcm800&cab=none&drive=1e9&eq=NaN,99,-99&reverb=Infinity&delay=-1&time=50')!;
  expect(s).toEqual({ song: 'bhi', amp: 'jcm800', cab: 'none', gain: 24, eq: [0, 9, -9, 0, 0], reverb: 0, delay: 0, time: 0.9 });
});

it('makes readable addresses', () => expect(slug('Entre Dos Tierras, Héroes del Silencio')).toBe('entre-dos-tierras-heroes-del-silencio'));

it('ships a library that opens', () => {
  for (const s of sounds) expect(fromHash(toHash(s)), s.id).not.toBeNull();
  expect(new Set(sounds.map((s) => s.id)).size).toBe(sounds.length);
});

it('writes zips other programs can read', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'calco-')), 'a.zip');
  writeFileSync(file, zip([{ name: 'uno.txt', data: new TextEncoder().encode('hola') }, { name: 'ñ.bin', data: new Uint8Array(1000).fill(7) }]));
  const out = execFileSync('python3', ['-I', '-c', 'import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);print(z.testzip(),z.namelist(),z.read("uno.txt").decode(),len(z.read("ñ.bin")))', file], { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf8' } });
  expect(out.trim()).toBe("None ['uno.txt', 'ñ.bin'] hola 1000");
  expect(readFileSync(file).length).toBeGreaterThan(1000);
});

it('bakes the EQ into the impulse response', () => {
  const gains = [6, -4, 3, 0, -6];
  const ir = bakeIr(null, gains);
  const re = new Float64Array(IR_LENGTH);
  const im = new Float64Array(IR_LENGTH);
  re.set(ir);
  new FFT(IR_LENGTH).forward(re, im);
  const at = (f: number) => {
    const k = Math.round((f * IR_LENGTH) / 48000);
    return 10 * Math.log10(re[k] ** 2 + im[k] ** 2);
  };
  const want = (f: number) => EQ.reduce((s, b, i) => s + responseDb(b, gains[i], f), 0);
  for (const f of [350, 900, 2400, 8000]) expect(at(f) - at(1500)).toBeCloseTo(want(f) - want(1500), 0);
});

it('hears a delay, and nothing in dry notes', () => {
  // Plucked notes at uneven times, as a hand would play them.
  let seed = 5;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const x = new Float32Array(48000 * 8);
  for (let at = 0; at < x.length - 48000; at += Math.round(48000 * (0.2 + 0.25 * rnd()))) {
    const f = 110 * 2 ** (Math.floor(rnd() * 24) / 12) * (1 + 0.004 * rnd());
    for (let i = 0; i < 40000; i++) for (let h = 1; h < 12; h++) x[at + i] += (Math.sin((2 * Math.PI * f * h * i) / 48000 + h * at) * Math.exp((-i * (1 + h / 3)) / 9000)) / h / 10;
  }
  expect(findEcho(x)).toBeNull();
  const wet = x.map((v, i) => v + (i >= 18000 ? 0.4 * x[i - 18000] : 0));
  const found = findEcho(wet)!;
  expect(found.score).toBeGreaterThan(ECHO_THRESHOLD);
  expect(found.time).toBeCloseTo(0.375, 3);
  expect(found.mix).toBeCloseTo(0.4, 1);
});
