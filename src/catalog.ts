export type AmpStyle = 'combo' | 'head';
export interface AmpInfo { id: string; name: string; style: AmpStyle; cloth: 'weave' | 'diamond' | 'bars' | 'mesh'; character: { en: string; es: string } }

export const AMPS: AmpInfo[] = [
  { id: 'deluxe', name: 'Fender Deluxe Reverb', style: 'combo', cloth: 'weave', character: { en: 'American combo, sweet break-up', es: 'Combo americano, saturación dulce' } },
  { id: 'ac10', name: 'Vox AC10', style: 'combo', cloth: 'diamond', character: { en: 'British combo, bright chime', es: 'Combo británico, brillante' } },
  { id: 'jc120', name: 'Roland JC-120', style: 'combo', cloth: 'mesh', character: { en: 'Solid state, stays clean', es: 'Transistores, siempre limpio' } },
  { id: 'dumble', name: 'Dumble Overdrive Special', style: 'head', cloth: 'weave', character: { en: 'Smooth, singing overdrive', es: 'Overdrive suave y cantarín' } },
  { id: 'jcm800', name: 'Marshall JCM800', style: 'head', cloth: 'bars', character: { en: 'British crunch, forward mids', es: 'Crunch británico, medios al frente' } },
  { id: 'v2', name: 'Ampeg V-2', style: 'head', cloth: 'weave', character: { en: 'Big, clean headroom', es: 'Limpio, grande y con pegada' } },
  { id: 'evh5153', name: 'Boosted EVH 5153', style: 'head', cloth: 'mesh', character: { en: 'Tight modern high gain', es: 'Alta ganancia moderna y firme' } },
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
