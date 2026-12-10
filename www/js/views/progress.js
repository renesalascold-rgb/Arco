// Registro de práctica, progreso y ajustes
import { LEVELS, LESSONS } from '../content.js';
import { store, settings, setSetting, streak, today, addPractice, resetAll, save } from '../store.js';
import { esc, ICONS, $, $$, toast, fmtTime } from '../ui.js';
import { DIFFICULTY } from './practice.js';

const CATS = ['Escalas', 'Técnica de arco', 'Repertorio', 'Estudios', 'Lectura', 'Clase con maestro', 'Práctica libre'];
let manual = null; // { start, what } — sobrevive al cambiar de pantalla

export function renderProgress(el) {
  const s = store();
  const goal = settings().goal;
  const todaySecs = s.log[today()] || 0;
  const pct = Math.min(100, (todaySecs / 60 / goal) * 100);
  const total = Object.values(s.log).reduce((a, b) => a + b, 0);
  const days = [];
  for (let k = 13; k >= 0; k--) { const d = new Date(); d.setDate(d.getDate() - k); days.push({ d, secs: s.log[today(d)] || 0 }); }
  const maxMin = Math.max(goal, ...days.map(x => x.secs / 60));
  const DOW = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  const doneN = LESSONS.filter(l => s.done[l.id]).length;

  el.innerHTML = `
    <header class="top"><div><p class="eyebrow">Tu registro</p><h1>Progreso</h1></div></header>
    <section class="stats">
      <div class="today">
        <div class="ring big" style="--p:${pct}"><span><b>${Math.round(todaySecs / 60)}</b><small>de ${goal} min</small></span></div>
        <div class="today-side">
          <div class="streak">${ICONS.flame}<b>${streak()}</b><span>${streak() === 1 ? 'día seguido' : 'días seguidos'}</span></div>
          <p>Total: <b>${fmtTime(total)}</b></p>
          <p>Lecciones: <b>${doneN}/${LESSONS.length}</b></p>
        </div>
      </div>
      <div class="chart">
        <h3 class="sec">Últimos 14 días</h3>
        <svg viewBox="0 0 340 150" class="bars">
          <line x1="0" x2="340" y1="${120 - (goal / maxMin) * 100}" y2="${120 - (goal / maxMin) * 100}" class="goal-line"/>
          ${days.map((x, i) => {
            const h = (x.secs / 60 / maxMin) * 100;
            return `<rect x="${i * 24 + 4}" y="${120 - h}" width="16" height="${Math.max(h, 1.5)}" rx="3" class="${x.secs / 60 >= goal ? 'met' : ''}"/>
              <text x="${i * 24 + 12}" y="138">${DOW[x.d.getDay()]}</text>`;
          }).join('')}
        </svg>
      </div>
    </section>

    <section class="manual">
      <h3 class="sec">Registrar práctica</h3>
      <p class="intro small">El tiempo con el afinador, el metrónomo y la práctica con micrófono se registra solo. Si practicas sin la app, usa el cronómetro o agrégalo a mano.</p>
      <select id="pgCat">${CATS.map(c => `<option>${c}</option>`).join('')}</select>
      <div class="timer-row"><b id="pgClock">00:00</b><button class="btn" id="pgTimer">${manual ? 'Terminar' : 'Iniciar cronómetro'}</button></div>
      <div class="add-row"><input type="number" id="pgMin" min="1" max="600" placeholder="min"><button class="btn ghost" id="pgAdd">Agregar minutos</button></div>
    </section>

    <section>
      <h3 class="sec">Curso por nivel</h3>
      ${LEVELS.map(lv => {
        const ls = LESSONS.filter(l => l.level === lv.id), d = ls.filter(l => s.done[l.id]).length;
        return `<div class="lv-row"><span>${esc(lv.name)}</span><div class="bar"><i style="width:${(d / ls.length) * 100}%"></i></div><small>${d}/${ls.length}</small></div>`;
      }).join('')}
    </section>

    <section>
      <h3 class="sec">Sesiones recientes</h3>
      <ul class="sessions">${s.sessions.slice(-12).reverse().map(x => `<li><span>${esc(x.what)}</span><small>${esc(x.date)}</small><b>${fmtTime(x.secs)}</b></li>`).join('') || '<li class="empty">Aún no hay sesiones. ¡Empieza hoy!</li>'}</ul>
    </section>

    <section class="settings">
      <h3 class="sec">${ICONS.gear} Ajustes</h3>
      <label class="field"><span>Nombres de notas</span><select id="stNames"><option value="es">Do, Re, Mi…</option><option value="en">C, D, E…</option></select></label>
      <label class="field"><span>Meta diaria</span><select id="stGoal">${[10, 15, 20, 30, 45, 60, 90, 120].map(m => `<option value="${m}">${m} minutos</option>`).join('')}</select></label>
      <label class="field"><span>Exigencia de afinación</span><select id="stLevel">${Object.entries(DIFFICULTY).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select></label>
      <label class="field"><span>La de referencia</span><select id="stA4">${[436, 438, 439, 440, 441, 442, 443, 444, 445].map(v => `<option value="${v}">${v} Hz</option>`).join('')}</select></label>
      <button class="btn ghost danger" id="stReset">Borrar todo mi progreso</button>
      <p class="foot">Arco · versión 1.0 · tus datos se guardan solo en este teléfono.</p>
    </section>`;

  $('#stNames', el).value = settings().names;
  $('#stGoal', el).value = settings().goal;
  $('#stLevel', el).value = settings().level;
  $('#stA4', el).value = settings().a4;
  $('#stNames', el).onchange = (e) => setSetting('names', e.target.value);
  $('#stGoal', el).onchange = (e) => { setSetting('goal', +e.target.value); renderProgress(el); };
  $('#stLevel', el).onchange = (e) => setSetting('level', e.target.value);
  $('#stA4', el).onchange = (e) => setSetting('a4', +e.target.value);
  $('#stReset', el).onclick = () => {
    const b = $('#stReset', el);
    if (b.dataset.confirm) { resetAll(); toast('Progreso borrado'); renderProgress(el); }
    else { b.dataset.confirm = '1'; b.textContent = 'Toca otra vez para confirmar'; setTimeout(() => { if (b.isConnected) { delete b.dataset.confirm; b.textContent = 'Borrar todo mi progreso'; } }, 3000); }
  };

  if (manual) $('#pgCat', el).value = manual.what;
  let tick = 0;
  const upd = () => {
    if (!manual) { $('#pgClock', el).textContent = '00:00'; return; }
    const sec = Math.floor((Date.now() - manual.start) / 1000);
    $('#pgClock', el).textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  };
  upd(); tick = setInterval(upd, 1000);
  $('#pgTimer', el).onclick = () => {
    if (manual) {
      const secs = Math.round((Date.now() - manual.start) / 1000);
      addPractice(secs, manual.what); manual = null;
      toast(`Guardado: ${fmtTime(secs)}`); renderProgress(el);
    } else {
      manual = { start: Date.now(), what: $('#pgCat', el).value };
      $('#pgTimer', el).textContent = 'Terminar';
    }
  };
  $('#pgAdd', el).onclick = () => {
    const m = +$('#pgMin', el).value;
    if (!(m > 0)) { toast('Escribe cuántos minutos'); return; }
    addPractice(Math.round(m * 60), $('#pgCat', el).value);
    toast(`Agregados ${m} min`); renderProgress(el);
  };
  return () => clearInterval(tick);
}
