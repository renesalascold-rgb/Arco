// Un ejercicio suelto: se abre, escucha y avanza solo
import { EXERCISES } from '../content.js';
import { practiceTimer } from '../store.js';
import { esc, ICONS, $, micErrorMessage } from '../ui.js';
import { exerciseUI, runExercise, starsHTML } from '../engine.js';

export function renderExercise(el, exId) {
  const ex = EXERCISES[exId];
  if (!ex) { location.hash = '#/repertorio'; return; }
  const timer = practiceTimer('Práctica con micrófono');
  let run = null;

  function mount() {
    el.innerHTML = `
      <section class="focus">
        <div class="focus-top"><button class="icon-btn" id="exClose" aria-label="Cerrar">${ICONS.close}</button><span class="ttl">${esc(ex.title)}</span><span class="spacer"></span></div>
        <div class="steps"><i class="cur" id="exBar"></i></div>
        <div class="focus-body" id="exBody">${exerciseUI()}</div>
      </section>`;
    $('#exClose', el).onclick = () => history.length > 1 ? history.back() : (location.hash = '#/repertorio');
    run = runExercise($('#exBody', el), ex, {
      onProgress: (f) => $('#exBar', el)?.style.setProperty('--p', `${f * 100}%`),
      onMicError: (e) => { $('#exBody', el).insertAdjacentHTML('beforeend', `<p class="mic-help">${micErrorMessage(e)}</p><button class="btn" id="exRetry">${ICONS.mic} Permitir micrófono</button>`); $('#exRetry', el).onclick = () => run.start(); },
      onDone: (r) => { timer.stop(); showResult(r); },
    });
    timer.start();
    run.start();
  }

  function showResult(r) {
    run.destroy();
    $('#exBody', el).innerHTML = `
      <div class="interlude">
        ${starsHTML(r.stars)}
        <h2>${r.stars === 3 ? '¡Excelente!' : r.stars === 2 ? '¡Muy bien!' : 'Buen intento'}</h2>
        <div class="res-grid"><div class="glass"><b>${r.score}%</b><small>puntuación</small></div><div class="glass"><b>${r.secs}s</b><small>tiempo</small></div><div class="glass"><b>${r.avgCents.toFixed(0)}¢</b><small>desviación</small></div></div>
        ${r.worst.length ? `<p>Repasa despacio: ${r.worst.join(', ')}</p>` : '<p>Encontraste todas las notas rápido.</p>'}
        <div class="focus-foot"><button class="btn ghost" id="exAgain">${ICONS.replay} Repetir</button><button class="btn" id="exOk">Listo</button></div>
      </div>`;
    $('#exAgain', el).onclick = mount;
    $('#exOk', el).onclick = () => history.length > 1 ? history.back() : (location.hash = '#/');
  }

  mount();
  return () => { if (run) run.destroy(); timer.stop(); };
}
