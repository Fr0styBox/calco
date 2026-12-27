/**
 * A sound as a link: the title and the knob positions, never audio. Everything read
 * back is checked, because links and library entries come from strangers.
 */
import { AMPS, CABS } from './catalog.ts';
import { EQ_LIMIT } from './dsp/eq.ts';

export interface Sound {
  song: string;
  amp: string;
  cab: string;
  gain: number;
  eq: number[];
  reverb: number;
  /** Level of the first echo, 0 to 0.8. */
  delay: number;
  /** Seconds. */
  time: number;
}
export interface LibrarySound extends Sound { id: string; by: string }

export const DELAY_MIN = 0.08;
export const DELAY_MAX = 0.9;
const short = (x: number) => String(Math.round(x * 1000) / 1000);

export function toHash(s: Sound): string {
  return `#${new URLSearchParams({
    song: s.song, amp: s.amp, cab: s.cab, drive: short(s.gain), eq: s.eq.map(short).join(','),
    reverb: short(s.reverb), delay: short(s.delay), time: short(s.time),
  })}`;
}

export function fromHash(hash: string): Sound | null {
  const q = new URLSearchParams(hash.replace(/^#/, ''));
  const amp = q.get('amp') ?? '';
  const cab = q.get('cab') ?? '';
  if (!AMPS.some((a) => a.id === amp) || !(cab === 'none' || CABS.some((c) => c.id === cab))) return null;
  const read = (text: string | null | undefined, min: number, max: number, missing: number) => {
    const x = text ? Number(text) : missing;
    return Number.isFinite(x) ? Math.max(min, Math.min(max, x)) : missing;
  };
  const eq = (q.get('eq') ?? '').split(',');
  return {
    song: (q.get('song') ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 120) || 'Calco',
    amp,
    cab,
    gain: read(q.get('drive'), -24, 24, 0),
    eq: Array.from({ length: 5 }, (_, i) => read(eq[i], -EQ_LIMIT, EQ_LIMIT, 0)),
    reverb: read(q.get('reverb'), 0, 1, 0),
    delay: read(q.get('delay'), 0, 0.8, 0),
    time: read(q.get('time'), DELAY_MIN, DELAY_MAX, 0.4),
  };
}

export const slug = (song: string) => song.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'sound';
