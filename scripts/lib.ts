import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { OfflineNam } from '../src/dsp/nam-offline.ts';
import { activeLevel, DI_LEVEL, loudest } from '../src/dsp/features.ts';

export const LIB = process.env.NAM_LIBRARY ?? '';
if (!LIB) throw new Error('Set NAM_LIBRARY to the library/ folder of github.com/tone-3000/nam-wasm');
export const AMPS = { deluxe: 'deluxe-a2', ac10: 'ac10', jc120: 'jc', dumble: 'dumble', jcm800: 'jcm', v2: 'ampeg', evh5153: '5153' };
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
export const ampJson = (id: keyof typeof AMPS) => readFileSync(`${LIB}/models/${AMPS[id]}.nam`, 'utf8');
