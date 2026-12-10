// Ilustraciones animadas (SVG original + animaciones CSS)

const violinBody = `M150 205 C120 205 92 212 90 240 C88 268 104 290 112 300 C118 310 118 322 112 334 C104 350 80 372 80 410 C80 452 112 470 150 470 C188 470 220 452 220 410 C220 372 196 350 188 334 C182 322 182 310 188 300 C196 290 212 268 210 240 C208 212 180 205 150 205 Z`;

function labels(items, x0) {
  return items.map((it, i) => `
    <g class="lbl" style="animation-delay:${0.25 * i}s">
      <line x1="${it.px}" y1="${it.py}" x2="${x0 - 6}" y2="${it.y}"/>
      <circle cx="${it.px}" cy="${it.py}" r="3"/>
      <text x="${x0}" y="${it.y + 4}">${it.t}</text>
    </g>`).join('');
}

const ILL = {
  partes: () => `
  <svg viewBox="0 0 380 620" class="ill ill-partes" role="img" aria-label="Partes del violín y del arco">
    <defs>
      <linearGradient id="wood" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#c8742f"/><stop offset="0.55" stop-color="#9a4a1c"/><stop offset="1" stop-color="#6e3012"/></linearGradient>
    </defs>
    <!-- voluta y clavijero -->
    <circle cx="150" cy="30" r="14" fill="url(#wood)" stroke="#4a210c" stroke-width="2"/>
    <path d="M150 22 a8 8 0 1 1 -6 12" fill="none" stroke="#4a210c" stroke-width="2"/>
    <rect x="139" y="42" width="22" height="38" rx="6" fill="url(#wood)" stroke="#4a210c" stroke-width="2"/>
    <g fill="#2a1a12"><rect x="118" y="48" width="22" height="7" rx="3"/><rect x="160" y="52" width="22" height="7" rx="3"/><rect x="118" y="64" width="22" height="7" rx="3"/><rect x="160" y="68" width="22" height="7" rx="3"/></g>
    <!-- mástil -->
    <rect x="141" y="80" width="18" height="130" fill="#b5652a"/>
    <!-- cuerpo -->
    <path d="${violinBody}" fill="url(#wood)" stroke="#4a210c" stroke-width="2.5"/>
    <path d="${violinBody}" fill="none" stroke="#2a1208" stroke-width="1" transform="translate(150 337) scale(0.95) translate(-150 -337)" opacity="0.6"/>
    <!-- diapasón -->
    <path d="M141 84 L159 84 L164 300 L136 300 Z" fill="#1d1613"/>
    <rect x="139" y="81" width="22" height="4" fill="#efe4cf"/>
    <!-- efes -->
    <path d="M118 345 c8 -6 2 -18 8 -26 M118 345 c-4 8 4 22 -4 32" fill="none" stroke="#1d0d05" stroke-width="3" stroke-linecap="round"/>
    <path d="M182 345 c-8 -6 -2 -18 -8 -26 M182 345 c4 8 -4 22 4 32" fill="none" stroke="#1d0d05" stroke-width="3" stroke-linecap="round"/>
    <!-- puente -->
    <path d="M124 372 Q150 360 176 372 L172 380 L128 380 Z" fill="#e8d2a8" stroke="#8a6a3c" stroke-width="1.5"/>
    <!-- cordal -->
    <path d="M138 392 L162 392 L168 456 L132 456 Z" fill="#1d1613"/>
    <g fill="#c9c2b4"><circle cx="141" cy="400" r="2.5"/><circle cx="147" cy="400" r="2.5"/><circle cx="153" cy="400" r="2.5"/><circle cx="159" cy="400" r="2.5"/></g>
    <!-- mentonera -->
    <path d="M100 448 Q118 478 150 474 L148 462 Q122 462 110 440 Z" fill="#1d1613"/>
    <!-- cuerdas -->
    <g stroke="#e9e2d6" stroke-width="1"><line x1="144" y1="82" x2="141" y2="398"/><line x1="148.5" y1="82" x2="147" y2="398"/><line x1="152" y1="82" x2="153" y2="398"/><line x1="156" y1="82" x2="159" y2="398"/></g>
    <!-- arco -->
    <g class="bow-draw">
      <line x1="40" y1="560" x2="350" y2="548" stroke="#7a3d17" stroke-width="5" stroke-linecap="round"/>
      <line x1="62" y1="578" x2="346" y2="556" stroke="#efe9dc" stroke-width="3"/>
      <rect x="44" y="562" width="34" height="20" rx="3" fill="#1d1613"/>
      <circle cx="61" cy="572" r="3" fill="#e8e1d1"/>
      <rect x="30" y="555" width="12" height="8" rx="2" fill="#c9a24a"/>
      <path d="M344 544 L356 546 L352 560 L344 558 Z" fill="#efe9dc"/>
    </g>
    ${labels([
      { t: 'Voluta', y: 30, px: 164, py: 30 },
      { t: 'Clavijas', y: 58, px: 182, py: 56 },
      { t: 'Cejuela', y: 86, px: 161, py: 83 },
      { t: 'Mástil', y: 140, px: 159, py: 140 },
      { t: 'Diapasón', y: 230, px: 162, py: 260 },
      { t: 'Tapa', y: 290, px: 196, py: 296 },
      { t: 'Efes', y: 334, px: 182, py: 340 },
      { t: 'Puente', y: 368, px: 176, py: 372 },
      { t: 'Afinadores finos', y: 400, px: 160, py: 400 },
      { t: 'Cordal', y: 432, px: 165, py: 430 },
      { t: 'Mentonera', y: 470, px: 125, py: 466 },
    ], 248)}
    <g class="lbl" style="animation-delay:3s"><text x="36" y="600" class="small">Tornillo</text></g>
    <g class="lbl" style="animation-delay:3.2s"><text x="60" y="545" class="small">Talón</text></g>
    <g class="lbl" style="animation-delay:3.4s"><text x="170" y="545" class="small">Vara</text></g>
    <g class="lbl" style="animation-delay:3.6s"><text x="190" y="590" class="small">Cerdas</text></g>
    <g class="lbl" style="animation-delay:3.8s"><text x="322" y="534" class="small">Punta</text></g>
  </svg>`,

  postura: () => `
  <svg viewBox="0 0 360 320" class="ill ill-postura" role="img" aria-label="Postura para sostener el violín">
    <!-- cuerpo -->
    <path d="M100 300 L112 168 Q118 136 150 132 L210 132 Q242 136 248 168 L260 300" fill="#3a2e27" stroke="#5a4a40" stroke-width="2"/>
    <rect x="166" y="106" width="28" height="30" rx="8" fill="#d9b48f"/>
    <circle cx="180" cy="78" r="34" fill="#e1bf9a"/>
    <path d="M150 62 Q180 30 212 62 Q205 44 180 42 Q156 44 150 62 Z" fill="#2a1c14"/>
    <!-- violín -->
    <g class="post-violin">
      <path d="M200 120 C214 102 246 98 262 110 C276 120 274 134 262 142 C246 152 214 150 202 138 Z" fill="#a8541f" stroke="#4a210c" stroke-width="2"/>
      <path d="M258 116 L338 92 L342 102 L262 128 Z" fill="#1d1613"/>
      <circle cx="342" cy="94" r="7" fill="#a8541f" stroke="#4a210c" stroke-width="2"/>
      <path d="M204 120 Q214 112 226 116 L222 126 Q212 124 208 130 Z" fill="#1d1613"/>
    </g>
    <!-- brazo izquierdo -->
    <path d="M244 150 Q262 200 272 222 Q292 186 318 112" fill="none" stroke="#3a2e27" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="318" cy="108" r="10" fill="#e1bf9a"/>
    <!-- brazo derecho y arco -->
    <path d="M116 150 Q86 196 96 222 Q140 206 196 168" fill="none" stroke="#3a2e27" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="198" cy="166" r="10" fill="#e1bf9a"/>
    <line x1="196" y1="170" x2="306" y2="52" stroke="#7a3d17" stroke-width="4" stroke-linecap="round"/>
    <!-- puntos clave -->
    <g class="pt p1"><circle cx="214" cy="112" r="16"/></g>
    <g class="pt p2"><circle cx="228" cy="138" r="16"/></g>
    <g class="pt p3"><circle cx="272" cy="220" r="16"/></g>
    <g class="pt p4"><circle cx="316" cy="112" r="16"/></g>
    <g class="cap c1"><text x="180" y="20">1 · La mandíbula descansa en la mentonera</text></g>
    <g class="cap c2"><text x="180" y="20">2 · El violín se apoya en la clavícula</text></g>
    <g class="cap c3"><text x="180" y="20">3 · El codo queda debajo del violín</text></g>
    <g class="cap c4"><text x="180" y="20">4 · Muñeca recta, mano sin apretar</text></g>
  </svg>`,

  'arco-agarre': () => `
  <svg viewBox="0 0 360 240" class="ill ill-agarre" role="img" aria-label="Cómo sostener el arco">
    <!-- arco -->
    <line x1="10" y1="120" x2="350" y2="114" stroke="#7a3d17" stroke-width="7" stroke-linecap="round"/>
    <line x1="80" y1="150" x2="350" y2="128" stroke="#efe9dc" stroke-width="4"/>
    <path d="M44 124 L118 122 L114 152 L58 156 Z" fill="#1d1613"/>
    <circle cx="86" cy="138" r="5" fill="#e8e1d1"/>
    <rect x="18" y="114" width="22" height="12" rx="3" fill="#c9a24a"/>
    <!-- dedos (aparecen en orden) -->
    <g class="fg f1"><path d="M132 186 Q112 168 122 140 Q126 130 132 128" class="finger"/></g>
    <g class="fg f2"><path d="M130 52 Q120 88 128 124" class="finger"/></g>
    <g class="fg f3"><path d="M106 56 Q96 92 102 124" class="finger"/></g>
    <g class="fg f4"><path d="M170 58 Q160 92 164 114" class="finger"/></g>
    <g class="fg f5"><path d="M80 70 Q72 94 84 112" class="finger"/></g>
    <g class="cap6 k1"><text x="180" y="222">1 · Pulgar doblado, junto al talón</text></g>
    <g class="cap6 k2"><text x="180" y="222">2 · Medio frente al pulgar</text></g>
    <g class="cap6 k3"><text x="180" y="222">3 · Anular sobre el talón</text></g>
    <g class="cap6 k4"><text x="180" y="222">4 · Índice apoyado en la vara</text></g>
    <g class="cap6 k5"><text x="180" y="222">5 · Meñique curvo sobre la vara</text></g>
    <g class="cap6 k6"><text x="180" y="222">Mano redonda y flexible</text></g>
  </svg>`,

  'arco-movimiento': () => `
  <svg viewBox="0 0 360 260" class="ill ill-mov" role="img" aria-label="Movimiento del arco paralelo al puente">
    <rect x="40" y="40" width="70" height="180" fill="#1d1613" rx="4"/>
    <text x="75" y="236" class="small c">Diapasón</text>
    <rect x="110" y="40" width="70" height="180" class="zone z1"/>
    <rect x="180" y="40" width="70" height="180" class="zone z2"/>
    <rect x="250" y="40" width="40" height="180" class="zone z3"/>
    <text x="145" y="32" class="small c">sul tasto</text>
    <text x="215" y="32" class="small c">normal</text>
    <text x="270" y="32" class="small c">ponticello</text>
    <rect x="290" y="36" width="14" height="188" fill="#e8d2a8" rx="3"/>
    <text x="297" y="236" class="small c">Puente</text>
    <g stroke="#e9e2d6"><line x1="20" y1="70" x2="340" y2="70" stroke-width="2.6"/><line x1="20" y1="110" x2="340" y2="110" stroke-width="2.1"/><line x1="20" y1="150" x2="340" y2="150" stroke-width="1.6"/><line x1="20" y1="190" x2="340" y2="190" stroke-width="1.1"/></g>
    <defs><clipPath id="mclip"><rect x="0" y="40" width="360" height="184"/></clipPath></defs>
    <g clip-path="url(#mclip)"><g class="bow-slide">
      <rect x="206" y="-140" width="10" height="520" fill="#efe9dc" rx="2"/>
      <rect x="216" y="-140" width="6" height="520" fill="#7a3d17" rx="3"/>
    </g></g>
    <g class="dir d-down"><text x="330" y="252" class="dirtxt">⊓ abajo</text></g>
    <g class="dir d-up"><text x="330" y="252" class="dirtxt">V arriba</text></g>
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

export function illustration(name) {
  return ILL[name] ? `<figure class="ill-wrap">${ILL[name]()}</figure>` : '';
}
