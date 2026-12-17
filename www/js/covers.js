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
    <image href="img/libro/${levelIdx + 1}.webp" x="18" y="39" width="84" height="84"/>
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
const PLATES = new Set([
  'comprar', 'cuidado', 'afinar', 'lectura-1', 'primeros-dedos', 're-mayor', 'la-mayor',
  'primeras-canciones', 'patrones', 'do-sol-mayor', 'lectura-2', 'golpes-1', 'cuarto-dedo', 'dobles-1',
  'minueto', 'menores', 'tercera-posicion', 'cambios', 'otras-posiciones', 'vibrato', 'escalas-avanzadas',
  'golpes-2', 'dobles-2', 'lectura-3', 'posiciones-altas', 'vibrato-avanzado', 'golpes-saltados', 'armonicos',
  'acordes-pizz', 'dobles-avanzadas', 'sonido-fraseo', 'estilos', 'musica-mexicana', 'como-estudiar', 'repertorio',
]);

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
