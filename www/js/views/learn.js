import { LEVELS, LESSONS, lessonById } from '../content.js';
import { store, markDone, save } from '../store.js';
import { md, esc, ICONS, $, $$, toast } from '../ui.js';
import { boardSVG } from '../fingerboard.js';
import { illustration } from '../illustrations.js';
import { renderAbc, makePlayer } from '../score.js';
import { keyUsesFlats } from '../notes.js';

export function renderHome(el) {
  const done = store().done;
  const next = LESSONS.find(l => !done[l.id]) || LESSONS[LESSONS.length - 1];
  const total = LESSONS.length, n = LESSONS.filter(l => done[l.id]).length;
  const nextLevel = LEVELS.find(l => l.id === next.level);

  el.innerHTML = `
    <header class="top">
      <div><p class="eyebrow">Arco</p><h1>Aprende violín</h1></div>
      <div class="ring" style="--p:${(n / total) * 100}"><span>${Math.round((n / total) * 100)}%</span></div>
    </header>
    <a class="hero" href="#/leccion/${next.id}">
      <p class="eyebrow">${n ? 'Continúa' : 'Empieza aquí'} · ${esc(nextLevel.name)}</p>
      <h2>${esc(next.title)}</h2>
      <p>${esc(next.summary)}</p>
      <span class="hero-go">${ICONS.play} ${next.minutes} min</span>
    </a>
    ${LEVELS.map((lv, li) => {
      const ls = LESSONS.filter(l => l.level === lv.id);
      const d = ls.filter(l => done[l.id]).length;
      return `<section class="level">
        <div class="level-head">
          <span class="level-num">${li}</span>
          <div><h3>${esc(lv.name)}</h3><p>${esc(lv.desc)}</p></div>
          <span class="level-count">${d}/${ls.length}</span>
        </div>
        <div class="bar"><i style="width:${(d / ls.length) * 100}%"></i></div>
        <ol class="lesson-list">
          ${ls.map(l => `<li><a href="#/leccion/${l.id}" class="${done[l.id] ? 'done' : ''}">
            <span class="dot">${done[l.id] ? ICONS.check : ''}</span>
            <span class="lt"><b>${esc(l.title)}</b><small>${esc(l.summary)}</small></span>
            <span class="mins">${l.minutes}′</span></a></li>`).join('')}
        </ol>
      </section>`;
    }).join('')}
    <p class="foot">Hecho para aprender a tu ritmo. Complementa, no sustituye, a un buen maestro.</p>`;
}

export function renderLesson(el, id) {
  const les = lessonById(id);
  if (!les) { location.hash = '#/'; return; }
  const idx = LESSONS.indexOf(les);
  const prev = LESSONS[idx - 1], next = LESSONS[idx + 1];
  const lv = LEVELS.find(l => l.id === les.level);
  const isDone = !!store().done[les.id];

  const blocks = les.body.map((b, i) => {
    if (typeof b === 'string') return md(b);
    if (b.abc) return `<div class="score-card" data-i="${i}">
        <div class="score-head"><h4>${esc(b.title || 'Ejercicio')}</h4><span class="tempo-badge">♩ = <b>${b.tempo || 80}</b></span></div>
        <div class="paper"><div class="abc"></div></div>
        <div class="score-tools">
          <button class="btn-round play" aria-label="Reproducir">${ICONS.play}</button>
          <label class="speed">Velocidad <input type="range" min="40" max="140" step="5" value="100"><output>100%</output></label>
          ${b.nopractice ? '' : `<a class="btn small ghost" href="#/practicar/ex/${b.exId}">${ICONS.mic} Practicar con micrófono</a>`}
        </div>
      </div>`;
    if (b.board) return `<figure class="board-card">${b.title ? `<figcaption>${esc(b.title)}</figcaption>` : ''}${boardSVG(b.board, { flats: b.flats })}</figure>`;
    if (b.anim) return illustration(b.anim);
    if (b.tool === 'tuner') return `<a class="tool-link" href="#/afinador">${ICONS.tuner}<span><b>Abrir el afinador</b><small>Afina con el micrófono o con tonos de referencia</small></span>${ICONS.next}</a>`;
    if (b.tool === 'metronome') return `<a class="tool-link" href="#/metronomo">${ICONS.metronome}<span><b>Abrir el metrónomo</b><small>Practica con un pulso constante</small></span>${ICONS.next}</a>`;
    if (b.quiz) return `<div class="quiz" data-i="${i}"><h4>Repaso rápido</h4>${b.quiz.map((q, qi) => `
        <div class="q" data-q="${qi}"><p>${esc(q.q)}</p><div class="opts">${q.options.map((o, oi) => `<button data-o="${oi}">${esc(o)}</button>`).join('')}</div></div>`).join('')}
        <p class="quiz-score"></p></div>`;
    return '';
  }).join('');

  el.innerHTML = `
    <header class="bar-top"><a href="#/" class="icon-btn" aria-label="Volver">${ICONS.back}</a><span>${esc(lv.name)}</span></header>
    <article class="lesson">
      <p class="eyebrow">Lección ${idx + 1} de ${LESSONS.length} · ${les.minutes} min</p>
      <h1>${esc(les.title)}</h1>
      <p class="lede">${esc(les.summary)}</p>
      <div class="goals"><h4>Al terminar podrás…</h4><ul>${les.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>
      ${blocks}
      <button class="btn wide ${isDone ? 'ghost' : ''}" id="doneBtn">${isDone ? `${ICONS.check} Lección terminada` : 'Marcar como terminada'}</button>
      <nav class="pager">
        ${prev ? `<a href="#/leccion/${prev.id}">‹ ${esc(prev.title)}</a>` : '<span></span>'}
        ${next ? `<a href="#/leccion/${next.id}">${esc(next.title)} ›</a>` : '<span></span>'}
      </nav>
    </article>`;

  // Partituras
  const players = [];
  $$('.score-card', el).forEach(card => {
    const b = les.body[+card.dataset.i];
    const abcEl = $('.abc', card);
    let data;
    try { data = renderAbc(abcEl, b.abc, b.tempo || 80); } catch (e) { abcEl.textContent = 'No se pudo dibujar la partitura.'; return; }
    const player = makePlayer(() => data.events);
    players.push(player);
    const btn = $('.play', card), range = $('input', card), outp = $('output', card), badge = $('.tempo-badge b', card);
    const tempo = () => Math.round((b.tempo || 80) * range.value / 100);
    range.oninput = () => { outp.textContent = range.value + '%'; badge.textContent = tempo(); };
    btn.onclick = () => {
      if (player.playing) { player.stop(); return; }
      players.forEach(p => p.stop());
      btn.innerHTML = ICONS.stop; btn.classList.add('on');
      player.play(tempo(), { end: () => { btn.innerHTML = ICONS.play; btn.classList.remove('on'); } });
    };
  });

  // Quizzes
  $$('.quiz', el).forEach(qz => {
    const b = les.body[+qz.dataset.i];
    let answered = 0, right = 0;
    $$('.q', qz).forEach(qd => {
      const q = b.quiz[+qd.dataset.q];
      $$('button', qd).forEach(btn => btn.onclick = () => {
        if (qd.classList.contains('answered')) return;
        qd.classList.add('answered');
        const ok = +btn.dataset.o === q.a;
        btn.classList.add(ok ? 'right' : 'wrong');
        if (!ok) $$('button', qd)[q.a].classList.add('right');
        answered++; if (ok) right++;
        if (answered === b.quiz.length) {
          $('.quiz-score', qz).textContent = right === b.quiz.length ? `¡Perfecto! ${right} de ${right}.` : `${right} de ${b.quiz.length} correctas.`;
          const key = `${les.id}-${qz.dataset.i}`;
          store().quiz[key] = Math.max(store().quiz[key] || 0, right); save();
        }
      });
    });
  });

  $('#doneBtn', el).onclick = () => {
    const now = !store().done[les.id];
    markDone(les.id, now);
    if (now) { toast('¡Lección terminada!'); if (next) setTimeout(() => location.hash = `#/leccion/${next.id}`, 500); else renderLesson(el, id); }
    else renderLesson(el, id);
  };

  return () => players.forEach(p => p.stop());
}
