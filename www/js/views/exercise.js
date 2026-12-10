// Un ejercicio suelto: se abre y empieza solo. Dos modos: a tu ritmo o con tempo y piano.
import { EXERCISES } from '../content.js';
import { practiceTimer, settings, setSetting } from '../store.js';
import { esc, ICONS, $, $$, micErrorMessage } from '../ui.js';
import { exerciseUI, runExercise, runTempo, starsHTML } from '../engine.js';
import { playBlob, stopPlayback } from '../recorder.js';

const SPEEDS = [0.6, 0.7, 0.8, 0.9, 1];

export function renderExercise(el, exId) {
  const ex = EXERCISES[exId];
  if (!ex) { location.hash = '#/repertorio'; return; }
  const timer = practiceTimer('Práctica con micrófono');
  let run = null;
  let mode = settings().exMode === 'tempo' ? 'tempo' : 'libre';
  let speed = settings().exSpeed || 0.8;
  let piano = settings().exPiano !== false;

  function mount() {
    if (run) run.destroy();
    stopPlayback();
    el.innerHTML = `
      <section class="focus">
        <div class="focus-top"><button class="icon-btn" id="exClose" aria-label="Cerrar">${ICONS.close}</button><span class="ttl">${esc(ex.title)}</span><span class="spacer"></span></div>
        <div class="mode-row">
          <div class="seg glass mini" id="exMode"><button data-m="libre" class="${mode === 'libre' ? 'on' : ''}">A tu ritmo</button><button data-m="tempo" class="${mode === 'tempo' ? 'on' : ''}">Con tempo</button></div>
          ${mode === 'tempo' ? `<button class="chip-toggle on" id="exSpeed">${ICONS.tempo} ${Math.round(speed * 100)}%</button><button class="chip-toggle ${piano ? 'on' : ''}" id="exPiano">${ICONS.piano}</button>` : ''}
        </div>
        <div class="steps"><i class="cur" id="exBar"></i></div>
        <div class="focus-body" id="exBody">${exerciseUI()}</div>
      </section>`;
    $('#exClose', el).onclick = () => history.length > 1 ? history.back() : (location.hash = '#/repertorio');
    $$('#exMode button', el).forEach(b => b.onclick = () => { mode = b.dataset.m; setSetting('exMode', mode); mount(); });
    const sp = $('#exSpeed', el);
    if (sp) sp.onclick = () => { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; setSetting('exSpeed', speed); mount(); };
    const pn = $('#exPiano', el);
    if (pn) pn.onclick = () => { piano = !piano; setSetting('exPiano', piano); mount(); };
    const handlers = {
      onProgress: (f) => $('#exBar', el)?.style.setProperty('--p', `${f * 100}%`),
      onMicError: (e) => { $('#exBody', el).insertAdjacentHTML('beforeend', `<p class="mic-help">${micErrorMessage(e)}</p><button class="btn" id="exRetry">${ICONS.mic} Permitir micrófono</button>`); $('#exRetry', el).onclick = () => mount(); },
      onDone: (r) => { timer.stop(); showResult(r); },
    };
    run = mode === 'tempo' ? runTempo($('#exBody', el), ex, { ...handlers, tempoPct: speed, piano }) : runExercise($('#exBody', el), ex, handlers);
    timer.start();
    run.start();
  }

  function showResult(r) {
    run.destroy();
    $('#exBody', el).innerHTML = `
      <div class="interlude">
        ${starsHTML(r.stars)}
        <h2>${r.stars === 3 ? '¡Excelente!' : r.stars === 2 ? '¡Muy bien!' : 'Buen intento'}</h2>
        <div class="res-grid">
          <div class="glass"><b>${r.score}%</b><small>${r.mode === 'tempo' ? 'a tiempo' : 'puntuación'}</small></div>
          <div class="glass"><b>${r.mode === 'tempo' ? `${r.hits}/${r.notes}` : `${r.secs}s`}</b><small>${r.mode === 'tempo' ? 'notas' : 'tiempo'}</small></div>
          <div class="glass"><b>${r.avgCents.toFixed(0)}¢</b><small>desviación</small></div>
        </div>
        ${r.worst.length ? `<p>Repasa despacio: ${r.worst.join(', ')}</p>` : '<p>Todas las notas en su lugar.</p>'}
        ${r.blob ? `<button class="btn ghost wide" id="exListen">${ICONS.headphones} Escúchate</button>` : ''}
        <div class="focus-foot"><button class="btn ghost" id="exAgain">${ICONS.replay} Repetir</button>${r.mode === 'libre' && r.stars >= 2 ? `<button class="btn ghost" id="exTempo">${ICONS.tempo} Con tempo</button>` : ''}<button class="btn" id="exOk">Listo</button></div>
      </div>`;
    $('#exAgain', el).onclick = mount;
    $('#exOk', el).onclick = () => { stopPlayback(); history.length > 1 ? history.back() : (location.hash = '#/'); };
    const tb = $('#exTempo', el);
    if (tb) tb.onclick = () => { mode = 'tempo'; setSetting('exMode', mode); mount(); };
    const lb = $('#exListen', el);
    if (lb) lb.onclick = () => {
      if (lb.classList.contains('on')) { stopPlayback(); return; }
      lb.classList.add('on'); lb.innerHTML = `${ICONS.stop} Detener`;
      playBlob(r.blob, () => { lb.classList.remove('on'); lb.innerHTML = `${ICONS.headphones} Escúchate`; });
    };
  }

  mount();
  return () => { if (run) run.destroy(); stopPlayback(); timer.stop(); };
}
