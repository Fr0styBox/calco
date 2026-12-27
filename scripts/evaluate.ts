/**
 * Scores the matcher on EVAL_DIR (see eval-render.ts). For cases that also have a
 * .sep file (the guitar pulled back out of a mix), renders the suggested rig with
 * the same riff and reports how far its spectrum lands from the original.
 */
import { existsSync, readFileSync } from 'node:fs';
import { CABS, LIB, ampJson, db, decode, di, engine } from './lib.ts';
import { measure } from '../src/dsp/features.ts';
import { match, type Match } from '../src/dsp/match.ts';
import { family } from '../src/catalog.ts';
import { EQ, biquad, filter } from '../src/dsp/eq.ts';
import { convolve } from '../src/dsp/convolve.ts';

const dir = process.env.EVAL_DIR!;
const { prints, cabs } = JSON.parse(readFileSync(new URL('../public/prints.json', import.meta.url), 'utf8'));
const cases = JSON.parse(readFileSync(`${dir}/cases.json`, 'utf8'));
const read = (f: string) => { const b = readFileSync(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const rank = (m: Match[], amp: string) => {
  const i = m.findIndex((x) => family(x.amp) === family(amp));
  return i < 0 ? Infinity : i;
};
const report = (name: string, ranks: number[]) => console.log(name, `n=${ranks.length}`, 'top1', (ranks.filter((r) => r === 0).length / ranks.length).toFixed(2), 'top3', (ranks.filter((r) => r < 3).length / ranks.length).toFixed(2));

const alone = cases.map((c: any) => match(c.print, prints, cabs));
report('isolated guitar', cases.map((c: any, i: number) => rank(alone[i], c.amp)));
// Only where the right capture was found: gain on another one means something else.
const gains = cases.flatMap((c: any, i: number) => alone[i].filter((m: Match) => m.amp === c.amp).map((m: Match) => [Math.abs(m.gain - c.gain), Math.abs(c.gain)]));
console.log('drive off by', (gains.reduce((a: number, b: number[]) => a + b[0], 0) / gains.length).toFixed(1), 'dB; always saying 0 is off by', (gains.reduce((a: number, b: number[]) => a + b[1], 0) / gains.length).toFixed(1), 'dB');

const sep = cases.filter((c: any) => existsSync(`${dir}/${c.id}.sep`));
const nam = await engine();
const irs = Object.fromEntries(CABS.map((c) => [c, decode(`${LIB}/irs/${c}.wav`)]));
const render = async (x: Float32Array, m: { amp: string; gain: number; cab: string; eq: number[] }) => {
  await nam.load(ampJson(m.amp as never));
  let y = nam.render(x, db(m.gain));
  if (m.cab !== 'none') y = convolve(y, irs[m.cab]);
  EQ.forEach((b, k) => (y = filter(y, biquad(b, m.eq[k]))));
  return measure(y).spectrum;
};
const gap = (a: number[], b: number[]) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0) / a.length);
const ranks: number[] = [], ours: number[] = [], fixed: number[] = [], stem: number[] = [];
for (const c of sep) {
  const truth = measure(read(`${dir}/${c.id}.f32`)).spectrum;
  const heard = measure(read(`${dir}/${c.id}.sep`));
  const m = match(heard, prints, cabs);
  ranks.push(rank(m, c.amp));
  const x = di(c.di, 5);
  ours.push(gap(await render(x, m[0]), truth));
  fixed.push(gap(await render(x, { amp: 'jcm800', gain: 0, cab: 'celestion', eq: [0, 0, 0, 0, 0] }), truth));
  stem.push(gap(heard.spectrum, truth));
}
report('separated from a mix', ranks);
const mean = (v: number[]) => (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) + ' dB';
console.log('spectrum gap to the original: suggested rig', mean(ours), '| one fixed rig', mean(fixed), '| separation alone', mean(stem));
