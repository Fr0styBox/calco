import { readdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { OfflineNam } from '../src/dsp/nam-offline.ts';
import { activeLevel, DI_LEVEL, loudest } from '../src/dsp/features.ts';

export const LIB = process.env.NAM_LIBRARY ?? '';
if (!LIB) throw new Error('Set NAM_LIBRARY to the library/ folder of github.com/tone-3000/nam-wasm');
/** Original seven first: the evaluation seeds go by position. */
const FIRST = ['deluxe', 'ac10', 'jc120', 'dumble', 'jcm800', 'v2', 'evh5153'];
const MODELS = new URL('../public/models/', import.meta.url);
export const AMPS = [...FIRST, ...readdirSync(MODELS).map((f) => f.replace('.nam', '')).filter((id) => !FIRST.includes(id)).sort()];
export const CABS = ['mesa', 'celestion', 'eminence', 'ampeg'];
export const GAINS = [-18, -12, -6, 0, 6, 12, 18];
export const TRAIN = ['Brit', 'Cream', 'Jazz Hop', 'Mayer', 'Pop Punk', 'Groove Thrash', 'Power', 'Honky', 'Slide Lead', 'Smooth', 'Fast Thrash', 'Harmonics', 'Fear', 'Jazz Trot'];
export const HELD_OUT = ['Hotrod', 'Raid', 'Metalcore', 'John', 'Pluck', 'Lunar', 'Tomb', 'Stroke'];
export const db = (x: number) => 10 ** (x / 20);

export function decode(file: string): Float32Array {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ar', '48000', '-ac', '1', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
}
export function di(name: string, seconds = 6): Float32Array {
  const x = loudest(decode(`${LIB}/inputs/${name} - Guitar.wav`), seconds);
  const g = db(DI_LEVEL - activeLevel(x));
  return x.map((v) => v * g);
}
export async function engine(): Promise<OfflineNam> {
  const w = readFileSync(new URL('../public/engine/nam-engine.wasm', import.meta.url));
  return OfflineNam.create(() => import(new URL('../public/engine/nam-worklet.js', import.meta.url).href), new Uint8Array(w).buffer);
}
export const ampJson = (id: string) => readFileSync(new URL(`${id}.nam`, MODELS), 'utf8');
