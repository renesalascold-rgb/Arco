// Diagrama del diapasón en SVG
import { STRINGS, stringById, stringName, noteName } from './notes.js';

/**
 * spec: "A:2:1 A:4:2"  →  cuerda:semitono:etiqueta (dedo u otra marca)
 * o un arreglo [{ string, semi, label }]
 */
export function parseBoard(spec) {
  if (Array.isArray(spec)) return spec;
  return spec.trim().split(/\s+/).map(tok => {
    const [s, semi, ...rest] = tok.split(':');
    return { string: s, semi: Number(semi), label: rest.join(':') };
  });
}

export function boardSVG(spec, { highlight = false, flats = false } = {}) {
  const dots = parseBoard(spec);
  const maxSemi = Math.max(7, ...dots.map(d => d.semi));
  const W = 240, top = 46;
  const H = maxSemi > 7 ? 380 : 270;
  const Lpx = (H - top - 18) / (1 - Math.pow(2, -(maxSemi + 0.9) / 12));
  const y = (n) => top + Lpx * (1 - Math.pow(2, -n / 12));
  const xs = { G: 66, D: 102, A: 138, E: 174 };
  const bottom = H - 8;

  let svg = `<svg class="board${highlight ? ' board-hl' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagrama del diapasón">`;
  // diapasón
  svg += `<path d="M46 ${top} L194 ${top} L204 ${bottom} L36 ${bottom} Z" class="fb-wood"/>`;
  // marcas de semitono
  for (let n = 1; n <= maxSemi + 1; n++) {
    const yy = y(n);
    if (yy > bottom - 2) break;
    svg += `<line x1="44" x2="196" y1="${yy}" y2="${yy}" class="fb-semi"/>`;
    if (n === 12) svg += `<text x="214" y="${yy + 4}" class="fb-oct">8ª</text>`;
  }
  // cejuela
  svg += `<rect x="42" y="${top - 6}" width="156" height="7" rx="2" class="fb-nut"/>`;
  // cuerdas
  const thick = { G: 2.6, D: 2.1, A: 1.6, E: 1.1 };
  for (const s of STRINGS) {
    svg += `<line x1="${xs[s.id]}" x2="${xs[s.id] + (xs[s.id] - 120) * 0.08}" y1="${top - 4}" y2="${bottom}" class="fb-string" stroke-width="${thick[s.id]}"/>`;
    const used = dots.some(d => d.string === s.id && d.semi === 0);
    svg += `<circle cx="${xs[s.id]}" cy="${top - 26}" r="13" class="${used ? 'fb-open on' : 'fb-open'}"/>`;
    svg += `<text x="${xs[s.id]}" y="${top - 22}" class="fb-sname${used ? ' on' : ''}">${stringName(s)}</text>`;
  }
  // puntos
  for (const d of dots) {
    if (d.semi === 0) continue;
    const x0 = xs[d.string];
    const yy = y(d.semi);
    const x = x0 + (x0 - 120) * 0.08 * ((yy - top) / (bottom - top));
    const lab = d.label === undefined || d.label === '' ? '' : d.label;
    svg += `<g class="fb-dot"><circle cx="${x}" cy="${yy}" r="12"/><text x="${x}" y="${yy + 4.5}">${lab}</text></g>`;
  }
  svg += `</svg>`;

  // leyenda por cuerda
  const byString = {};
  for (const d of dots) (byString[d.string] ||= []).push(d);
  const legend = STRINGS.filter(s => byString[s.id]).map(s => {
    const items = byString[s.id].sort((a, b) => a.semi - b.semi)
      .map(d => `<span><b>${d.label === '' || d.label === undefined ? '•' : d.label}</b> ${noteName(stringById(s.id).midi + d.semi, { flats })}</span>`).join('');
    return `<div class="leg-row"><em>${stringName(s)}</em>${items}</div>`;
  }).join('');
  return `<div class="board-wrap">${svg}<div class="board-legend">${legend}</div></div>`;
}
