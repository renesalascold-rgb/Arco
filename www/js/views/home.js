import { LESSONS, EXERCISES } from '../content.js';
import { store, settings, today, streak } from '../store.js';
import { ICONS, esc } from '../ui.js';
import { PIECES } from './repertoire.js';
import { streakChip, checkMilestone, celebrate, practicedToday } from '../streaks.js';

export function renderHome(el) {
  const s = store();
  const mins = Math.round((s.log[today()] || 0) / 60);
  const met = mins >= settings().goal;
  const done = s.done;
  const next = LESSONS.find(l => !done[l.id]) || LESSONS[LESSONS.length - 1];
  const nextIdx = LESSONS.indexOf(next) + 1;

  el.innerHTML = `
    <section class="home">
      <div class="brand"><h1>ARCO</h1><div class="brand-row"><p><i class="${met ? 'met' : ''}"></i>${mins} min hoy</p>${streakChip()}</div></div>
      <div class="stage">
        <svg class="rings" viewBox="0 0 400 400" aria-hidden="true">
          <circle cx="200" cy="200" r="196" class="r2"/><circle cx="200" cy="200" r="160"/><circle cx="200" cy="200" r="122" class="r2"/>
          <circle cx="200" cy="200" r="190" class="wave"/><circle cx="200" cy="200" r="190" class="wave w2"/><circle cx="200" cy="200" r="190" class="wave w3"/>
        </svg>
        <img class="violin" src="img/violin.webp" alt="Violín">
        <a class="orb glass o1" href="#/afinador">${ICONS.fork}<b>Afinador</b><small>${settings().a4} Hz</small></a>
        <a class="orb glass warm o2" href="#/leccion/${next.id}">${ICONS.book}<b>Lecciones</b><small>Cap. ${nextIdx}</small></a>
        <a class="orb glass o3" href="#/metronomo">${ICONS.metronome}<b>Práctica</b><small>${s.bpm || 80} BPM</small></a>
        <a class="orb glass o4" href="#/repertorio">${ICONS.music}<b>Repertorio</b><small>${PIECES.length} piezas</small></a>
      </div>
      <a class="start glass" href="#/sesion">${ICONS.play.replace('fill="currentColor" stroke="none"', '')}Iniciar práctica</a>
      <p class="home-next">${!practicedToday() && streak() > 0 ? `Practica hoy para no perder tu racha de ${streak()} días` : `Sigue: ${esc(next.title)}`}</p>
    </section>`;
  const m = checkMilestone();
  if (m) setTimeout(() => celebrate(m), 900);
}
