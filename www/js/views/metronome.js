// Metrónomo con programador de audio (lookahead)
import { practiceTimer, store, save } from '../store.js';
import { ICONS, $, $$ } from '../ui.js';
import { audioCtx, click } from '../audio.js';

const TEMPO_NAMES = [[40, 'Grave'], [50, 'Largo'], [60, 'Adagio'], [72, 'Andante'], [96, 'Moderato'], [120, 'Allegro'], [156, 'Vivace'], [176, 'Presto'], [999, 'Prestissimo']];
const tempoName = (b) => TEMPO_NAMES.find(([t]) => b < t)[1];

const state = { bpm: store().bpm || 80, beats: 4, sub: 1, accent: true };

export function renderMetronome(el) {
  el.innerHTML = `
    <header class="bar-top"><a href="#/" class="icon-btn" aria-label="Volver">${ICONS.back}</a><span>Metrónomo</span></header>
    <section class="metro">
      <svg class="pendulum" viewBox="0 0 180 180"><path d="M60 170 L120 170 L104 20 L76 20 Z"/><g class="arm" id="mtArm"><line x1="90" y1="160" x2="90" y2="34"/><circle cx="90" cy="72" r="9"/></g></svg>
      <div class="beats" id="mtBeats"></div>
      <div class="bpm"><button class="icon-btn lg" id="mtMinus">−</button>
        <div><b id="mtBpm">${state.bpm}</b><small id="mtName">${tempoName(state.bpm)}</small></div>
        <button class="icon-btn lg" id="mtPlus">+</button></div>
      <input type="range" id="mtRange" min="30" max="250" value="${state.bpm}">
      <button class="btn wide big" id="mtGo">${ICONS.play} Iniciar</button>
      <button class="btn wide ghost" id="mtTap">Marcar el tempo (tap)</button>
      <h3 class="sec">Tiempos por compás</h3>
      <div class="seg glass" id="mtMeter">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button data-n="${n}" class="${n === state.beats ? 'on' : ''}">${n}</button>`).join('')}</div>
      <h3 class="sec">Subdivisión</h3>
      <div class="seg glass" id="mtSub">${[[1, '♩'], [2, '♫ 2'], [3, '3'], [4, '♬ 4']].map(([n, l]) => `<button data-n="${n}" class="${n === state.sub ? 'on' : ''}">${l}</button>`).join('')}</div>
      <label class="check"><input type="checkbox" id="mtAcc" ${state.accent ? 'checked' : ''}> Acentuar el primer tiempo</label>
      <p class="intro small">Consejo: aprende un pasaje lento y sube de 4 en 4 cuando te salga bien tres veces seguidas.</p>
    </section>`;

  let running = false, nextTime = 0, tick = 0, timerId = 0, taps = [];
  const visQueue = [];
  let raf = 0, swing = 24;
  const timer = practiceTimer('Metrónomo');

  function drawBeats() {
    $('#mtBeats', el).innerHTML = Array.from({ length: state.beats }, (_, i) => `<i class="${i === 0 && state.accent ? 'acc' : ''}"></i>`).join('');
  }
  function setBpm(v) {
    state.bpm = Math.max(30, Math.min(250, Math.round(v)));
    $('#mtBpm', el).textContent = state.bpm;
    $('#mtName', el).textContent = tempoName(state.bpm);
    $('#mtRange', el).value = state.bpm;
    store().bpm = state.bpm; save();
  }
  function schedule() {
    const c = audioCtx();
    const step = 60 / state.bpm / state.sub;
    while (nextTime < c.currentTime + 0.12) {
      const beatIdx = Math.floor(tick / state.sub) % state.beats;
      const isBeat = tick % state.sub === 0;
      const accent = isBeat ? (beatIdx === 0 && state.accent && state.beats > 1 ? 2 : 1) : 0;
      click(nextTime, accent);
      if (isBeat) visQueue.push({ t: nextTime, beat: beatIdx });
      nextTime += step; tick++;
    }
  }
  function draw() {
    raf = requestAnimationFrame(draw);
    const c = audioCtx();
    while (visQueue.length && visQueue[0].t <= c.currentTime) {
      const { beat } = visQueue.shift();
      $$('#mtBeats i', el).forEach((d, i) => d.classList.toggle('on', i === beat));
      const arm = $('#mtArm', el); swing = -swing; if (arm) { arm.style.transition = `transform ${60 / state.bpm}s ease-in-out`; arm.style.transform = `rotate(${swing}deg)`; }
    }
  }
  function start() {
    const c = audioCtx();
    running = true; tick = 0; nextTime = c.currentTime + 0.08; visQueue.length = 0;
    schedule();
    timerId = setInterval(schedule, 25);
    raf = requestAnimationFrame(draw);
    timer.start();
    $('#mtGo', el).innerHTML = `${ICONS.stop} Detener`; $('#mtGo', el).classList.add('on');
  }
  function stop() {
    running = false; clearInterval(timerId); cancelAnimationFrame(raf);
    $$('#mtBeats i', el).forEach(d => d.classList.remove('on'));
    timer.stop();
    const b = $('#mtGo', el); if (b) { b.innerHTML = `${ICONS.play} Iniciar`; b.classList.remove('on'); }
  }
  const restartIfRunning = () => { if (running) { stop(); start(); } };

  $('#mtGo', el).onclick = () => running ? stop() : start();
  $('#mtMinus', el).onclick = () => setBpm(state.bpm - 1);
  $('#mtPlus', el).onclick = () => setBpm(state.bpm + 1);
  $('#mtRange', el).oninput = (e) => setBpm(+e.target.value);
  $('#mtTap', el).onclick = () => {
    const now = performance.now();
    taps = taps.filter(t => now - t < 2500); taps.push(now);
    if (taps.length >= 2) {
      const iv = []; for (let i = 1; i < taps.length; i++) iv.push(taps[i] - taps[i - 1]);
      setBpm(60000 / (iv.reduce((a, b) => a + b, 0) / iv.length));
    }
  };
  $$('#mtMeter button', el).forEach(b => b.onclick = () => {
    $$('#mtMeter button', el).forEach(x => x.classList.toggle('on', x === b));
    state.beats = +b.dataset.n; drawBeats(); restartIfRunning();
  });
  $$('#mtSub button', el).forEach(b => b.onclick = () => {
    $$('#mtSub button', el).forEach(x => x.classList.toggle('on', x === b));
    state.sub = +b.dataset.n; restartIfRunning();
  });
  $('#mtAcc', el).onchange = (e) => { state.accent = e.target.checked; drawBeats(); };
  drawBeats();
  return () => stop();
}
