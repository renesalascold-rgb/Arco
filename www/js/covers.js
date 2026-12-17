// Portadas de los libros (uno por nivel) e imágenes de capítulo
import { plate } from './illustrations.js';
import { boardSVG } from './fingerboard.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const LEATHER = [
  ['#5a3016', '#2b160a'], // Antes de tocar — nogal
  ['#6b1f1a', '#2e0b09'], // Principiante I — vino
  ['#1f4a3a', '#0b211a'], // Principiante II — verde
  ['#1e2f55', '#0b1328'], // Intermedio — azul
  ['#3a1630', '#170812'], // Avanzado — ciruela
  ['#4a3a14', '#1f1706'], // Musicalidad — ocre
];

const EMBLEMS = [
  // voluta
  `<path d="M60 40 a22 22 0 1 1 -1 0 M60 52 a10 10 0 1 1 -1 0 M60 62 c0 6 5 8 8 4" fill="none" stroke="url(#gold)" stroke-width="3" stroke-linecap="round"/><path d="M52 84 h16 l-3 40 h-10 z" fill="none" stroke="url(#gold)" stroke-width="3"/>`,
  // arco y cuerdas
  `<path d="M28 116 L92 40" stroke="url(#gold)" stroke-width="4" stroke-linecap="round"/><path d="M34 120 L96 46" stroke="url(#gold)" stroke-width="1.6"/><rect x="24" y="108" width="14" height="10" transform="rotate(-50 31 113)" fill="url(#gold)"/><path d="M40 56 v70 M52 56 v70 M64 56 v70 M76 56 v70" stroke="url(#gold)" stroke-width="1" opacity=".6"/>`,
  // notas
  `<path d="M42 110 V58 l40 -10 v52" fill="none" stroke="url(#gold)" stroke-width="3.5"/><ellipse cx="35" cy="110" rx="9" ry="7" fill="url(#gold)" transform="rotate(-20 35 110)"/><ellipse cx="75" cy="100" rx="9" ry="7" fill="url(#gold)" transform="rotate(-20 75 100)"/><path d="M42 68 l40 -10" stroke="url(#gold)" stroke-width="6"/>`,
  // efe
  `<path d="M68 42 C46 48 76 72 60 84 C44 96 74 120 52 126" fill="none" stroke="url(#gold)" stroke-width="5" stroke-linecap="round"/><circle cx="72" cy="42" r="7" fill="url(#gold)"/><circle cx="48" cy="126" r="7" fill="url(#gold)"/><path d="M48 76 l12 -4 M60 98 l12 -4" stroke="url(#gold)" stroke-width="4" stroke-linecap="round"/>`,
  // estrella de quintas
  `<g fill="none" stroke="url(#gold)" stroke-width="2"><circle cx="60" cy="84" r="38"/><circle cx="60" cy="84" r="26" opacity=".6"/><path d="M60 46 L71 74 L98 84 L71 94 L60 122 L49 94 L22 84 L49 74 Z" fill="url(#gold)" fill-opacity=".25"/></g>`,
  // laurel
  `<g fill="none" stroke="url(#gold)" stroke-width="2.4" stroke-linecap="round"><path d="M60 126 C30 116 26 78 40 50"/><path d="M60 126 C90 116 94 78 80 50"/></g><g fill="url(#gold)"><ellipse cx="36" cy="66" rx="5" ry="9" transform="rotate(-30 36 66)"/><ellipse cx="34" cy="86" rx="5" ry="9" transform="rotate(-50 34 86)"/><ellipse cx="42" cy="106" rx="5" ry="9" transform="rotate(-70 42 106)"/><ellipse cx="84" cy="66" rx="5" ry="9" transform="rotate(30 84 66)"/><ellipse cx="86" cy="86" rx="5" ry="9" transform="rotate(50 86 86)"/><ellipse cx="78" cy="106" rx="5" ry="9" transform="rotate(70 78 106)"/></g><circle cx="60" cy="84" r="10" fill="none" stroke="url(#gold)" stroke-width="2"/>`,
];

export function coverSVG(levelIdx, name) {
  const [c1, c2] = LEATHER[levelIdx % LEATHER.length];
  const id = `lv${levelIdx}`;
  const words = name.toUpperCase().split(' ');
  const l1 = words.length > 2 ? words.slice(0, 2).join(' ') : words[0];
  const l2 = words.length > 2 ? words.slice(2).join(' ') : words.slice(1).join(' ');
  return `<svg viewBox="0 0 120 168" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="bg${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
      <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dfa8"/><stop offset=".5" stop-color="#c8964f"/><stop offset="1" stop-color="#f1d08e"/></linearGradient>
      <filter id="grain${id}"><feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="2"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .22 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    </defs>
    <rect width="120" height="168" fill="url(#bg${id})"/>
    <rect width="120" height="168" fill="#000" filter="url(#grain${id})"/>
    <rect x="8" y="8" width="104" height="152" rx="3" fill="none" stroke="url(#gold)" stroke-width=".8" opacity=".8"/>
    <rect x="11" y="11" width="98" height="146" rx="2" fill="none" stroke="url(#gold)" stroke-width=".4" opacity=".6"/>
    <text x="60" y="34" class="cv-num">${ROMAN[levelIdx]}</text>
    <g transform="translate(10.8 10.5) scale(.82)">${EMBLEMS[levelIdx % EMBLEMS.length]}</g>
    <text x="60" y="${l2 ? 135 : 142}" class="cv-title" ${l1.length > 9 ? 'textLength="92" lengthAdjust="spacingAndGlyphs"' : ''}>${l1}</text>
    ${l2 ? `<text x="60" y="149" class="cv-title" ${l2.length > 9 ? 'textLength="92" lengthAdjust="spacingAndGlyphs"' : ''}>${l2}</text>` : ''}
  </svg>`;
}

// Fotografías del violín (recortadas de la imagen del diseño)
const PHOTOS = {
  partes: 'violin', comprar: 'body', cuidado: 'bridge', afinar: 'scroll',
};
const CYCLE = ['scroll', 'bridge', 'body', 'chin'];

// Capítulos con lámina propia en img/cap/<id>.webp (se preparan con scripts/lamina.py)
const PLATES = new Set([]);

/** Imagen para la portada de un capítulo */
export function chapterArt(lesson, index) {
  if (PLATES.has(lesson.id)) return `<div class="art painted"><img src="img/cap/${lesson.id}.webp" alt=""></div>`;
  if (PHOTOS[lesson.id]) return `<div class="art"><img src="img/${PHOTOS[lesson.id]}.webp" alt=""></div>`;
  const anim = lesson.body.find(b => b && b.anim);
  if (anim) return `<div class="art">${plate(anim.anim)}</div>`;
  const board = lesson.body.find(b => b && b.board);
  if (board) return `<div class="art"><div class="plate board-plate">${boardSVG(board.board, { flats: board.flats }).replace('<div class="board-legend">', '<div class="board-legend" hidden>')}</div></div>`;
  return `<div class="art"><img src="img/${CYCLE[index % CYCLE.length]}.webp" alt=""></div>`;
}

export const ORNAMENT = `<svg class="ornament" viewBox="0 0 140 18"><path d="M0 9 H52 M88 9 H140" stroke="currentColor" stroke-width="1"/><path d="M70 2 C62 2 60 9 54 9 C60 9 62 16 70 16 C78 16 80 9 86 9 C80 9 78 2 70 2 Z" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="70" cy="9" r="2" fill="currentColor"/></svg>`;
