// Rachas de práctica: hitos, celebración y calendario
import { store, save, streak, today, STREAK_SECS } from './store.js';
import { ICONS } from './ui.js';
import { chime } from './audio.js';

export const MILESTONES = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365];

export function practicedToday() { return (store().log[today()] || 0) >= STREAK_SECS; }

/** Devuelve el hito alcanzado que aún no se ha celebrado (o null) */
export function checkMilestone() {
  const n = streak();
  const s = store();
  s.celebrated = s.celebrated || [];
  const m = [...MILESTONES].reverse().find(x => n >= x);
  if (m && !s.celebrated.includes(m)) return m;
  return null;
}

const MSG = {
  3: 'Tres días seguidos. Así empieza un hábito.',
  7: 'Una semana completa. Tus dedos ya lo notan.',
  14: 'Dos semanas. La constancia es tu mejor maestra.',
  21: 'Tres semanas: dicen que ya es un hábito.',
  30: 'Un mes entero tocando. ¡Qué disciplina!',
  50: 'Cincuenta días. Pocos llegan hasta aquí.',
  75: 'Setenta y cinco días. Tu violín te lo agradece.',
  100: 'Cien días. Esto ya es parte de ti.',
  150: 'Ciento cincuenta días de música.',
  200: 'Doscientos días. Admirable.',
  365: 'Un año completo. Eres violinista.',
};

export function celebrate(m) {
  const s = store();
  s.celebrated = [...new Set([...(s.celebrated || []), m])]; save();
  try { chime(); } catch (e) {}
  const ov = document.createElement('div');
  ov.className = 'celebrate';
  ov.innerHTML = `
    <div class="cel-card glass">
      <div class="cel-flame">${ICONS.flame}<span class="spark s1"></span><span class="spark s2"></span><span class="spark s3"></span><span class="spark s4"></span></div>
      <b class="cel-num">${m}</b>
      <span class="kicker">días seguidos</span>
      <p>${MSG[m] || '¡Sigue así!'}</p>
      <button class="btn">Seguir</button>
    </div>`;
  document.body.appendChild(ov);
  const close = () => { ov.classList.add('out'); setTimeout(() => ov.remove(), 300); };
  ov.querySelector('button').onclick = close;
  ov.onclick = (e) => { if (e.target === ov) close(); };
}

/** Chip de racha para el inicio */
export function streakChip() {
  const n = streak();
  const done = practicedToday();
  const risk = n > 0 && !done;
  return `<a class="streak-chip ${done ? 'lit' : ''} ${risk ? 'risk' : ''}" href="#/progreso">${ICONS.flame}<b>${n}</b><span>${n === 1 ? 'día' : 'días'}</span></a>`;
}

/** Tira de la semana (L a D) con los días practicados */
export function weekStrip() {
  const DOW = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  const d = new Date();
  const out = [];
  for (let k = 6; k >= 0; k--) {
    const x = new Date(d); x.setDate(d.getDate() - k);
    const secs = store().log[today(x)] || 0;
    out.push(`<div class="wd ${secs >= STREAK_SECS ? 'on' : ''} ${k === 0 ? 'today' : ''}"><i>${secs >= STREAK_SECS ? ICONS.flame : ''}</i><small>${DOW[x.getDay()]}</small></div>`);
  }
  return `<div class="week">${out.join('')}</div>`;
}

/** Calendario de las últimas 5 semanas (mapa de calor) */
export function monthHeat(goalMin) {
  const cells = [];
  const d = new Date();
  const start = new Date(d); start.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 28);
  for (let k = 0; k < 35; k++) {
    const x = new Date(start); x.setDate(start.getDate() + k);
    if (x > d) { cells.push('<i class="fut"></i>'); continue; }
    const m = (store().log[today(x)] || 0) / 60;
    const lvl = m <= 0 ? 0 : m < 2 ? 1 : m < goalMin / 2 ? 2 : m < goalMin ? 3 : 4;
    cells.push(`<i class="h${lvl}" title="${today(x)}: ${Math.round(m)} min"></i>`);
  }
  return `<div class="heat-head"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span></div><div class="heat">${cells.join('')}</div>`;
}
