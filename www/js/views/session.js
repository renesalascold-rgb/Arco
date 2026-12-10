// Práctica guiada: un toque y la app arma y corre la sesión del día
import { LEVELS, LESSONS, EXERCISES } from '../content.js';
import { store, practiceTimer, today, streak } from '../store.js';
import { weekStrip } from '../streaks.js';
import { notificationsAvailable, enableReminders } from '../notify.js';
import { esc, ICONS, $, $$, micErrorMessage } from '../ui.js';
import { exerciseUI, runExercise, starsHTML } from '../engine.js';
import { tunerUI, runTuner } from './tuner.js';

const exOf = (lessonId) => Object.values(EXERCISES).filter(e => e.lesson && e.lesson.id === lessonId && !e.nopractice);
const pick = (arr, salt = 0) => arr[(dayNum() + salt) % arr.length];
function dayNum() { const d = today().split('-').map(Number); return d[0] * 372 + d[1] * 31 + d[2]; }

const KIND_TEXT = {
  'Afinación': 'Toca cada cuerda al aire. Cuando las cuatro estén afinadas, seguimos solos.',
  'Calentamiento': 'Arcos largos y parejos. Escucha que cada nota suene limpia.',
  'Escala': 'Despacio y afinado. La app avanza cuando sostienes cada nota.',
  'Técnica': 'El ejercicio de tu lección actual.',
  'Pieza': 'Ahora, música. Disfrútala.',
};

export function buildPlan() {
  const done = store().done;
  const next = LESSONS.find(l => !done[l.id]) || LESSONS[LESSONS.length - 1];
  const li = Math.max(0, LEVELS.findIndex(l => l.id === next.level));
  const steps = [];
  if (Date.now() - (store().tunedAt || 0) > 45 * 60 * 1000) steps.push({ kind: 'Afinación', title: 'Afina tu violín' });

  const warm = li <= 2 ? EXERCISES['x-aire'] : EXERCISES['x-octavas'];
  const scales = li <= 1 ? [exOf('re-mayor')[0], exOf('la-mayor')[0]]
    : li === 2 ? [exOf('do-sol-mayor')[1], exOf('do-sol-mayor')[0]]
    : li === 3 ? [EXERCISES['x-re2'], EXERCISES['x-la2'], exOf('menores')[1]]
    : [exOf('escalas-avanzadas')[0], EXERCISES['x-re2']];
  // técnica: ejercicio de la lección actual (o la más reciente que tenga uno)
  const idx = LESSONS.indexOf(next);
  let tech = null;
  for (let k = idx; k >= 0 && !tech; k--) tech = exOf(LESSONS[k].id)[0] || null;
  if (!tech) tech = exOf('cuerdas-aire')[1];
  const pieces = li <= 1 ? exOf('primeras-canciones') : li === 2 ? [...exOf('primeras-canciones'), exOf('minueto')[0]] : exOf('minueto');

  const add = (kind, ex) => { if (ex && !steps.some(s => s.ex && s.ex.id === ex.id)) steps.push({ kind, ex, title: ex.title }); };
  add('Calentamiento', warm);
  add('Escala', pick(scales.filter(Boolean)));
  add('Técnica', tech);
  add('Pieza', pick(pieces.filter(Boolean), 1));
  return steps;
}

export function renderSession(el) {
  const steps = buildPlan();
  const timer = practiceTimer('Práctica guiada');
  const results = [];
  let cur = -1, runner = null, tuner = null, tmr = 0, cdTimer = 0;

  el.innerHTML = `
    <section class="focus">
      <div class="focus-top"><button class="icon-btn" id="ssClose" aria-label="Terminar">${ICONS.close}</button><span class="ttl">Práctica de hoy</span><span class="spacer"></span></div>
      <div class="steps" id="ssSteps">${steps.map(() => '<i></i>').join('')}</div>
      <div class="focus-body" id="ssBody"></div>
    </section>`;
  const body = $('#ssBody', el);
  $('#ssClose', el).onclick = () => { if (results.length) summary(true); else location.hash = '#/'; };

  function cleanupStep() {
    clearTimeout(tmr); clearInterval(cdTimer);
    if (runner) { runner.destroy(); runner = null; }
    if (tuner) { tuner.destroy(); tuner = null; }
  }
  function setBars(p = 0) {
    $$('#ssSteps i', el).forEach((b, k) => { b.className = k < cur ? 'done' : k === cur ? 'cur' : ''; if (k === cur) b.style.setProperty('--p', `${p * 100}%`); });
  }

  function next() {
    cleanupStep();
    cur++;
    if (cur >= steps.length) return summary(false);
    setBars(0);
    intro(steps[cur]);
  }

  function intro(step) {
    body.innerHTML = `
      <div class="interlude">
        <span class="kicker">${cur + 1} de ${steps.length} · ${esc(step.kind)}</span>
        <h2>${esc(step.title)}</h2>
        <p>${esc(KIND_TEXT[step.kind] || '')}</p>
        <div class="cd"><svg viewBox="0 0 100 100"><circle class="t" cx="50" cy="50" r="46"/><circle class="p" cx="50" cy="50" r="46"/></svg><b>3</b></div>
      </div>`;
    let n = 3;
    const prog = body.querySelector('.cd .p');
    requestAnimationFrame(() => { prog.style.transition = 'stroke-dashoffset 3s linear'; prog.style.strokeDashoffset = '0'; });
    cdTimer = setInterval(() => { n--; const b = body.querySelector('.cd b'); if (b) b.textContent = Math.max(n, 1); if (n <= 0) { clearInterval(cdTimer); play(step); } }, 1000);
    body.querySelector('.interlude').onclick = () => { clearInterval(cdTimer); play(step); };
  }

  function play(step) {
    if (step.kind === 'Afinación') {
      body.innerHTML = tunerUI() + `<button class="link" id="ssTuned">Ya está afinado</button>`;
      tuner = runTuner(body, {
        onAllTuned: () => { tmr = setTimeout(() => { results.push({ kind: step.kind, title: step.title, stars: 3, score: 100, notes: 0 }); next(); }, 1300); },
        onMicError: micError,
      });
      $('#ssTuned', el).onclick = () => { store().tunedAt = Date.now(); next(); };
      return;
    }
    body.innerHTML = exerciseUI();
    runner = runExercise(body, step.ex, {
      onProgress: setBars,
      onMicError: micError,
      onDone: (r) => { results.push({ kind: step.kind, title: step.title, ...r }); result(r); },
    });
    runner.start();
  }

  function micError(e) {
    body.insertAdjacentHTML('afterbegin', `<p class="mic-help">${micErrorMessage(e)}</p><button class="btn" id="ssRetry">${ICONS.mic} Permitir micrófono</button>`);
    $('#ssRetry', el).onclick = () => { $('#ssRetry', el).remove(); (runner || tuner).start(); };
  }

  function result(r) {
    cleanupStep();
    const last = cur === steps.length - 1;
    body.innerHTML = `
      <div class="interlude">
        ${starsHTML(r.stars)}
        <h2>${r.stars === 3 ? '¡Excelente!' : r.stars === 2 ? '¡Muy bien!' : 'Sigue así'}</h2>
        <p>${r.worst.length ? `Repasa: ${r.worst.join(', ')}` : 'Todas las notas a la primera.'}</p>
        <div class="cd"><svg viewBox="0 0 100 100"><circle class="t" cx="50" cy="50" r="46"/><circle class="p" cx="50" cy="50" r="46"/></svg><b>${ICONS.next}</b></div>
        <small class="intro">${last ? 'Terminando…' : `Sigue: ${esc(steps[cur + 1].title)}`}</small>
      </div>`;
    const prog = body.querySelector('.cd .p');
    body.querySelector('.cd b svg').style.cssText = 'width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:2';
    requestAnimationFrame(() => { prog.style.transition = 'stroke-dashoffset 4s linear'; prog.style.strokeDashoffset = '0'; });
    tmr = setTimeout(next, 4000);
    body.querySelector('.interlude').onclick = () => { clearTimeout(tmr); next(); };
  }

  function summary(early) {
    cleanupStep();
    timer.stop();
    const exs = results.filter(r => r.notes);
    const stars = exs.reduce((a, r) => a + r.stars, 0);
    const notes = exs.reduce((a, r) => a + r.notes, 0);
    const mins = Math.max(1, Math.round(results.reduce((a, r) => a + (r.secs || 0), 0) / 60));
    $$('#ssSteps i', el).forEach((b, k) => b.className = k < results.length ? 'done' : '');
    body.innerHTML = `
      <div class="interlude">
        <span class="kicker">${early ? 'Sesión guardada' : 'Sesión completa'}</span>
        <h2>${early ? 'Buen trabajo' : '¡Práctica terminada!'}</h2>
        <div class="res-grid"><div class="glass"><b>${mins}</b><small>minutos</small></div><div class="glass"><b>${notes}</b><small>notas</small></div><div class="glass"><b>${stars}★</b><small>estrellas</small></div></div>
        <div class="sess-streak glass">${ICONS.flame}<b>${streak()}</b><span>${streak() === 1 ? 'día de racha' : 'días de racha'}</span></div>
        ${weekStrip()}
        ${notificationsAvailable() && !store().reminders.on && !store().reminders.asked ? `<button class="btn ghost wide" id="ssRemind">🔔 Recuérdame mañana a esta hora</button>` : ''}
        <a class="btn wide" href="#/">Listo</a>
      </div>`;
  }

  el.addEventListener('click', async (e) => {
    if (e.target.id !== 'ssRemind') return;
    const d = new Date();
    const ok = await enableReminders(d.getHours(), d.getMinutes());
    e.target.textContent = ok ? '✓ Te aviso mañana' : 'Sin permiso para notificar';
    e.target.disabled = true;
  });
  timer.start();
  next();
  return () => { cleanupStep(); timer.stop(); };
}
