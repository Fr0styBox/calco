import { signal } from '@preact/signals';

export type Lang = 'en' | 'es';
const saved = localStorage.getItem('calco-lang');
export const lang = signal<Lang>(saved === 'es' || saved === 'en' ? saved : navigator.language.startsWith('es') ? 'es' : 'en');
export function setLang(l: Lang) {
  lang.value = l;
  localStorage.setItem('calco-lang', l);
  document.documentElement.lang = l;
}
document.documentElement.lang = lang.value;

const text = {
  headline: ['Trace the guitar sound of any song', 'Calca el sonido de guitarra de cualquier canción'],
  intro: [
    'Drop a song. Calco pulls out the guitar, finds the amp, cab and settings that come closest, and lets you play through them here.',
    'Suelta una canción. Calco separa la guitarra, busca el ampli, la caja y los ajustes que más se acercan y te deja tocar con ellos aquí mismo.',
  ],
  drop: ['Drop a song here', 'Suelta aquí una canción'],
  choose: ['Choose a file', 'Elegir archivo'],
  demo: ['Try the demo song', 'Probar con la demo'],
  private: ['The song stays on your computer.', 'La canción no sale de tu ordenador.'],
  pick: ['Move the frame to a part where the guitar is clear', 'Mueve el marco a una parte donde la guitarra se oiga clara'],
  length: ['Length', 'Duración'],
  extract: ['Trace this part', 'Calcar esta parte'],
  retrace: ['Trace again', 'Calcar otra vez'],
  other: ['Use another song', 'Usar otra canción'],
  preview: ['Listen to this part', 'Escuchar esta parte'],
  stopPreview: ['Stop', 'Parar'],
  download: ['Downloading the separator, first time only: {0}%', 'Descargando el separador, solo la primera vez: {0} %'],
  starting: ['Starting the separator', 'Preparando el separador'],
  separating: ['Pulling out the guitar: part {0} of {1}', 'Separando la guitarra: parte {0} de {1}'],
  matching: ['Comparing with every amp', 'Comparando con todos los amplis'],
  cancel: ['Cancel', 'Cancelar'],
  guitar: ['The guitar on its own', 'La guitarra sola'],
  saveStem: ['Save as WAV', 'Guardar en WAV'],
  demoNote: ['Guitar extracted ahead of time. The answer is a Marshall JCM800 through a Celestion cab.', 'Guitarra separada de antemano. La respuesta es un Marshall JCM800 con caja Celestion.'],
  rig: ['Set your rig like this', 'Pon tu equipo así'],
  drive: ['Drive', 'Ganancia'], bass: ['Bass', 'Graves'], lowmid: ['Low mids', 'Medios graves'], mid: ['Mids', 'Medios'], treble: ['Treble', 'Agudos'], presence: ['Presence', 'Presencia'], reverb: ['Reverb', 'Reverb'], volume: ['Volume', 'Volumen'],
  penNote: ['Red marks are the traced settings. Turn the knobs and they stay put.', 'Las marcas rojas son los ajustes calcados. Mueve los mandos y seguirán ahí.'],
  reset: ['Back to the red marks', 'Volver a las marcas rojas'],
  copy: ['Copy settings', 'Copiar ajustes'],
  copied: ['Settings copied', 'Ajustes copiados'],
  candidates: ['Closest amps', 'Amplis más parecidos'],
  within: ['{0} dB off', 'a {0} dB'],
  withinHint: ['Ordered by spectrum and saturation together. The figure is the average spectrum difference from the record, after cab and EQ.', 'Ordenados por espectro y saturación a la vez. La cifra es la diferencia media de espectro con el disco, tras caja y EQ.'],
  far: ['None of these is close. Trace a part with less going on, or add another capture.', 'Ninguno se parece mucho. Calca una parte más despejada o añade otra captura.'],
  curve: ['Record against rig, by frequency', 'Disco frente a equipo, por frecuencia'],
  record: ['Record', 'Disco'], yourRig: ['Your rig', 'Tu equipo'],
  expected: ['Your rig, expected', 'Tu equipo, previsto'],
  cab: ['Cab', 'Caja'], noCab: ['No cab', 'Sin caja'],
  moreTones: ['More amps', 'Más amplis'],
  importNam: ['Add a .nam file', 'Añadir un archivo .nam'],
  importHint: ['Any NAM A2 capture. Calco listens to it and ranks it with the rest.', 'Cualquier captura NAM A2. Calco la escucha y la compara con las demás.'],
  browse: ['Browse TONE3000', 'Explorar TONE3000'],
  visit: ['Find captures on TONE3000', 'Buscar capturas en TONE3000'],
  t3kSplash: [
    'Calco connects to TONE3000 for access to a massive library of Neural Amp Modeler (NAM) captures and IRs of real analog gear, created by a global community of musicians.',
    'Calco se conecta con TONE3000 para darte acceso a una enorme biblioteca de capturas NAM e IR de equipos analógicos reales, creada por una comunidad mundial de músicos.',
  ],
  t3kCredit: ['The seven built-in NAM A2 captures come from TONE3000.', 'Las siete capturas NAM A2 incluidas son de TONE3000.'],
  continue: ['Continue', 'Continuar'], close: ['Close', 'Cerrar'],
  learning: ['Listening to {0}', 'Escuchando {0}'],
  model: ['Capture', 'Captura'],
  play: ['Play', 'Reproducir'], stop: ['Stop', 'Parar'],
  playing: ['Playing', 'Tocando'],
  source: ['Played by', 'Toca'],
  myGuitar: ['My guitar', 'Mi guitarra'],
  riff: ['Riff: {0}', 'Riff: {0}'],
  songMix: ['Whole song', 'Canción completa'],
  guitarOnly: ['Guitar only', 'Solo guitarra'],
  band: ['With the band', 'Con la banda'],
  input: ['Input', 'Entrada'], channel: ['Channel', 'Canal'],
  level: ['Set my level', 'Ajustar mi nivel'],
  levelling: ['Play hard for 4 seconds', 'Toca fuerte 4 segundos'],
  levelOk: ['Level set', 'Nivel ajustado'],
  levelQuiet: ['No guitar heard. Check the input and channel.', 'No se oye la guitarra. Revisa la entrada y el canal.'],
  feedback: ['Use headphones: speakers near a microphone will howl.', 'Usa auriculares: unos altavoces cerca de un micro se acoplan.'],
  errDecode: ['This file could not be read as audio. Try MP3, WAV, FLAC, M4A or OGG.', 'No se ha podido leer el audio. Prueba con MP3, WAV, FLAC, M4A u OGG.'],
  errShort: ['The song is too short. It needs at least 3 seconds.', 'La canción es demasiado corta. Necesita al menos 3 segundos.'],
  errModel: ['The separator could not be downloaded. Check your connection and trace again.', 'No se ha podido descargar el separador. Revisa la conexión y vuelve a calcar.'],
  errSeparate: ['The browser ran out of room to separate this part. Pick a shorter length or close other tabs.', 'El navegador no tiene memoria para separar esta parte. Elige menos duración o cierra pestañas.'],
  errQuiet: ['There is hardly any guitar in this part. Move the frame and trace again.', 'Casi no hay guitarra en esta parte. Mueve el marco y vuelve a calcar.'],
  errNam: ['{0} is not a NAM capture this engine can load.', '{0} no es una captura NAM que este motor pueda cargar.'],
  errMic: ['The browser has no access to your input. Allow the microphone for this page and pick "My guitar" again.', 'El navegador no tiene acceso a tu entrada. Permite el micrófono en esta página y vuelve a elegir «Mi guitarra».'],
  errAudio: ['Audio could not start. Reload the page and try again.', 'No se ha podido iniciar el audio. Recarga la página y prueba otra vez.'],
  errT3k: ['TONE3000 did not return a tone. Open it again to retry.', 'TONE3000 no ha devuelto ningún tono. Ábrelo otra vez para reintentar.'],
  errNoA2: ['That tone has no NAM A2 capture. Pick another one.', 'Ese tono no tiene captura NAM A2. Elige otro.'],
  dismiss: ['Dismiss', 'Descartar'],
  source_code: ['Source code', 'Código fuente'],
} satisfies Record<string, [string, string]>;

export type Key = keyof typeof text;
export function t(key: Key, ...args: (string | number)[]): string {
  return text[key][lang.value === 'es' ? 1 : 0].replace(/\{(\d)\}/g, (_, i) => String(args[Number(i)]));
}
export function num(x: number, digits = 1): string {
  const r = Number(x.toFixed(digits)) || 0; // no "-0.0"
  return r.toLocaleString(lang.value, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
