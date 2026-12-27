/** Renders every amp at every gain with every training riff and writes public/prints.json. */
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { AMPS, CABS, GAINS, LIB, TRAIN, ampJson, db, decode, di, engine } from './lib.ts';
import { BANDS, activeLevel, center, measure } from '../src/dsp/features.ts';
import { FFT } from '../src/dsp/fft.ts';

const round = (v: number[]) => v.map((x) => Math.round(x * 100) / 100);

if (!isMainThread) {
  const nam = await engine();
  const amp = workerData as keyof typeof AMPS;
  await nam.load(ampJson(amp));
  const out = [];
  for (const name of TRAIN) {
    const x = di(name, 4);
    for (const gain of GAINS) {
      const y = nam.render(x, db(gain));
      const p = measure(y);
      out.push({ amp, gain, di: name, level: round([activeLevel(y)])[0], spectrum: round(p.spectrum), drive: round(p.drive) });
    }
  }
  parentPort!.postMessage(out);
} else {
  const queue = Object.keys(AMPS);
  const prints: unknown[] = [];
  await Promise.all(Array.from({ length: 7 }, async () => {
    for (let amp = queue.shift(); amp; amp = queue.shift())
      prints.push(...(await new Promise<unknown[]>((ok, no) => new Worker(new URL(import.meta.url), { workerData: amp }).on('message', ok).on('error', no))));
  }));
  const cabs = CABS.map((id) => {
    const ir = decode(`${LIB}/irs/${id}.wav`);
    const n = 65536;
    const re = new Float64Array(n), im = new Float64Array(n);
    re.set(ir.subarray(0, n));
    new FFT(n).forward(re, im);
    return { id, response: round(center(BANDS.map((f) => {
      const a = Math.round((f / 2 ** (1 / 6)) * n / 48000), b = Math.round(f * 2 ** (1 / 6) * n / 48000);
      let s = 0;
      for (let k = a; k <= b; k++) s += re[k] ** 2 + im[k] ** 2;
      return 10 * Math.log10(s / (b - a + 1));
    }))) };
  });
  writeFileSync(new URL('../public/prints.json', import.meta.url), JSON.stringify({ prints, cabs }));
  console.log(prints.length, 'prints');
}
