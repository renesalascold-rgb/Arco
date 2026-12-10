// Juego de lectura de notas
import { store, save, settings, practiceTimer } from '../store.js';
import { ICONS, $, $$, toast, micErrorMessage } from '../ui.js';
import { noteName } from '../notes.js';
import { startMic, stopMic, readPitch, pitchSmoother, audioCtx, playNote, midiToFreq } from '../audio.js';

const LEVELS = {
  1: { name: 'Cuerdas al aire y 1ª posición (Re y La mayor)', pool: [55, 62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 80, 81] },
  2: { name: 'Toda la 1ª posición, notas naturales', pool: [55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83] },
  3: { name: 'Con sostenidos y bemoles, hasta 3ª posición', pool: range(55, 86) },
};
function range(a, b) { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; }

const LETTERS = ['C', 'C', 'D', 'D', 'E', 'F', 'F', 'G', 'G', 'A', 'A', 'B'];
const ACC = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
const FLAT_LET = ['C', 'D', 'D', 'E', 'E', 'F', 'G', 'G', 'A', 'A', 'B', 'B'];

function toAbc(midi, flat) {
  const pc = midi % 12, oct = Math.floor(midi / 12) - 1;
  const letter = flat && ACC[pc] ? FLAT_LET[pc] : LETTERS[pc];
  const acc = ACC[pc] ? (flat ? '_' : '^') : '';
  let s;
  if (oct >= 5) s = letter.toLowerCase() + "'".repeat(oct - 5);
  else s = letter + ','.repeat(4 - oct);
  return acc + s;
}

export function renderReading(el) {
  let level = 1, round = 0, right = 0, current = null, flat = false, answered = false;
  let mode = 'tap', analyser = null, raf = 0, hold = 0, last = 0;
  const smooth = pitchSmoother(5);
  const timer = practiceTimer('Lectura de notas');
  const ROUNDS = 10;

  el.innerHTML = `
    <header class="bar-top"><a href="#/repertorio" class="icon-btn" aria-label="Volver">${ICONS.back}</a><span>Lectura de notas</span></header>
    <section class="reading">
      <div class="seg glass" id="rdLevel">${Object.entries(LEVELS).map(([k, v]) => `<button data-l="${k}" class="${k == 1 ? 'on' : ''}">Nivel ${k}</button>`).join('')}</div>
      <p class="intro" id="rdLevelName"></p>
      <div class="seg glass" id="rdMode"><button data-m="tap" class="on">Elegir el nombre</button><button data-m="mic">Tocarla en el violín</button></div>
      <div class="paper note-paper"><div id="rdStaff"></div></div>
      <p class="rd-status" id="rdStatus"></p>
      <div class="opts4" id="rdOpts"></div>
      <div class="rd-foot"><span id="rdScore"></span><span>Récord: <b id="rdBest">${store().reading.best}</b>/${ROUNDS}</span></div>
      <button class="btn wide" id="rdNext" hidden>Siguiente</button>
    </section>`;

  function newRound() {
    answered = false; hold = 0;
    if (round >= ROUNDS) return end();
    const pool = LEVELS[level].pool;
    let m; do { m = pool[Math.floor(Math.random() * pool.length)]; } while (current && m === current && pool.length > 1);
    current = m;
    flat = level === 3 && ACC[m % 12] ? Math.random() < 0.5 : false;
    window.ABCJS.renderAbc('rdStaff', `X:1\nL:1/4\nK:C clef=treble\n${toAbc(m, flat)}4|]`, { scale: 2.2, staffwidth: 180, paddingtop: 10, paddingbottom: 10, add_classes: true });
    $('#rdScore', el).textContent = `Ronda ${round + 1} de ${ROUNDS} · ${right} correctas`;
    $('#rdNext', el).hidden = true;
    if (mode === 'tap') {
      const opts = new Set([noteName(m, { flats: flat })]);
      while (opts.size < 4) opts.add(noteName(pool[Math.floor(Math.random() * pool.length)] + (Math.random() < 0.3 ? 1 : 0), { flats: flat }));
      const arr = [...opts].sort(() => Math.random() - 0.5);
      $('#rdOpts', el).innerHTML = arr.map(o => `<button class="glass">${o}</button>`).join('');
      $$('#rdOpts button', el).forEach(b => b.onclick = () => answer(b));
      $('#rdStatus', el).textContent = '¿Qué nota es?';
    } else {
      $('#rdOpts', el).innerHTML = '';
      $('#rdStatus', el).textContent = analyser ? 'Toca esta nota en el violín…' : 'Activa el micrófono';
    }
  }

  function answer(btn) {
    if (answered) return;
    answered = true;
    const ok = btn.textContent === noteName(current, { flats: flat });
    btn.classList.add(ok ? 'right' : 'wrong');
    if (!ok) $$('#rdOpts button', el).forEach(b => { if (b.textContent === noteName(current, { flats: flat })) b.classList.add('right'); });
    resolve(ok);
  }

  function resolve(ok) {
    if (ok) right++;
    round++;
    const st = store().reading; st.total++; if (ok) st.correct++; save();
    $('#rdStatus', el).textContent = ok ? '¡Correcto!' : `Era ${noteName(current, { flats: flat })}${Math.floor(current / 12) - 1}`;
    const c = audioCtx(); playNote(midiToFreq(current, settings().a4), c.currentTime + 0.02, 0.8);
    if (mode === 'mic' && ok) setTimeout(newRound, 900);
    else $('#rdNext', el).hidden = false;
  }

  function end() {
    const st = store().reading;
    if (right > st.best) { st.best = right; save(); toast('¡Nuevo récord!'); }
    $('#rdBest', el).textContent = st.best;
    $('#rdStaff', el).innerHTML = `<div class="rd-end"><b>${right}/${ROUNDS}</b><span>${right === ROUNDS ? '¡Perfecto!' : right >= 7 ? '¡Muy bien!' : 'Sigue practicando'}</span></div>`;
    $('#rdOpts', el).innerHTML = '';
    $('#rdStatus', el).textContent = '';
    $('#rdNext', el).textContent = 'Jugar otra vez';
    $('#rdNext', el).hidden = false;
    round = 0; right = 0;
  }

  function loop(ts) {
    raf = requestAnimationFrame(loop);
    const dt = last ? Math.min(100, ts - last) : 16; last = ts;
    if (!analyser || answered || mode !== 'mic' || current === null) return;
    const r = readPitch(analyser);
    const f = smooth(r.freq > 0 && r.clarity > 0.82 && r.rms > 0.01 ? r.freq : 0);
    if (!f) { hold = Math.max(0, hold - dt); return; }
    const heard = 69 + 12 * Math.log2(f / settings().a4);
    const diff = heard - current;
    if (Math.abs(diff) < 0.4) { hold += dt; $('#rdStatus', el).textContent = 'Así…'; }
    else { hold = Math.max(0, hold - dt); $('#rdStatus', el).textContent = `Oigo ${noteName(heard, { flats: flat })}${Math.floor(Math.round(heard) / 12) - 1}`; }
    if (hold > 350) { answered = true; resolve(true); }
  }

  async function micOn() {
    try { audioCtx(); analyser = await startMic(); timer.start(); newRound(); }
    catch (e) { toast(micErrorMessage(e)); }
  }
  function micOff() { if (analyser) { stopMic(); analyser = null; } }

  $$('#rdLevel button', el).forEach(b => b.onclick = () => {
    $$('#rdLevel button', el).forEach(x => x.classList.toggle('on', x === b));
    level = +b.dataset.l; round = 0; right = 0; current = null;
    $('#rdLevelName', el).textContent = LEVELS[level].name;
    newRound();
  });
  $$('#rdMode button', el).forEach(b => b.onclick = () => {
    $$('#rdMode button', el).forEach(x => x.classList.toggle('on', x === b));
    mode = b.dataset.m;
    if (mode === 'mic') micOn(); else { micOff(); newRound(); }
  });
  $('#rdNext', el).onclick = () => { $('#rdNext', el).textContent = 'Siguiente'; newRound(); };
  $('#rdLevelName', el).textContent = LEVELS[1].name;
  timer.start();
  newRound();
  raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); micOff(); timer.stop(); };
}
