import { BANDS } from '../dsp/features';
import { t } from '../i18n';

const W = 440;
const H = 150;
/** The record's spectrum and the rig's, on one set of axes. */
export function Curve({ record, rig }: { record: number[]; rig: number[] | null }) {
  const all = [...record, ...(rig ?? [])];
  const lo = Math.min(...all) - 2;
  const hi = Math.max(...all) + 2;
  const x = (i: number) => (i / (BANDS.length - 1)) * W;
  const y = (v: number) => H - ((v - lo) / (hi - lo)) * H;
  const path = (v: number[]) => v.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p).toFixed(1)}`).join('');
  const ticks: [number, string][] = [[100, '100 Hz'], [500, '500'], [1000, '1k'], [5000, '5k']];
  const tx = (f: number) => ((Math.log2(f / 80) * 3) / (BANDS.length - 1)) * W;
  return (
    <figure class="curve">
      <figcaption>
        {t('curve')}
        <span class="key"><i class="key-record" />{t('record')}</span>
        <span class="key"><i class="key-rig" />{t('expected')}</span>
      </figcaption>
      <svg viewBox={`0 -4 ${W} ${H + 24}`} role="img" aria-label={t('curve')}>
        {ticks.map(([f, l]) => (
          <g key={f}>
            <line x1={tx(f)} x2={tx(f)} y1="0" y2={H} class="ink faint" />
            <text x={tx(f)} y={H + 16} text-anchor="middle">{l}</text>
          </g>
        ))}
        <path d={path(record)} class="ink none" stroke-width="2.5" stroke-linejoin="round" />
        {rig && <path d={path(rig)} class="pen none" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" />}
      </svg>
    </figure>
  );
}
