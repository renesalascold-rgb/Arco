// Acompañamiento de piano: usa los acordes escritos en la partitura o arma la armonía sola, compás por compás
import { playPiano } from './audio.js';

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function parseKey(abc) {
  const m = abc.match(/^K:\s*([A-G])([#b]?)\s*(m(?:in)?|maj|major|minor)?/mi);
  if (!m) return { tonic: 0, minor: false };
  let t = PC[m[1].toUpperCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const minor = !!m[3] && /^m(in|inor)?$/i.test(m[3]);
  return { tonic: (t + 12) % 12, minor };
}

export function parseMeter(abc) {
  const m = abc.match(/^M:\s*(\d+)\s*\/\s*(\d+)/m);
  if (!m) { if (/^M:\s*C\|/m.test(abc)) return { num: 2, den: 2 }; return { num: 4, den: 4 }; }
  return { num: +m[1], den: +m[2] };
}

/** "D", "Em", "A7", "F#m", "Bb", "D+" → { root, quality } */
export function parseChord(name) {
  const m = String(name).match(/^([A-G])([#b♯♭]?)(maj7|m7|m|min|dim|°|\+|aug|7)?/);
  if (!m) return null;
  const root = (PC[m[1]] + (/[#♯]/.test(m[2]) ? 1 : /[b♭]/.test(m[2]) ? -1 : 0) + 12) % 12;
  const q = m[3] || '';
  const quality = /^(m|min|m7)$/.test(q) ? 'min' : /dim|°/.test(q) ? 'dim' : /\+|aug/.test(q) ? 'aug' : 'maj';
  return { root, quality, seventh: /7/.test(q) && q !== 'maj7' };
}

function chordPcs(ch) {
  const third = ch.quality === 'min' || ch.quality === 'dim' ? 3 : 4;
  const fifth = ch.quality === 'dim' ? 6 : ch.quality === 'aug' ? 8 : 7;
  const pcs = [0, third, fifth].map(i => (ch.root + i) % 12);
  if (ch.seventh) pcs.push((ch.root + 10) % 12);
  return pcs;
}

function candidates(key) {
  const t = key.tonic;
  const mk = (deg, quality, seventh = false, bias = 0) => ({ root: (t + deg) % 12, quality, seventh, bias });
  return key.minor
    ? [mk(0, 'min', false, .3), mk(5, 'min', false, .1), mk(7, 'maj', true, .25), mk(8, 'maj'), mk(3, 'maj'), mk(10, 'maj')]
    : [mk(0, 'maj', false, .3), mk(5, 'maj', false, .15), mk(7, 'maj', true, .25), mk(9, 'min'), mk(2, 'min', false, -.05)];
}

/** Elige el acorde que mejor encaja con las notas de un compás */
function harmonize(notes, key, isLast) {
  let best = null, bestScore = -1e9;
  for (const ch of candidates(key)) {
    const pcs = chordPcs(ch);
    let s = ch.bias;
    for (const n of notes) {
      const w = n.dur * (n.strong ? 2 : 1);
      s += pcs.includes(((n.midi % 12) + 12) % 12) ? w : -w * 0.6;
    }
    if (isLast && ch.root === key.tonic) s += 0.6;
    if (s > bestScore) { bestScore = s; best = ch; }
  }
  return best;
}

/**
 * Arma los acordes por compás.
 * timings: eventos de abcjs (con measureStart, midiPitches y startChar); chordAt: startChar → nombre de acorde
 */
export function buildHarmony(abc, timings, chordAt) {
  const key = parseKey(abc);
  const meter = parseMeter(abc);
  const measureLen = meter.num / meter.den; // en redondas
  const evs = timings.filter(e => e.type === 'event');
  // relación ms → redondas, tomada de una nota cualquiera
  const ref = evs.find(e => e.midiPitches && e.midiPitches.length && e.midiPitches[0].start > 0);
  const msPerWhole = ref ? ref.milliseconds / ref.midiPitches[0].start : 0;
  const measures = [];
  let cur = null, lastChord = null;
  for (const e of evs) {
    const start = msPerWhole ? e.milliseconds / msPerWhole : (e.midiPitches?.[0]?.start || 0);
    if (e.measureStart || !cur) { cur = { start, notes: [], written: null }; measures.push(cur); }
    const name = chordAt && chordAt(e.startChar);
    if (name) { const ch = parseChord(name); if (ch) { if (!cur.written) cur.written = ch; lastChord = ch; } }
    cur.carry = cur.written || lastChord;
    for (const p of (e.midiPitches || [])) cur.notes.push({ midi: p.pitch, dur: p.duration, strong: Math.abs(start - cur.start) < 1e-6 });
  }
  const anyWritten = measures.some(m => m.written);
  measures.forEach((m, i) => {
    const next = measures[i + 1];
    m.len = next ? next.start - m.start : measureLen;
    m.partial = m.len < measureLen - 1e-6;
    m.chord = anyWritten ? (m.written || m.carry || harmonize(m.notes, key, !next)) : harmonize(m.notes, key, !next);
  });
  return { measures, meter, measureLen };
}

/** Programa el piano. t0 en segundos de AudioContext; msWhole = ms por redonda al tempo elegido. */
export function scheduleAccompaniment(h, t0, msWhole, bus, { vol = 0.42 } = {}) {
  const sec = (w) => (w * msWhole) / 1000;
  const { num, den } = h.meter;
  const compound = den === 8 && num % 3 === 0;
  const beat = compound ? 3 / 8 : 1 / den;
  for (const m of h.measures) {
    if (!m.chord || m.partial || !m.notes.length && !m.chord) continue;
    const pcs = chordPcs(m.chord);
    const bass = 36 + ((m.chord.root - 0 + 12) % 12) + (m.chord.root < 4 ? 12 : 0); // entre E2 y D#3
    const fifthBass = bass + 7 > 52 ? bass - 5 : bass + 7;
    // tríada cerrada alrededor de G3–E4
    const voicing = pcs.slice(0, 3).map(pc => { let n = 55 + ((pc - 7 + 12) % 12); return n; }).sort((a, b) => a - b);
    const beats = Math.round(m.len / beat);
    for (let b = 0; b < beats; b++) {
      const t = t0 + sec(m.start + b * beat);
      const d = sec(beat) * 0.9;
      if (b === 0) playPiano(bass, t, sec(beat * 2), { vol: vol * 1.1, bus });
      else if (!compound && beats === 4 && b === 2) playPiano(fifthBass, t, d, { vol: vol * 0.9, bus });
      else voicing.forEach(n => playPiano(n, t, d, { vol: vol * 0.55, bus }));
      if (compound) { // en 6/8: bajo + acorde en cada pulso con puntillo
        voicing.forEach(n => playPiano(n, t + sec(1 / 8), sec(1 / 8) * 0.9, { vol: vol * 0.45, bus }));
        voicing.forEach(n => playPiano(n, t + sec(2 / 8), sec(1 / 8) * 0.9, { vol: vol * 0.45, bus }));
      }
    }
  }
}
