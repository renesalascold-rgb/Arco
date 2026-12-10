// Nombres de notas, cuerdas y digitación
import { settings } from './store.js';

const ES_S = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
const ES_F = ['Do', 'Re♭', 'Re', 'Mi♭', 'Mi', 'Fa', 'Sol♭', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
const EN_S = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const EN_F = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

export const STRINGS = [
  { id: 'G', midi: 55, es: 'Sol', en: 'G' },
  { id: 'D', midi: 62, es: 'Re', en: 'D' },
  { id: 'A', midi: 69, es: 'La', en: 'A' },
  { id: 'E', midi: 76, es: 'Mi', en: 'E' },
];
export const stringById = (id) => STRINGS.find(s => s.id === id);
export const stringName = (s) => (settings().names === 'en' ? s.en : s.es);

/** Nombre de una nota midi. flats = usar bemoles. */
export function noteName(midi, { flats = false, octave = false } = {}) {
  const m = Math.round(midi);
  const en = settings().names === 'en';
  const arr = en ? (flats ? EN_F : EN_S) : (flats ? ES_F : ES_S);
  const n = arr[((m % 12) + 12) % 12];
  return octave ? n + (Math.floor(m / 12) - 1) : n;
}

// Tonalidades con bemoles (para nombrar notas)
const FLAT_KEYS = ['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm'];
export function keyUsesFlats(abc) {
  const m = abc.match(/^K:\s*([A-G][b#]?m?)/m);
  return m ? FLAT_KEYS.includes(m[1]) : false;
}

/** Digitación sugerida en primera posición (o posición alta en la cuerda Mi) */
export function fingering(midi) {
  const m = Math.round(midi);
  let s = STRINGS[0];
  for (const st of STRINGS) if (m >= st.midi) s = st;
  const semi = m - s.midi;
  let finger, pos = 1;
  if (semi < 0) return null;
  if (semi === 0) finger = 0;
  else if (semi <= 2) finger = 1;
  else if (semi <= 4) finger = 2;
  else if (semi <= 6) finger = 3;
  else if (semi === 7) finger = 4;
  else { // registro agudo en la cuerda Mi
    pos = semi <= 9 ? 3 : semi <= 12 ? 5 : 7;
    finger = null;
  }
  return { string: s.id, semi, finger, pos };
}
