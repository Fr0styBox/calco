import type { Amp } from '../store';

/** Printed line art of the amp and its cab, the way a studio recall sheet shows them. */
export function AmpDrawing({ amp, cab }: { amp: Amp; cab: string }) {
  const id = `cloth-${amp.cloth}`;
  const combo = amp.style === 'combo';
  const bass = cab === 'ampeg';
  const speakers = combo ? [[150, 212, 62], [290, 212, 62]] : bass
    ? [[130, 172, 30], [200, 172, 30], [270, 172, 30], [340, 172, 30], [130, 244, 30], [200, 244, 30], [270, 244, 30], [340, 244, 30]].map(([x, y, r]) => [x - 15, y, r])
    : [[150, 212, 58], [290, 212, 58]];
  return (
    <svg class="amp" viewBox="0 0 440 300" aria-hidden="true">
      <defs>
        <pattern id="cloth-weave" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 1H3M2 3.5H5" class="ink" stroke-width=".7" /></pattern>
        <pattern id="cloth-diamond" width="16" height="24" patternUnits="userSpaceOnUse"><path d="M8 0L16 12L8 24L0 12Z" class="ink none" stroke-width=".9" /></pattern>
        <pattern id="cloth-bars" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4L4 0" class="ink" stroke-width=".6" /></pattern>
        <pattern id="cloth-mesh" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.1" class="ink none" stroke-width=".7" /></pattern>
      </defs>
      <path d="M180 14Q220 2 260 14" class="ink none" stroke-width="5" stroke-linecap="round" />
      <rect x="22" y="16" width="396" height={combo ? 276 : 96} rx="9" class="ink hollow" stroke-width="2.5" />
      <rect x="38" y={combo ? 30 : 58} width="364" height="42" rx="3" class="ink hollow" stroke-width="1.5" />
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i}>
          <circle cx={66 + i * 38} cy={combo ? 51 : 79} r="10" class="ink hollow" stroke-width="1.5" />
          <line x1={66 + i * 38} y1={combo ? 51 : 79} x2={66 + i * 38 + 6} y2={(combo ? 51 : 79) - 7} class="ink" stroke-width="2" />
        </g>
      ))}
      <circle cx="376" cy={combo ? 51 : 79} r="5" class="solid" />
      {!combo && <rect x="38" y="28" width="364" height="22" fill={`url(#${id})`} class="ink" stroke-width="1" />}
      {!combo && cab !== 'none' && <rect x="22" y="118" width="396" height="176" rx="9" class="ink hollow" stroke-width="2.5" />}
      {(combo || cab !== 'none') && (
        <>
          <rect x="38" y={combo ? 84 : 132} width="364" height={combo ? 194 : 148} rx="3" fill={`url(#${id})`} class="ink" stroke-width="1.5" />
          {speakers.map(([x, y, r]) => (
            <g key={`${x}-${y}`} transform={combo ? 'translate(0 -30)' : ''}>
              <circle cx={x} cy={y} r={r} class="ink none" stroke-width="2" />
              <circle cx={x} cy={y} r={r * 0.36} class="ink none" stroke-width="1.5" />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}
