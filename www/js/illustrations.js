// Ilustraciones animadas (fotografía del violín + SVG original + animaciones CSS)

// Arco con la punta en x=0 y el talón a la derecha; la vara se curva hacia las cerdas
const BOW_DEFS = `<defs>
    <linearGradient id="bowWood" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d08a4e"/><stop offset=".45" stop-color="#8a4520"/><stop offset="1" stop-color="#4c2210"/></linearGradient>
    <linearGradient id="bowHair" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#cfc4ae"/></linearGradient>
    <linearGradient id="bowEbony" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7a6e66"/><stop offset=".35" stop-color="#453b35"/><stop offset="1" stop-color="#2a2320"/></linearGradient>
    <linearGradient id="bowMetal" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f7f3ea"/><stop offset=".5" stop-color="#a9a49a"/><stop offset="1" stop-color="#6f6a62"/></linearGradient>
  </defs>`;
function bow(len) {
  const f = len - 78; // inicio del talón
  return `<g class="bow">
    <path d="M14 33 H${f + 4} V40 H14 Z" fill="url(#bowHair)"/>
    <path d="M22 0 Q${len / 2} 22 ${len - 16} 3 L${len - 16} 12 Q${len / 2} 29 30 8 Z" fill="url(#bowWood)"/>
    <path d="M0 1 Q12 -3 34 0 L34 8 Q24 12 22 24 L20 40 L10 40 Q10 20 0 1 Z" fill="url(#bowWood)"/>
    <path d="M9 37 H21 L20 41 H10 Z" fill="#f4ecdc"/>
    <rect x="${f - 44}" y="4" width="40" height="11" rx="3" fill="url(#bowEbony)"/><rect x="${f - 66}" y="5" width="21" height="10" rx="2" fill="url(#bowMetal)"/>
    <path d="M${f} 12 H${f + 60} V40 Q${f + 60} 43 ${f + 57} 43 H${f + 8} Q${f + 10} 24 ${f} 12 Z" fill="url(#bowEbony)"/>
    <rect x="${f + 2}" y="31" width="14" height="12" rx="1.5" fill="url(#bowMetal)"/>
    <circle cx="${f + 36}" cy="27" r="6.5" fill="#e9e6ea" stroke="#b9b2a6" stroke-width="1.5"/>
    <rect x="${len - 17}" y="1" width="17" height="12" rx="2.5" fill="url(#bowMetal)"/>
  </g>`;
}

function labels(items, x0) {
  return items.map((it, i) => `
    <g class="lbl" style="animation-delay:${0.25 * i}s">
      <line x1="${it.px}" y1="${it.py}" x2="${x0 - 6}" y2="${it.y}"/>
      <circle cx="${it.px}" cy="${it.py}" r="3"/>
      <text x="${x0}" y="${it.y + 4}">${it.t}</text>
    </g>`).join('');
}

const ILL = {
  // El violín es la fotografía de la app; las coordenadas de las etiquetas están en pixeles de img/violin.webp
  partes: () => {
    const X = (x) => +(6 + x * 0.353).toFixed(1), Y = (y) => +(6 + y * 0.353).toFixed(1);
    const at = (t, y, px, py) => ({ t, y, px: X(px), py: Y(py) });
    return `
  <svg viewBox="0 0 360 590" class="ill ill-partes" role="img" aria-label="Partes del violín y del arco">
    ${BOW_DEFS}
    <image href="img/violin.webp" x="6" y="6" width="183.6" height="480"/>
    ${labels([
      at('Voluta', 24, 300, 55),
      at('Clavijas', 54, 372, 122),
      at('Cejuela', 93, 306, 248),
      at('Mástil', 146, 311, 400),
      at('Tapa', 218, 440, 610),
      at('Diapasón', 254, 318, 720),
      at('Efes', 318, 378, 930),
      at('Puente', 350, 332, 966),
      at('Afinador fino', 392, 314, 1113),
      at('Cordal', 428, 282, 1200),
      at('Mentonera', 464, 225, 1262),
    ], 238)}
    <g transform="translate(8 534) scale(.382)">${bow(900)}</g>
    <g class="lbl" style="animation-delay:2.8s"><text x="12" y="520" class="small c" style="text-anchor:start">Punta</text></g>
    <g class="lbl" style="animation-delay:3s"><text x="150" y="520" class="small c">Vara</text></g>
    <g class="lbl" style="animation-delay:3.2s"><text x="150" y="568" class="small c">Cerdas</text></g>
    <g class="lbl" style="animation-delay:3.4s"><text x="318" y="520" class="small c">Talón</text></g>
    <g class="lbl" style="animation-delay:3.6s"><text x="352" y="568" class="small" style="text-anchor:end">Tornillo</text></g>
  </svg>`;
  },

  // Láminas pintadas: coordenadas en pixeles del original (1152 x 864)
  postura: () => `
  <svg viewBox="60 50 1050 870" class="ill ill-postura" role="img" aria-label="Postura para sostener el violín">
    <image href="img/postura.webp" width="1152" height="864"/>
    <g class="pt p1"><circle cx="540" cy="345" r="56"/></g>
    <g class="pt p2"><circle cx="476" cy="440" r="56"/></g>
    <g class="pt p3"><circle cx="722" cy="742" r="56"/></g>
    <g class="pt p4"><circle cx="856" cy="590" r="56"/></g>
    <g class="cap c1"><text x="585" y="896">1 · La mandíbula descansa en la mentonera</text></g>
    <g class="cap c2"><text x="585" y="896">2 · El violín se apoya en la clavícula</text></g>
    <g class="cap c3"><text x="585" y="896">3 · El codo queda debajo del violín</text></g>
    <g class="cap c4"><text x="585" y="896">4 · Muñeca recta, mano sin apretar</text></g>
  </svg>`,

  'arco-agarre': () => `
  <svg viewBox="80 100 1000 660" class="ill ill-agarre" role="img" aria-label="Cómo sostener el arco">
    <image href="img/arco-agarre.webp" width="1152" height="864"/>
    ${[[590, 590], [424, 500], [344, 478], [548, 500], [284, 408]].map(([x, y], i) => `<g class="fg f${i + 1}"><circle cx="${x}" cy="${y}" r="27"/><text x="${x}" y="${y + 12}">${i + 1}</text></g>`).join('')}
    <g class="cap6 k1"><text x="580" y="735">1 · Pulgar doblado, junto al talón</text></g>
    <g class="cap6 k2"><text x="580" y="735">2 · Medio frente al pulgar</text></g>
    <g class="cap6 k3"><text x="580" y="735">3 · Anular sobre el talón</text></g>
    <g class="cap6 k4"><text x="580" y="735">4 · Índice apoyado en la vara</text></g>
    <g class="cap6 k5"><text x="580" y="735">5 · Meñique curvo sobre la vara</text></g>
    <g class="cap6 k6"><text x="580" y="735">Mano redonda y flexible</text></g>
  </svg>`,

  // Vista de frente: la mano del arco queda del lado de la cuerda Mi (derecha),
  // así que arco abajo = el arco se mueve hacia la derecha, del talón a la punta.
  'arco-movimiento': () => `
  <svg viewBox="0 0 400 300" class="ill ill-mov" role="img" aria-label="Movimiento del arco paralelo al puente">
    ${BOW_DEFS}
    <defs><clipPath id="movclip"><rect x="92" y="0" width="308" height="264" rx="12"/></clipPath></defs>
    <g clip-path="url(#movclip)"><image href="img/body.webp" x="-73" y="-319" width="572" height="946"/></g>
    <rect x="178" y="54" width="104" height="43" class="zone z1"/>
    <rect x="178" y="97" width="104" height="43" class="zone z2"/>
    <rect x="178" y="140" width="104" height="43" class="zone z3"/>
    <g class="small"><text x="84" y="32" class="r">Diapasón</text><text x="84" y="80" class="r">sul tasto</text><text x="84" y="123" class="r ok">normal</text><text x="84" y="166" class="r">ponticello</text><text x="84" y="198" class="r">Puente</text></g>
    <g clip-path="url(#movclip)"><g class="bow-slide"><g transform="translate(92 100)">${bow(900)}</g></g></g>
    <g class="dir d-down"><text x="246" y="290" class="dirtxt">⊓ Arco abajo: hacia la punta →</text></g>
    <g class="dir d-up"><text x="246" y="290" class="dirtxt">← V Arco arriba: hacia el talón</text></g>
  </svg>`,

  niveles: () => `
  <svg viewBox="0 0 360 230" class="ill ill-niveles" role="img" aria-label="Ángulo del arco para cada cuerda">
    <path d="M80 190 Q180 110 280 190 L270 200 L90 200 Z" fill="#e8d2a8" stroke="#8a6a3c" stroke-width="2"/>
    <g class="str-dots">
      <circle cx="122" cy="160" r="7"/><circle cx="160" cy="146" r="6"/><circle cx="200" cy="146" r="5"/><circle cx="238" cy="160" r="4"/>
    </g>
    <g class="small ink"><text x="112" y="186">Sol</text><text x="152" y="174">Re</text><text x="192" y="174">La</text><text x="230" y="186">Mi</text></g>
    <g class="bow-tilt"><line x1="20" y1="0" x2="340" y2="0" stroke="#7a3d17" stroke-width="5" stroke-linecap="round"/></g>
    <text x="180" y="30" class="cap-final">El brazo cambia de altura para cada cuerda</text>
  </svg>`,

  cambio: () => `
  <svg viewBox="0 0 360 200" class="ill ill-cambio" role="img" aria-label="Cambio de posición">
    <rect x="20" y="70" width="320" height="60" rx="6" fill="#1d1613"/>
    <rect x="20" y="66" width="8" height="68" fill="#efe4cf"/>
    <g stroke="#e9e2d6"><line x1="20" y1="82" x2="340" y2="82"/><line x1="20" y1="96" x2="340" y2="96"/><line x1="20" y1="110" x2="340" y2="110"/><line x1="20" y1="124" x2="340" y2="124"/></g>
    <g class="small"><text x="70" y="158" class="c">1ª posición</text><text x="190" y="158" class="c">3ª posición</text></g>
    <line x1="70" y1="40" x2="190" y2="40" stroke-dasharray="4 5" stroke="#e0a458" stroke-width="2"/>
    <path d="M184 34 L194 40 L184 46" fill="none" stroke="#e0a458" stroke-width="2"/>
    <g class="hand-slide">
      <circle cx="70" cy="96" r="12" class="tip"/>
      <text x="70" y="101" class="tiptxt">1</text>
      <rect x="54" y="132" width="32" height="18" rx="9" class="thumb"/>
    </g>
    <text x="180" y="190" class="cap-final">Aligera la presión y lleva la mano con el brazo</text>
  </svg>`,

  vibrato: () => `
  <svg viewBox="0 0 360 200" class="ill ill-vib" role="img" aria-label="Movimiento del vibrato">
    <rect x="20" y="60" width="140" height="70" rx="6" fill="#1d1613"/>
    <line x1="20" y1="95" x2="160" y2="95" stroke="#e9e2d6" stroke-width="2"/>
    <g class="vib-finger"><ellipse cx="90" cy="95" rx="14" ry="16" class="tip"/></g>
    <text x="90" y="156" class="small c">← hacia la voluta · regreso</text>
    <defs><clipPath id="vclip"><rect x="190" y="30" width="128" height="140"/></clipPath></defs>
    <line x1="190" y1="70" x2="318" y2="70" stroke="#e0a458" stroke-dasharray="3 4"/>
    <text x="322" y="74" class="small">nota</text>
    <g clip-path="url(#vclip)"><path class="vib-wave" d="M190 70 q12 40 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0" fill="none" stroke="#e9e2d6" stroke-width="2.5"/></g>
    <text x="254" y="160" class="small c">la afinación baja y regresa</text>
  </svg>`,
};

// La misma ilustración puede salir dos veces en un libro (portada y página). Cada copia lleva
// ids propios: si comparten id y la primera está oculta, se pierden degradados y recortes.
const PAPER = new Set(['postura', 'arco-agarre']); // se pintan directo sobre el papel, sin marco oscuro
let copies = 0;
export function illustration(name) {
  if (!ILL[name]) return '';
  const n = ++copies;
  const svg = ILL[name]().replace(/ id="([\w-]+)"/g, ` id="$1-${n}"`).replace(/url\(#([\w-]+)\)/g, `url(#$1-${n})`);
  return `<figure class="ill-wrap${PAPER.has(name) ? ' on-paper' : ''}">${svg}</figure>`;
}

/** Ilustración con su marco, para las páginas del libro */
export const plate = (name) => `<div class="plate${PAPER.has(name) ? ' on-paper' : ''}">${illustration(name)}</div>`;
