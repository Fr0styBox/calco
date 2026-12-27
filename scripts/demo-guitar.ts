/** The guitar of the demo song: a known rig, so the answer can be checked. */
import { writeFileSync } from 'node:fs';
import { LIB, ampJson, db, decode, engine } from './lib.ts';
import { activeLevel, DI_LEVEL } from '../src/dsp/features.ts';
import { convolve } from '../src/dsp/convolve.ts';
import { EQ, biquad, filter } from '../src/dsp/eq.ts';
export const RIG = { amp: 'jcm800', gain: 4, cab: 'celestion', eq: [2, -2, 1, 2, 0] };
const x = decode(`${LIB}/inputs/Pop Punk - Guitar.wav`);
const g = db(DI_LEVEL - activeLevel(x));
const nam = await engine();
await nam.load(ampJson(RIG.amp as never));
let y = convolve(nam.render(x.map((v) => v * g), db(RIG.gain)), decode(`${LIB}/irs/${RIG.cab}.wav`));
EQ.forEach((b, k) => (y = filter(y, biquad(b, RIG.eq[k]))));
writeFileSync(process.argv[2], new Uint8Array(y.buffer));
