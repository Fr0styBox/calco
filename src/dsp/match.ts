import { BANDS, center, type Print } from './features.ts';
import { EQ, EQ_LIMIT, responseDb } from './eq.ts';
import { family } from '../catalog.ts';

export interface AmpPrint extends Print { amp: string; gain: number; di: string; /** Output level in dBFS. */ level: number; /** Captured with its cab, so it takes no other. */ hasCab?: boolean }
export interface CabPrint { id: string; response: number[] }
export interface Match {
  amp: string;
  gain: number;
  cab: string;
  eq: number[];
  /** Spectrum the rig is expected to have, before level. */
  spectrum: number[];
  /** The reference riff that resembles the song most. */
  di: string;
  /** Lower is closer. */
  distance: number;
  /** What is left of the spectrum after cab and EQ, RMS dB. */
  spectrumError: number;
  /** How far the saturation is, in typical deviations. */
  driveError: number;
}

/** Average output level per amp, as [gain, level] points in gain order. */
export function levels(prints: AmpPrint[]): Record<string, [number, number][]> {
  const sums = new Map<string, Map<number, number[]>>();
  for (const p of prints) {
    const amp = sums.get(p.amp) ?? new Map<number, number[]>();
    sums.set(p.amp, amp.set(p.gain, [...(amp.get(p.gain) ?? []), p.level]));
  }
  return Object.fromEntries([...sums].map(([amp, g]) => [amp, [...g].sort((a, b) => a[0] - b[0]).map(([gain, v]): [number, number] => [gain, v.reduce((a, b) => a + b, 0) / v.length])]));
}
export function levelAt(points: [number, number][], gain: number): number {
  const i = points.findIndex(([g]) => g >= gain);
  if (i === 0) return points[0][1] + gain - points[0][0]; // below the table an amp is linear
  if (i < 0) return points[points.length - 1][1];
  const [[g0, l0], [g1, l1]] = [points[i - 1], points[i]];
  return l0 + ((gain - g0) / (g1 - g0)) * (l1 - l0);
}

const NO_CAB: CabPrint = { id: 'none', response: BANDS.map(() => 0) };

/** Effect of 1 dB of each EQ knob on each band, mean removed. */
const basis = EQ.map((b) => center(BANDS.map((f) => responseDb(b, 6, f) / 6)));
const RIDGE = 0.6;
const EQ_COST = 0.12;
/** Bands at the edges carry bleed from bass and cymbals. */
const weight = BANDS.map((f) => (f < 110 || f > 6000 ? 0.4 : 1));

/** Bounded ridge regression by coordinate descent. */
export function fitEq(diff: number[]): { eq: number[]; error: number } {
  const eq = EQ.map(() => 0);
  const rest = [...diff];
  for (let pass = 0; pass < 12; pass++) {
    for (let k = 0; k < eq.length; k++) {
      let num = 0;
      let den = RIDGE;
      for (let i = 0; i < rest.length; i++) {
        num += weight[i] * basis[k][i] * (rest[i] + eq[k] * basis[k][i]);
        den += weight[i] * basis[k][i] ** 2;
      }
      const next = Math.max(-EQ_LIMIT, Math.min(EQ_LIMIT, num / den));
      for (let i = 0; i < rest.length; i++) rest[i] += (eq[k] - next) * basis[k][i];
      eq[k] = next;
    }
  }
  let s = 0;
  let w = 0;
  for (let i = 0; i < rest.length; i++) {
    s += weight[i] * rest[i] ** 2;
    w += weight[i];
  }
  return { eq, error: Math.sqrt(s / w) };
}

/** One over the spread of each drive feature across the print table. */
const DRIVE = [5.59, 4.09, 2].map((spread) => 1 / spread / Math.sqrt(3));

/**
 * Saturation says little about gain on many amps, and the nearest print jumps to
 * extremes. Averaging over every print by likeness stays central unless the evidence is clear.
 */
function estimateGains(target: Print, prints: AmpPrint[]): Map<string, { gain: number; nearest: number }> {
  const byAmp = new Map<string, { gain: number; d: number }[]>();
  for (const p of prints) {
    const d = DRIVE.reduce((s, w, i) => s + 3 * ((target.drive[i] - p.drive[i]) * w) ** 2, 0);
    byAmp.set(p.amp, [...(byAmp.get(p.amp) ?? []), { gain: p.gain, d }]);
  }
  return new Map([...byAmp].map(([amp, list]) => {
    const min = Math.min(...list.map((x) => x.d));
    let sum = 0;
    let total = 0;
    for (const x of list) {
      const w = Math.exp((min - x.d) / 0.3);
      sum += w * x.gain;
      total += w;
    }
    const gain = Math.round((sum / total) * 2) / 2;
    const nearest = list.reduce((a, b) => (Math.abs(b.gain - gain) < Math.abs(a.gain - gain) ? b : a)).gain;
    return [amp, { gain, nearest }];
  }));
}

/** Every amp near its estimated gain through every cab, nearest first; one result per amp. */
export function match(target: Print, prints: AmpPrint[], cabs: CabPrint[]): Match[] {
  const rigs = new Map<string, Match[]>();
  const gains = estimateGains(target, prints);
  for (const p of prints) {
    // Only the reference gain next to the estimate, so EQ and drive belong together.
    if (p.gain !== gains.get(p.amp)!.nearest) continue;
    let d = 0;
    for (let i = 0; i < DRIVE.length; i++) d += ((target.drive[i] - p.drive[i]) * DRIVE[i]) ** 2;
    const driveError = Math.sqrt(d);
    for (const c of p.hasCab ? [NO_CAB] : [...cabs, NO_CAB]) {
      const { eq, error } = fitEq(center(target.spectrum.map((t, i) => t - p.spectrum[i] - c.response[i])));
      const cost = EQ_COST * Math.sqrt(eq.reduce((s, x) => s + x * x, 0));
      const m = { amp: p.amp, gain: gains.get(p.amp)!.gain, cab: c.id, eq, spectrum: p.spectrum.map((x, i) => x + c.response[i] + eq.reduce((s, g, k) => s + g * basis[k][i], 0)), di: p.di, spectrumError: error, driveError, distance: error + cost + driveError };
      const key = `${p.amp}|${p.gain}|${c.id}`;
      const list = rigs.get(key);
      if (list) list.push(m);
      else rigs.set(key, [m]);
    }
  }
  // The riffs differ from the song, so trust the few that resemble it most.
  const best = new Map<string, Match>();
  for (const list of rigs.values()) {
    list.sort((a, b) => a.distance - b.distance);
    const near = list.slice(0, 3);
    const mean = (f: (m: Match) => number) => near.reduce((s, m) => s + f(m), 0) / near.length;
    const m: Match = {
      ...near[0],
      eq: near[0].eq.map((_, i) => mean((x) => x.eq[i])),
      distance: mean((x) => x.distance),
      spectrumError: mean((x) => x.spectrumError),
      driveError: mean((x) => x.driveError),
    };
    const old = best.get(family(m.amp));
    if (!old || m.distance < old.distance) best.set(family(m.amp), m);
  }
  return [...best.values()].sort((a, b) => a.distance - b.distance);
}
