// Registro de práctica, progreso y ajustes
import { LEVELS, LESSONS } from '../content.js';
import { store, settings, streak, today, addPractice } from '../store.js';
import { esc, ICONS, $, $$, toast, fmtTime } from '../ui.js';
import { weekStrip, monthHeat, practicedToday, MILESTONES } from '../streaks.js';
import { listRecordings, deleteRecording, playBlob, stopPlayback } from '../recorder.js';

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
      <div class="today glass">
        <div class="ring big" style="--p:${pct}"><span><b>${Math.round(todaySecs / 60)}</b><small>de ${goal} min</small></span></div>
        <div class="today-side">
          <p class="eyebrow" style="margin:0 0 6px">Hoy</p>
          <p>Total: <b>${fmtTime(total)}</b></p>
          <p>Lecciones: <b>${doneN}/${LESSONS.length}</b></p>
        </div>
      </div>
      <h3 class="sec">${ICONS.flame} Racha</h3>
      <div class="streak-card glass">
        <div class="sc-top">
          <div class="sc-big ${practicedToday() ? 'lit' : ''}">${ICONS.flame}<b>${streak()}</b></div>
          <div class="sc-txt"><b>${streak() === 1 ? '1 día seguido' : `${streak()} días seguidos`}</b>
            <small>${practicedToday() ? 'Hoy ya cuenta. ¡Bien!' : streak() ? 'Practica 2 minutos hoy para mantenerla' : 'Practica 2 minutos para empezar una racha'}</small>
            <small>Mejor racha: <b>${Math.max(s.bestStreak || 0, streak())} días</b> · Próxima meta: <b>${MILESTONES.find(m => m > streak()) || '∞'} días</b></small></div>
        </div>
        ${weekStrip()}
      </div>
      <div class="glass heat-card">${monthHeat(goal)}<div class="heat-leg"><span>Menos</span><i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i><span>Más</span></div></div>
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
      <h3 class="sec">${ICONS.headphones} Mis grabaciones</h3>
      <p class="intro small">Cada ejercicio se graba solo mientras tocas. Aquí quedan las últimas 15.</p>
      <ul class="rec-list" id="pgRecs"><li class="glass"><span class="lt"><small>Cargando…</small></span></li></ul>
    </section>

    <section>
      <h3 class="sec">Sesiones recientes</h3>
      <ul class="sessions">${s.sessions.slice(-12).reverse().map(x => `<li><span>${esc(x.what)}</span><small>${esc(x.date)}</small><b>${fmtTime(x.secs)}</b></li>`).join('') || '<li class="empty">Aún no hay sesiones. ¡Empieza hoy!</li>'}</ul>
    </section>

`;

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
  // grabaciones
  const recEl = $('#pgRecs', el);
  const drawRecs = () => listRecordings().then(recs => {
    if (!recEl.isConnected) return;
    if (!recs.length) { recEl.innerHTML = '<li class="glass"><span class="lt"><small>Aún no hay grabaciones. Toca un ejercicio o una pieza y escúchate al terminar.</small></span></li>'; return; }
    const fmt = (d) => new Date(d).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    recEl.innerHTML = recs.map(r => `<li class="glass" data-id="${r.id}"><button class="btn-round play" aria-label="Escuchar">${ICONS.play}</button><span class="lt"><b>${esc(r.title || 'Grabación')}</b><small>${fmt(r.date)} · ${esc(r.mode || '')}${r.score !== undefined ? ` · ${r.score}%` : ''}</small></span><button class="icon-btn sm del" aria-label="Borrar">${ICONS.trash}</button></li>`).join('');
    recEl.querySelectorAll('li[data-id]').forEach(li => {
      const r = recs.find(x => String(x.id) === li.dataset.id);
      const pb = li.querySelector('.play');
      pb.onclick = () => {
        if (pb.classList.contains('on')) { stopPlayback(); return; }
        recEl.querySelectorAll('.play.on').forEach(b => b.click());
        pb.classList.add('on'); pb.innerHTML = ICONS.stop;
        playBlob(r.blob, () => { pb.classList.remove('on'); pb.innerHTML = ICONS.play; });
      };
      li.querySelector('.del').onclick = async () => { await deleteRecording(r.id); drawRecs(); };
    });
  }).catch(() => { recEl.innerHTML = '<li class="glass"><span class="lt"><small>Las grabaciones no están disponibles en este navegador.</small></span></li>'; });
  drawRecs();
  return () => { clearInterval(tick); stopPlayback(); };
}
