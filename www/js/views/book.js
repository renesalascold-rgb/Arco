// Lector de lecciones como minilibro: páginas que se pasan con el dedo o con un toque
import { LEVELS, LESSONS, lessonById } from '../content.js';
import { store, save, markDone } from '../store.js';
import { md, esc, ICONS, $, $$ } from '../ui.js';
import { boardSVG } from '../fingerboard.js';
import { illustration } from '../illustrations.js';
import { renderAbc, makePlayer } from '../score.js';
import { chapterArt, ORNAMENT } from '../covers.js';

function frag(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return [...t.content.children]; }

export function renderBook(el, id) {
  const les = lessonById(id);
  if (!les) { location.hash = '#/biblioteca'; return; }
  const idx = LESSONS.indexOf(les);
  const lv = LEVELS.find(l => l.id === les.level);
  const lvLessons = LESSONS.filter(l => l.level === les.level);
  const chapNum = lvLessons.indexOf(les) + 1;
  const next = LESSONS[idx + 1];
  document.body.classList.add('reading-book');

  el.innerHTML = `
    <section class="reader">
      <div class="reader-top"><a class="icon-btn" href="#/nivel/${lv.id}" aria-label="Cerrar">${ICONS.close}</a><span>${esc(lv.name)}</span><span class="spacer" style="width:42px;flex:none"></span></div>
      <div class="book-stage" id="bkStage"></div>
      <div class="reader-foot"><button class="icon-btn sm" id="bkPrev" aria-label="Página anterior">${ICONS.back}</button><div class="prog"><i id="bkProg"></i></div><button class="icon-btn sm" id="bkNext" aria-label="Página siguiente">${ICONS.next}</button></div>
    </section>`;

  const stage = $('#bkStage', el);
  const players = [];

  // ── piezas del capítulo ──
  const units = []; // { el, alone }
  units.push({ alone: true, cover: true, els: frag(`
    <div class="chap">
      <span class="num">Capítulo ${chapNum}</span>
      ${ORNAMENT}
      <h2>${esc(les.title)}</h2>
      <p class="sum">${esc(les.summary)}</p>
      ${chapterArt(les, idx)}
      <span class="meta">${les.minutes} minutos de lectura y práctica</span>
    </div>`) });
  units.push({ alone: true, els: frag(`<div class="goals-page"><h3>En este capítulo</h3><ul class="goals-list">${les.goals.map((g, k) => `<li><span>${k + 1}</span>${esc(g)}</li>`).join('')}</ul><p style="text-align:center;font-style:italic;color:#6b5747">Toca el borde derecho o desliza para pasar la página.</p></div>`) });

  let firstP = true;
  les.body.forEach((b, i) => {
    if (typeof b === 'string') {
      for (const e of frag(md(b))) {
        if (firstP && e.tagName === 'P') { e.classList.add('dropcap'); firstP = false; }
        units.push({ els: [e], heading: e.tagName === 'H3' });
      }
      return;
    }
    if (b.abc) units.push({ score: b, els: frag(`<div class="score-card">
        <div class="score-head"><h4>${esc(b.title || 'Ejercicio')}</h4></div>
        <div class="paper"><div class="abc"></div></div>
        <div class="score-tools">
          <button class="btn-round play" aria-label="Escuchar">${ICONS.play}</button>
          <button class="chip-toggle on" aria-pressed="true" title="Acompañamiento de piano">${ICONS.piano} Piano</button>
          <label class="speed">Velocidad <input type="range" min="40" max="140" step="5" value="100"><output>100%</output></label>
          ${b.nopractice ? '' : `<a class="btn small ghost" href="#/practicar/ex/${b.exId}">${ICONS.mic} Practicar</a>`}
        </div></div>`) });
    else if (b.board) units.push({ els: frag(`<figure class="board-card">${b.title ? `<figcaption>${esc(b.title)}</figcaption>` : ''}${boardSVG(b.board, { flats: b.flats })}</figure>`) });
    else if (b.anim) units.push({ els: frag(`<div class="plate">${illustration(b.anim)}</div>`) });
    else if (b.tool === 'tuner') units.push({ els: frag(`<a class="tool-link" href="#/afinador">${ICONS.fork}<span><b>Abrir el afinador</b><small>Se activa solo al abrirlo</small></span>${ICONS.next}</a>`) });
    else if (b.tool === 'metronome') units.push({ els: frag(`<a class="tool-link" href="#/metronomo">${ICONS.metronome}<span><b>Abrir el metrónomo</b><small>Practica con un pulso constante</small></span>${ICONS.next}</a>`) });
    else if (b.quiz) units.push({ alone: true, quiz: b, els: frag(`<div class="quiz"><h4>Repaso rápido</h4>${b.quiz.map((q, qi) => `
        <div class="q" data-q="${qi}"><p>${esc(q.q)}</p><div class="opts">${q.options.map((o, oi) => `<button data-o="${oi}">${esc(o)}</button>`).join('')}</div></div>`).join('')}<p class="quiz-score"></p></div>`) });
  });
  units.push({ alone: true, end: true, els: frag(`
    <div class="end-page">
      <svg class="seal" viewBox="0 0 120 120"><circle cx="60" cy="60" r="54"/><path d="M38 62 l15 15 l30 -32"/></svg>
      <h2>Capítulo terminado</h2>
      <p>${next ? `Sigue: <b>${esc(next.title)}</b>` : 'Terminaste el curso completo.'}</p>
      ${next ? `<a class="btn" href="#/leccion/${next.id}">Siguiente capítulo ${ICONS.next}</a>` : ''}
      <a class="btn ghost" href="#/sesion">${ICONS.play} Practicar ahora</a>
    </div>`) });

  // ── paginación: se mide en una página invisible del mismo tamaño ──
  const measure = document.createElement('div');
  measure.className = 'page'; measure.style.visibility = 'hidden';
  measure.innerHTML = '<div class="page-in"></div>';
  stage.appendChild(measure);
  const mIn = measure.firstChild;
  const pages = [];
  let cur = [];
  const rh = `<div class="rh">${esc(les.title)}</div>`;
  const fits = () => mIn.scrollHeight <= mIn.clientHeight + 1;
  const flush = () => { if (cur.length) pages.push(cur); cur = []; mIn.innerHTML = rh; };
  mIn.innerHTML = rh;

  for (let k = 0; k < units.length; k++) {
    const u = units[k];
    if (u.alone) { flush(); mIn.innerHTML = ''; pages.push(u.els.map(e => ({ e, u }))); mIn.innerHTML = rh; continue; }
    for (const e of u.els) mIn.appendChild(e);
    if (u.score) mountScore(u);
    if (!fits()) {
      if (cur.length) {
        u.els.forEach(e => e.remove());
        // un subtítulo no se queda solo al final de la página
        let carry = [];
        if (cur.length && cur[cur.length - 1].u.heading) carry = [cur.pop()];
        flush();
        for (const c of carry) mIn.appendChild(c.e);
        cur.push(...carry);
        for (const e of u.els) mIn.appendChild(e);
      }
    }
    for (const e of u.els) cur.push({ e, u });
  }
  flush();
  measure.remove();

  function mountScore(u) {
    if (u.mounted) return; u.mounted = true;
    const card = u.els[0], b = u.score;
    const abcEl = card.querySelector('.abc');
    let data;
    try { data = renderAbc(abcEl, b.abc, b.tempo || 80, { measuresPerLine: 3, staffwidth: 460 }); } catch (e) { abcEl.textContent = 'No se pudo dibujar la partitura.'; return; }
    const player = makePlayer(() => data);
    players.push(player);
    const btn = card.querySelector('.play'), range = card.querySelector('input'), outp = card.querySelector('output');
    range.oninput = () => { outp.textContent = range.value + '%'; };
    const pianoBtn = card.querySelector('.chip-toggle');
    pianoBtn.onclick = (ev) => { ev.stopPropagation(); const on = !pianoBtn.classList.contains('on'); pianoBtn.classList.toggle('on', on); pianoBtn.setAttribute('aria-pressed', on); };
    btn.onclick = (ev) => {
      ev.stopPropagation();
      if (player.playing) { player.stop(); return; }
      players.forEach(p => p.stop());
      btn.innerHTML = ICONS.stop; btn.classList.add('on');
      player.play(Math.round((b.tempo || 80) * range.value / 100), { piano: pianoBtn.classList.contains('on'), end: () => { btn.innerHTML = ICONS.play; btn.classList.remove('on'); } });
    };
  }

  // ── construir páginas ──
  const pageEls = pages.map((items, n) => {
    const p = document.createElement('div');
    p.className = 'page'; p.hidden = true;
    const inner = document.createElement('div'); inner.className = 'page-in';
    const first = items[0] && items[0].u;
    if (!(first && first.alone)) inner.insertAdjacentHTML('beforeend', rh);
    items.forEach(it => inner.appendChild(it.e));
    p.appendChild(inner);
    if (n > 0) p.insertAdjacentHTML('beforeend', `<div class="page-num">${n + 1}</div>`);
    stage.appendChild(p);
    return p;
  });

  // quizzes
  units.filter(u => u.quiz).forEach(u => {
    const qz = u.els[0], b = u.quiz;
    let answered = 0, right = 0;
    $$('.q', qz).forEach(qd => {
      const q = b.quiz[+qd.dataset.q];
      $$('button', qd).forEach(btn => btn.onclick = (ev) => {
        ev.stopPropagation();
        if (qd.classList.contains('answered')) return;
        qd.classList.add('answered');
        const ok = +btn.dataset.o === q.a;
        btn.classList.add(ok ? 'right' : 'wrong');
        if (!ok) $$('button', qd)[q.a].classList.add('right');
        answered++; if (ok) right++;
        if (answered === b.quiz.length) {
          $('.quiz-score', qz).textContent = right === b.quiz.length ? `¡Perfecto! ${right} de ${right}.` : `${right} de ${b.quiz.length} correctas.`;
          const key = `${les.id}-quiz`;
          store().quiz[key] = Math.max(store().quiz[key] || 0, right); save();
        }
      });
    });
  });

  // ── pasar páginas ──
  let page = Math.min(store().pages[les.id] || 0, pageEls.length - 1);
  if (page >= pageEls.length - 1) page = 0;
  let busy = false;
  function show(n) {
    pageEls.forEach((p, k) => { p.hidden = k !== n; p.className = 'page'; });
    $('#bkProg', el).style.width = `${((n + 1) / pageEls.length) * 100}%`;
    store().pages[les.id] = n; save();
    if (n === pageEls.length - 1 && !store().done[les.id]) markDone(les.id);
  }
  function go(dir) {
    const to = page + dir;
    if (busy || to < 0 || to >= pageEls.length) return;
    players.forEach(p => p.stop());
    busy = true;
    const from = pageEls[page], dest = pageEls[to];
    if (dir > 0) {
      dest.hidden = false; dest.style.zIndex = 1; from.style.zIndex = 2;
      from.classList.add('turning-out');
    } else {
      dest.hidden = false; dest.style.zIndex = 2; from.style.zIndex = 1;
      dest.classList.add('turning-in');
    }
    setTimeout(() => { from.style.zIndex = dest.style.zIndex = ''; page = to; show(page); busy = false; }, 560);
  }
  show(page);
  if (page === 0 && !store().pages['__hint']) {
    pageEls[0].insertAdjacentHTML('beforeend', `<div class="swipe-hint">Desliza ${ICONS.next.replace('<svg', '<svg style="width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2"')}</div>`);
    store().pages['__hint'] = 1; save();
  }

  $('#bkPrev', el).onclick = () => go(-1);
  $('#bkNext', el).onclick = () => go(1);
  let sx = 0, sy = 0, st = 0;
  stage.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3 && Date.now() - st < 800) { go(dx < 0 ? 1 : -1); stage._swiped = Date.now(); }
  }, { passive: true });
  stage.addEventListener('click', (e) => {
    if (stage._swiped && Date.now() - stage._swiped < 400) return;
    if (e.target.closest('a, button, input, select, label, .paper, .board-card, .quiz')) return;
    const r = stage.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    if (x > 0.62) go(1); else if (x < 0.38) go(-1);
  });
  const onKey = (e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
  window.addEventListener('keydown', onKey);

  return () => { players.forEach(p => p.stop()); window.removeEventListener('keydown', onKey); document.body.classList.remove('reading-book'); };
}
