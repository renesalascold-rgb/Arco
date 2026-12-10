// Partituras con abcjs: dibujar, reproducir y extraer notas para practicar
import { audioCtx, playNote, midiToFreq, click } from './audio.js';
import { settings } from './store.js';

export function fullAbc(abc, tempo = 80, title = '') {
  return `X:1\n${abc}`;
}

/** Dibuja la partitura y devuelve { visual, events } */
export function renderAbc(el, abc, tempo = 80, opts = {}) {
  const visual = window.ABCJS.renderAbc(el, fullAbc(abc, tempo), {
    add_classes: true,
    responsive: 'resize',
    paddingtop: 4, paddingbottom: 4, paddingleft: 2, paddingright: 2,
    staffwidth: opts.staffwidth || 640,
    wrap: { minSpacing: 1.6, maxSpacing: 2.6, preferredMeasuresPerLine: opts.measuresPerLine || 4 },
    scale: opts.scale || 1,
    ...opts.abcOpts,
  })[0];
  visual.setUpAudio();
  const timings = visual.setTiming(tempo);
  const events = timings.filter(e => e.type === 'event' && e.midiPitches && e.midiPitches.length)
    .map(e => ({
      elements: (e.elements || []).flat(),
      pitches: e.midiPitches.map(p => ({ midi: p.pitch, start: p.start, dur: p.duration })),
    }));
  return { visual, events };
}

export function highlight(elements, on, cls = 'abc-hl') {
  for (const el of elements) el.classList && el.classList.toggle(cls, on);
}

/** Reproductor: toca los eventos con el sintetizador e ilumina las notas */
export function makePlayer(getEvents) {
  let timers = [], stops = [], playing = false, onEnd = null;
  function stop() {
    timers.forEach(clearTimeout); timers = [];
    stops.forEach(s => s()); stops = [];
    document.querySelectorAll('.abc-hl').forEach(e => e.classList.remove('abc-hl'));
    if (playing && onEnd) onEnd();
    playing = false;
  }
  function play(tempo, { countIn = false, end } = {}) {
    stop();
    onEnd = end;
    const events = getEvents();
    const c = audioCtx();
    const msWhole = 240000 / tempo;
    const a4 = settings().a4;
    const lead = countIn ? (msWhole / 4) * 4 : 0;
    const t0 = c.currentTime + 0.12;
    if (countIn) for (let i = 0; i < 4; i++) click(t0 + (i * msWhole / 4) / 1000, i === 0 ? 2 : 0);
    playing = true;
    let last = 0;
    for (const ev of events) {
      const start = ev.pitches[0].start * msWhole + lead;
      for (const p of ev.pitches) {
        const durS = Math.max(0.08, p.dur * msWhole / 1000 * 0.96);
        stops.push(playNote(midiToFreq(p.midi, a4), t0 + start / 1000, durS));
        last = Math.max(last, start + p.dur * msWhole);
      }
      const durMs = ev.pitches[0].dur * msWhole;
      timers.push(setTimeout(() => highlight(ev.elements, true), start + 120));
      timers.push(setTimeout(() => highlight(ev.elements, false), start + durMs + 100));
    }
    timers.push(setTimeout(() => { playing = false; timers = []; stops = []; end && end(); }, last + 250));
  }
  return { play, stop, get playing() { return playing; } };
}

/** Lista de notas individuales para la práctica con micrófono */
export function practiceTargets(events) {
  return events.filter(e => e.pitches.length === 1).map(e => ({ midi: e.pitches[0].midi, elements: e.elements, dur: e.pitches[0].dur }));
}
