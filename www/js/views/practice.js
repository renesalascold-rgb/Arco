import { LEVELS, EXERCISES, EXTRA_EXERCISES, LESSONS } from '../content.js';
import { store, save, settings, setSetting, practiceTimer, today } from '../store.js';
import { esc, ICONS, $, $$, toast, micErrorMessage } from '../ui.js';
import { renderAbc, practiceTargets, highlight, makePlayer } from '../score.js';
import { startMic, stopMic, readPitch, pitchSmoother, midiToFreq, playNote, audioCtx } from '../audio.js';
import { noteName, fingering, keyUsesFlats, stringById, stringName } from '../notes.js';
import { boardSVG } from '../fingerboard.js';

export const DIFFICULTY = {
  principiante: { tol: 25, hold: 250, label: 'Principiante (±25¢)' },
  intermedio: { tol: 15, hold: 300, label: 'Intermedio (±15¢)' },
  avanzado: { tol: 8, hold: 350, label: 'Avanzado (±8¢)' },
};

export function renderPracticeHome(el) {
  const stats = store().stats;
  const item = (ex) => {
    const s = stats[ex.id];
    return `<li><a href="#/practicar/ex/${ex.id}"><span class="lt"><b>${esc(ex.title)}</b>
      <small>${ex.lesson ? esc(ex.lesson.title) : esc(ex.group || '')}</small></span>
      ${s ? `<span class="score-pill">${s.best}%</span>` : ''}${ICONS.next}</a></li>`;
  };
  const groups = {};
  for (const e of EXTRA_EXERCISES) (groups[e.group] ||= []).push(e);
  const lessonEx = Object.values(EXERCISES).filter(e => e.lesson && !e.nopractice);

  el.innerHTML = `
    <header class="top"><div><p class="eyebrow">Con micrófono</p><h1>Practicar</h1></div></header>
    <p class="intro">Toca cada nota; la app escucha tu afinación y avanza cuando la sostienes afinada. Busca un lugar sin ruido y deja el teléfono a un metro del violín.</p>
    <div class="cards2">
      <a class="mini-card" href="#/lectura">${ICONS.note}<b>Lectura de notas</b><small>Reconoce notas en el pentagrama</small></a>
      <a class="mini-card" href="#/afinador">${ICONS.tuner}<b>Afinación libre</b><small>Mira tu afinación en tiempo real</small></a>
    </div>
    <label class="field"><span>Exigencia</span>
      <select id="diff">${Object.entries(DIFFICULTY).map(([k, v]) => `<option value="${k}" ${settings().level === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select>
    </label>
    ${Object.entries(groups).map(([g, list]) => `<section class="level"><h3 class="sec">${esc(g)}</h3><ol class="ex-list">${list.map(item).join('')}</ol></section>`).join('')}
    ${LEVELS.map(lv => {
      const list = lessonEx.filter(e => e.lesson.level === lv.id);
      return list.length ? `<section class="level"><h3 class="sec">${esc(lv.name)}</h3><ol class="ex-list">${list.map(item).join('')}</ol></section>` : '';
    }).join('')}`;
  $('#diff', el).onchange = (e) => setSetting('level', e.target.value);
}

export function renderExercise(el, exId) {
  const ex = EXERCISES[exId];
  if (!ex) { location.hash = '#/practicar'; return; }
  const flats = keyUsesFlats(ex.abc);
  const back = ex.lesson ? `#/leccion/${ex.lesson.id}` : '#/practicar';

  el.innerHTML = `
    <header class="bar-top"><a href="${back}" class="icon-btn" aria-label="Volver">${ICONS.back}</a><span>${esc(ex.title)}</span></header>
    <div class="paper sticky-paper"><div class="abc"></div></div>
    <section class="pr">
      <div class="pr-target">
        <div class="pr-now"><small id="prCount"></small><div class="big-note" id="prNote">—</div><div id="prFinger" class="finger-chip"></div></div>
        <div class="gauge-wrap">${gaugeSVG()}<div class="pr-heard"><span id="prHeard">Toca para empezar</span><b id="prCents"></b></div></div>
      </div>
      <div class="hold"><i id="prHold"></i></div>
      <div class="pr-actions">
        <button class="btn" id="prStart">${ICONS.mic} Empezar</button>
        <button class="btn ghost" id="prListen">${ICONS.ear} Escuchar nota</button>
        <button class="btn ghost" id="prSkip">Saltar</button>
      </div>
      <div class="pr-opts">
        <select id="prDiff">${Object.entries(DIFFICULTY).map(([k, v]) => `<option value="${k}" ${settings().level === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select>
        <button class="btn small ghost" id="prPlayAll">${ICONS.play} Escuchar todo</button>
      </div>
      <details class="pr-board"><summary>Ver en el diapasón</summary><div id="prBoard"></div></details>
      <div id="prResult" class="pr-result" hidden></div>
    </section>`;

  const abcEl = $('.abc', el);
  const { events } = renderAbc(abcEl, ex.abc, ex.tempo || 80, { measuresPerLine: 3, staffwidth: 440 });
  const targets = practiceTargets(events);
  const player = makePlayer(() => events);
  const timer = practiceTimer('Práctica con micrófono');

  let i = 0, analyser = null, raf = 0, last = 0;
  let hold = 0, needRelease = false, prevMidi = null, peakRms = 0, releaseRms = 0;
  let noteStart = 0, centsAcc = [], results = [];
  const smooth = pitchSmoother(5);
  const diff = () => DIFFICULTY[$('#prDiff', el).value] || DIFFICULTY.principiante;

  function showTarget() {
    $$('.abc-target', el).forEach(e => e.classList.remove('abc-target'));
    if (i >= targets.length) return;
    const t = targets[i];
    highlight(t.elements, true, 'abc-target');
    const first = t.elements[0];
    if (first && first.scrollIntoView) {
      const paper = $('.sticky-paper', el);
      const r = first.getBoundingClientRect(), pr = paper.getBoundingClientRect();
      if (r.top < pr.top || r.bottom > pr.bottom) paper.scrollTop += r.top - pr.top - 20;
    }
    $('#prCount', el).textContent = `Nota ${i + 1} de ${targets.length}`;
    $('#prNote', el).innerHTML = `${noteName(t.midi, { flats })}<sub>${Math.floor(t.midi / 12) - 1}</sub>`;
    const f = fingering(t.midi);
    if (f) {
      const sName = stringName(stringById(f.string));
      $('#prFinger', el).textContent = f.finger === null ? `Cuerda ${sName} · ${f.pos}ª posición` : f.finger === 0 ? `Cuerda ${sName} al aire` : `Cuerda ${sName} · dedo ${f.finger}`;
      $('#prBoard', el).innerHTML = f.semi <= 14 ? boardSVG([{ string: f.string, semi: f.semi, label: f.finger ?? '' }], { highlight: true, flats }) : '';
    } else $('#prFinger', el).textContent = '';
    hold = 0; centsAcc = []; noteStart = performance.now();
    setNeedle(null);
  }

  function setNeedle(cents, heard = '') {
    const needle = $('#gNeedle', el), arc = $('.gauge', el);
    const tol = diff().tol;
    if (cents === null) {
      needle.style.transform = 'rotate(0deg)'; needle.classList.add('idle');
      arc.classList.remove('ok');
      $('#prCents', el).textContent = ''; if (heard !== null) $('#prHeard', el).textContent = heard || (analyser ? 'Escuchando…' : 'Toca para empezar');
      return;
    }
    needle.classList.remove('idle');
    const c = Math.max(-50, Math.min(50, cents));
    needle.style.transform = `rotate(${c * 1.2}deg)`;
    arc.classList.toggle('ok', Math.abs(cents) <= tol);
    $('#prHeard', el).textContent = heard;
    $('#prCents', el).textContent = Math.abs(cents) > 600 ? 'otra octava' : `${cents > 0 ? '+' : ''}${Math.round(cents)} ¢ ${Math.abs(cents) <= tol ? 'afinado' : cents > 0 ? '· alto' : '· bajo'}`;
  }

  function loop(ts) {
    raf = requestAnimationFrame(loop);
    const dt = last ? Math.min(100, ts - last) : 16; last = ts;
    if (!analyser || i >= targets.length) return;
    const r = readPitch(analyser);
    const valid = r.freq > 0 && r.clarity > 0.82 && r.rms > 0.01;
    const f = smooth(valid ? r.freq : 0);
    const t = targets[i];
    const a4 = settings().a4;

    if (needRelease) {
      const prevF = midiToFreq(prevMidi, a4);
      if (!f || Math.abs(1200 * Math.log2(f / prevF)) > 80 || r.rms < releaseRms) needRelease = false;
      else { setNeedle(null, '…'); return; }
    }
    if (!f) { hold = Math.max(0, hold - dt * 2); drawHold(); setNeedle(null, null); return; }

    const tf = midiToFreq(t.midi, a4);
    const cents = 1200 * Math.log2(f / tf);
    const heardMidi = 69 + 12 * Math.log2(f / a4);
    setNeedle(cents, `Oigo ${noteName(heardMidi, { flats })}${Math.floor(Math.round(heardMidi) / 12) - 1}`);
    if (Math.abs(cents) <= diff().tol) {
      hold += dt; centsAcc.push(Math.abs(cents)); peakRms = Math.max(peakRms, r.rms);
    } else hold = Math.max(0, hold - dt * 1.5);
    drawHold();
    if (hold >= diff().hold) success();
  }

  function drawHold() { $('#prHold', el).style.width = `${Math.min(100, (hold / diff().hold) * 100)}%`; }

  function success() {
    const t = targets[i];
    const avg = centsAcc.reduce((a, b) => a + b, 0) / (centsAcc.length || 1);
    results.push({ midi: t.midi, ms: performance.now() - noteStart, cents: avg });
    highlight(t.elements, false, 'abc-target');
    highlight(t.elements, true, 'abc-ok');
    prevMidi = t.midi; needRelease = true; releaseRms = peakRms * 0.55; peakRms = 0;
    i++;
    if (i >= targets.length) finish(); else showTarget();
  }

  function finish() {
    stop();
    const total = results.reduce((a, r) => a + r.ms, 0);
    const avgC = results.reduce((a, r) => a + r.cents, 0) / (results.length || 1);
    const quick = results.filter(r => r.ms < 2500).length;
    const score = Math.round((quick / (results.length || 1)) * 70 + Math.max(0, 30 - avgC));
    const worst = [...results].sort((a, b) => b.ms - a.ms).slice(0, 3).filter(r => r.ms > 2500);
    const st = store().stats[ex.id] || { best: 0 };
    store().stats[ex.id] = { best: Math.max(st.best || 0, score), last: score, date: today() };
    save();
    const box = $('#prResult', el);
    box.hidden = false;
    box.innerHTML = `<h3>¡Terminaste!</h3>
      <div class="res-grid"><div><b>${score}%</b><small>puntuación</small></div><div><b>${Math.round(total / 1000)} s</b><small>tiempo</small></div><div><b>${avgC.toFixed(1)} ¢</b><small>desviación media</small></div></div>
      ${worst.length ? `<p>Las notas que más te costaron: ${worst.map(w => `<b>${noteName(w.midi, { flats })}${Math.floor(w.midi / 12) - 1}</b>`).join(', ')}. Practícalas despacio.</p>` : '<p>Encontraste todas las notas rápido. Prueba subir la exigencia.</p>'}
      <button class="btn" id="prAgain">Repetir</button>`;
    $('#prAgain', el).onclick = restart;
    box.scrollIntoView({ behavior: 'smooth' });
  }

  async function start() {
    try {
      audioCtx();
      analyser = await startMic();
      timer.start();
      $('#prStart', el).innerHTML = `${ICONS.stop} Pausar`;
      $('#prStart', el).classList.add('on');
      setNeedle(null, 'Escuchando…');
    } catch (e) { toast(micErrorMessage(e)); }
  }
  function stop() {
    if (analyser) { stopMic(); analyser = null; }
    timer.stop();
    const b = $('#prStart', el);
    if (b) { b.innerHTML = `${ICONS.mic} ${i >= targets.length ? 'Empezar' : 'Continuar'}`; b.classList.remove('on'); }
  }
  function restart() {
    $$('.abc-ok', el).forEach(e => e.classList.remove('abc-ok'));
    $('#prResult', el).hidden = true;
    i = 0; results = []; needRelease = false;
    showTarget(); start();
  }

  $('#prStart', el).onclick = () => {
    if (analyser) stop();
    else if (i >= targets.length) restart();
    else start();
  };
  $('#prListen', el).onclick = () => {
    if (i < targets.length) { const c = audioCtx(); playNote(midiToFreq(targets[i].midi, settings().a4), c.currentTime + 0.02, 1.1); }
  };
  $('#prSkip', el).onclick = () => {
    if (i >= targets.length) return;
    results.push({ midi: targets[i].midi, ms: 9999, cents: 25 });
    highlight(targets[i].elements, false, 'abc-target');
    prevMidi = targets[i].midi; needRelease = false;
    i++; if (i >= targets.length) finish(); else showTarget();
  };
  $('#prDiff', el).onchange = (e) => setSetting('level', e.target.value);
  const pa = $('#prPlayAll', el);
  pa.onclick = () => {
    if (player.playing) { player.stop(); return; }
    pa.innerHTML = `${ICONS.stop} Detener`;
    player.play(ex.tempo || 80, { end: () => { pa.innerHTML = `${ICONS.play} Escuchar todo`; } });
  };

  if (!targets.length) {
    $('.pr', el).innerHTML = '<p class="intro">Este ejercicio tiene notas dobles; practícalo con el afinador.</p>';
    return () => {};
  }
  showTarget();
  raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); stop(); player.stop(); };
}

export function gaugeSVG() {
  let ticks = '';
  for (let c = -50; c <= 50; c += 10) {
    const a = (c * 1.2 - 90) * Math.PI / 180;
    const r1 = c % 50 === 0 ? 70 : 76, r2 = 84;
    ticks += `<line x1="${100 + r1 * Math.cos(a)}" y1="${100 + r1 * Math.sin(a)}" x2="${100 + r2 * Math.cos(a)}" y2="${100 + r2 * Math.sin(a)}"/>`;
  }
  return `<svg viewBox="0 0 200 116" class="gauge">
    <path d="M${100 - 84 * Math.sin(60 * Math.PI / 180)} ${100 - 84 * Math.cos(60 * Math.PI / 180)} A84 84 0 0 1 ${100 + 84 * Math.sin(60 * Math.PI / 180)} ${100 - 84 * Math.cos(60 * Math.PI / 180)}" class="g-arc"/>
    <path d="M${100 - 84 * Math.sin(6 * Math.PI / 180)} ${100 - 84 * Math.cos(6 * Math.PI / 180)} A84 84 0 0 1 ${100 + 84 * Math.sin(6 * Math.PI / 180)} ${100 - 84 * Math.cos(6 * Math.PI / 180)}" class="g-ok"/>
    <g class="g-ticks">${ticks}</g>
    <text x="22" y="112" class="g-lab">♭</text><text x="178" y="112" class="g-lab">♯</text>
    <g id="gNeedle" class="g-needle idle"><line x1="100" y1="100" x2="100" y2="26"/><circle cx="100" cy="100" r="6"/></g>
  </svg>`;
}
