// Biblioteca: un libro por nivel y el índice de cada libro
import { LEVELS, LESSONS } from '../content.js';
import { store } from '../store.js';
import { esc, ICONS } from '../ui.js';
import { coverSVG } from '../covers.js';

export function renderLibrary(el) {
  const done = store().done;
  el.innerHTML = `
    <header class="top"><div><p class="eyebrow">Curso completo</p><h1>Biblioteca</h1></div></header>
    <p class="intro">Seis libros, del primer día al nivel avanzado. Cada lección es un capítulo con imágenes, partituras que suenan y ejercicios.</p>
    <div class="shelf">
      ${LEVELS.map((lv, i) => {
        const ls = LESSONS.filter(l => l.level === lv.id), d = ls.filter(l => done[l.id]).length;
        return `<a class="book" href="#/nivel/${lv.id}">
          <div class="cover">${coverSVG(i, lv.name)}</div>
          <div class="book-meta"><b>${esc(lv.name)}</b><small>${ls.length} capítulos${d ? ` · ${d} leídos` : ''}</small><div class="mini-bar"><i style="width:${(d / ls.length) * 100}%"></i></div></div>
        </a>`;
      }).join('')}
    </div>`;
}

export function renderLevel(el, levelId) {
  const i = LEVELS.findIndex(l => l.id === levelId);
  if (i < 0) { location.hash = '#/biblioteca'; return; }
  const lv = LEVELS[i];
  const done = store().done;
  const ls = LESSONS.filter(l => l.level === lv.id);
  el.innerHTML = `
    <header class="bar-top"><a href="#/biblioteca" class="icon-btn" aria-label="Volver">${ICONS.back}</a><span>Libro ${i + 1}</span></header>
    <div class="toc-hero fade-in">
      <div class="cover">${coverSVG(i, lv.name)}</div>
      <div><p class="eyebrow">Libro ${['I', 'II', 'III', 'IV', 'V', 'VI'][i]}</p><h1>${esc(lv.name)}</h1><p>${esc(lv.desc)}</p></div>
    </div>
    <ol class="toc">
      ${ls.map((l, k) => `<li><a href="#/leccion/${l.id}"><span class="n">${k + 1}</span><span class="t"><b>${esc(l.title)}</b><small>${esc(l.summary)}</small></span><span class="st ${done[l.id] ? 'done' : ''}">${done[l.id] ? 'Leído' : `${l.minutes} min`}</span></a></li>`).join('')}
    </ol>`;
}
