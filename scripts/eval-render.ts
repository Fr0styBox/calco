/** Renders held-out riffs through random known rigs. Output: EVAL_DIR/cases.json and one .f32 per case. */
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { AMPS, CABS, HELD_OUT, LIB, ampJson, db, decode, di, engine } from './lib.ts';
import { measure } from '../src/dsp/features.ts';
import { EQ, biquad, filter } from '../src/dsp/eq.ts';
import { convolve } from '../src/dsp/convolve.ts';

const dir = process.env.EVAL_DIR!;
if (!isMainThread) {
  const amp = workerData.amp as string;
  let seed = workerData.seed as number;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < 9; i++) rnd();
  const nam = await engine();
  await nam.load(ampJson(amp));
  const irs = CABS.map((c) => decode(`${LIB}/irs/${c}.wav`));
  const out = [];
  for (const name of HELD_OUT) {
    const x = di(name, 7.8);
    for (let n = 0; n < 2; n++) {
      const gain = -16 + 32 * rnd();
      const c = Math.floor(rnd() * CABS.length);
      const eq = EQ.map(() => -5 + 10 * rnd());
      let y = convolve(nam.render(x, db(gain)), irs[c]);
      EQ.forEach((b, k) => (y = filter(y, biquad(b, eq[k]))));
      const id = `${amp}-${name.replace(' ', '')}-${n}`;
      // Only what eval-mix.py will need: the full set takes a gigabyte.
      if (n === 0 && ['Raid', 'John', 'Hotrod'].includes(name)) writeFileSync(`${dir}/${id}.f32`, new Uint8Array(y.buffer));
      out.push({ id, amp, di: name, gain, cab: CABS[c], eq, print: measure(y) });
    }
  }
  parentPort!.postMessage(out);
} else {
  const queue = AMPS.map((amp, i) => ({ amp, seed: 1234 + 77 * i }));
  const all: unknown[] = [];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let j = queue.shift(); j; j = queue.shift())
      all.push(...(await new Promise<unknown[]>((ok, no) => new Worker(new URL(import.meta.url), { workerData: j }).on('message', ok).on('error', no))));
  }));
  writeFileSync(`${dir}/cases.json`, JSON.stringify(all));
  console.log(all.length, 'cases');
}
