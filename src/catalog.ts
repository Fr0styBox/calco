export type AmpStyle = 'combo' | 'head';
export interface AmpInfo { id: string; name: string; style: AmpStyle; cloth: 'weave' | 'diamond' | 'bars' | 'mesh'; character: { en: string; es: string }; /** Which of the amp's gain positions was captured. */ setting?: 'low' | 'high' }

/** Amps captured at their lowest and highest gain position. */
const pair = (a: AmpInfo): AmpInfo[] => [{ ...a, id: `${a.id}-lo`, setting: 'low' }, { ...a, id: `${a.id}-hi`, setting: 'high' }];
/** The amp behind a capture, whatever its gain position. */
export const family = (id: string) => id.replace(/-(lo|hi)$/, '');

export const AMPS: AmpInfo[] = [
  { id: 'deluxe', name: 'Fender Deluxe Reverb', style: 'combo', cloth: 'weave', character: { en: 'American combo, sweet break-up', es: 'Combo americano, saturación dulce' } },
  { id: 'ac10', name: 'Vox AC10', style: 'combo', cloth: 'diamond', character: { en: 'British combo, bright chime', es: 'Combo británico, brillante' } },
  { id: 'jc120', name: 'Roland JC-120', style: 'combo', cloth: 'mesh', character: { en: 'Solid state, stays clean', es: 'Transistores, siempre limpio' } },
  { id: 'dumble', name: 'Dumble Overdrive Special', style: 'head', cloth: 'weave', character: { en: 'Smooth, singing overdrive', es: 'Overdrive suave y cantarín' } },
  { id: 'jcm800', name: 'Marshall JCM800', style: 'head', cloth: 'bars', character: { en: 'British crunch, forward mids', es: 'Crunch británico, medios al frente' } },
  { id: 'v2', name: 'Ampeg V-2', style: 'head', cloth: 'weave', character: { en: 'Big, clean headroom', es: 'Limpio, grande y con pegada' } },
  { id: 'evh5153', name: 'Boosted EVH 5153', style: 'head', cloth: 'mesh', character: { en: 'Tight modern high gain', es: 'Alta ganancia moderna y firme' } },
  ...pair({ id: 'jmp2203', name: 'Marshall JMP 2203 1976', style: 'head', cloth: 'bars', character: { en: 'Seventies British crunch', es: 'Crunch británico de los setenta' } }),
  ...pair({ id: 'm2204', name: 'Marshall 2204 1982', style: 'head', cloth: 'bars', character: { en: 'Fifty-watt British crunch', es: 'Crunch británico de 50 vatios' } }),
  ...pair({ id: 'jvm', name: 'Marshall JVM 210H', style: 'head', cloth: 'bars', character: { en: 'Modern Marshall', es: 'Marshall moderno' } }),
  ...pair({ id: 'od120', name: 'Orange OD120 1975', style: 'head', cloth: 'weave', character: { en: 'Thick British mids', es: 'Medios británicos gruesos' } }),
  ...pair({ id: 'ors100', name: 'Orange ORS100 1972', style: 'head', cloth: 'weave', character: { en: 'Vintage Orange', es: 'Orange clásico' } }),
  ...pair({ id: 'slo100', name: 'Soldano SLO100', style: 'head', cloth: 'mesh', character: { en: 'Singing American lead', es: 'Solista americano con sustain' } }),
  ...pair({ id: 'herbert', name: 'Diezel Herbert Mk1', style: 'head', cloth: 'mesh', character: { en: 'German high gain', es: 'Alta ganancia alemana' } }),
  ...pair({ id: 'triamp', name: 'Hughes & Kettner TriAmp Mk2', style: 'head', cloth: 'mesh', character: { en: 'Three amps in one', es: 'Tres amplis en uno' } }),
  ...pair({ id: 'deliverance', name: 'Fryette Deliverance 120', style: 'head', cloth: 'bars', character: { en: 'Dry, tight gain', es: 'Ganancia seca y firme' } }),
  ...pair({ id: 'ampete', name: 'Ampete One', style: 'head', cloth: 'bars', character: { en: 'German boutique head', es: 'Cabezal alemán de autor' } }),
  ...pair({ id: 'brunetti', name: 'Brunetti XL 2', style: 'head', cloth: 'mesh', character: { en: 'Italian high gain', es: 'Alta ganancia italiana' } }),
  ...pair({ id: 'prometheus', name: 'Lichtlaerm Prometheus', style: 'head', cloth: 'mesh', character: { en: 'Heavy and dark', es: 'Pesado y oscuro' } }),
  ...pair({ id: 'sunset', name: 'THC Sunset', style: 'head', cloth: 'diamond', character: { en: 'Boutique head', es: 'Cabezal de autor' } }),
  ...pair({ id: 'texasflood', name: 'Sebago Texas Flood', style: 'head', cloth: 'weave', character: { en: 'Smooth Dumble-style blues', es: 'Blues suave al estilo Dumble' } }),
  ...pair({ id: 'badcat', name: 'Bad Cat Mini Cat', style: 'combo', cloth: 'diamond', character: { en: 'Small boutique combo', es: 'Combo pequeño de autor' } }),
];
export const CABS = [
  { id: 'mesa', name: 'Mesa 4x12' },
  { id: 'celestion', name: 'Celestion G12 Vintage' },
  { id: 'eminence', name: 'Eminence Governor' },
  { id: 'ampeg', name: 'Ampeg 8x10' },
];
/** Recorded dry, straight into the interface. */
export const RIFFS = [
  { id: 'pop-punk', name: 'Pop Punk' },
  { id: 'mayer', name: 'Mayer' },
  { id: 'groove-thrash', name: 'Groove Thrash' },
  { id: 'cream', name: 'Cream' },
  { id: 'jazz-hop', name: 'Jazz Hop' },
  { id: 'slide-lead', name: 'Slide Lead' },
];
