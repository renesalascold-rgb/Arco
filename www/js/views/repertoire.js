import { LEVELS, EXERCISES, EXTRA_EXERCISES } from '../content.js';
import { store } from '../store.js';
import { esc, ICONS, $, $$ } from '../ui.js';

const PIECE_INFO = {
  'Estrellita': 'Tradicional francesa · La mayor',
  'Martinillo': 'Tradicional francesa · Re mayor',
  'Himno a la alegría': 'L. van Beethoven · Re mayor',
  'Hänschen klein': 'Tradicional alemana · La mayor',
  'Minueto en Sol — parte A': 'C. Petzold · Sol mayor',
  'Minueto en Sol — parte B': 'C. Petzold · Sol mayor',
  'Melodía en 6/8': 'Estudio en compás compuesto',
  'Cielito lindo': 'Quirino Mendoza y Cortés · ranchera valseada',
  'La cucaracha': 'Tradicional mexicana · corrido',
  'Sobre las olas — parte A': 'Juventino Rosas · vals (1888)',
  'Sobre las olas — parte B': 'Juventino Rosas · vals (1888)',
};
export const PIECES = Object.values(EXERCISES).filter(e => e.lesson && PIECE_INFO[e.title]);

let tab = 'piezas';

export function renderRepertoire(el) {
  const stats = store().stats;
  const pill = (id) => stats[id] ? `<span class="score-pill">${stats[id].best}%</span>` : '';
  const pieces = `<ol class="piece-list">${PIECES.map(p => `<li><a class="glass" href="#/practicar/ex/${p.id}">
      <span class="ic">${ICONS.music}</span><span class="lt"><b>${esc(p.title)}</b><small>${esc(PIECE_INFO[p.title])}</small></span>${pill(p.id)}${ICONS.next}</a></li>`).join('')}</ol>`;
  const groups = {};
  for (const e of EXTRA_EXERCISES) (groups[e.group] ||= []).push(e);
  const lessonEx = Object.values(EXERCISES).filter(e => e.lesson && !e.nopractice && !PIECE_INFO[e.title]);
  const item = (e) => `<li><a class="glass" href="#/practicar/ex/${e.id}"><span class="lt"><b>${esc(e.title)}</b><small>${esc(e.lesson ? e.lesson.title : e.group)}</small></span>${pill(e.id)}${ICONS.next}</a></li>`;
  const exercises = Object.entries(groups).map(([g, list]) => `<h3 class="sec">${esc(g)}</h3><ol class="ex-list">${list.map(item).join('')}</ol>`).join('') +
    LEVELS.map(lv => { const l = lessonEx.filter(e => e.lesson.level === lv.id); return l.length ? `<h3 class="sec">${esc(lv.name)}</h3><ol class="ex-list">${l.map(item).join('')}</ol>` : ''; }).join('');

  el.innerHTML = `
    <header class="bar-top"><a href="#/" class="icon-btn" aria-label="Volver">${ICONS.back}</a><span>Repertorio</span></header>
    <div class="seg glass" id="rpTabs">
      <button data-t="piezas" class="${tab === 'piezas' ? 'on' : ''}">Piezas</button>
      <button data-t="ejercicios" class="${tab === 'ejercicios' ? 'on' : ''}">Ejercicios</button>
      <button data-t="lectura">Lectura</button>
    </div>
    <p class="intro small">Toca una pieza: el micrófono se activa solo y la partitura avanza contigo.</p>
    <div id="rpBody" class="fade-in">${tab === 'piezas' ? pieces : exercises}</div>`;
  $$('#rpTabs button', el).forEach(b => b.onclick = () => {
    if (b.dataset.t === 'lectura') { location.hash = '#/lectura'; return; }
    tab = b.dataset.t; renderRepertoire(el);
  });
}
