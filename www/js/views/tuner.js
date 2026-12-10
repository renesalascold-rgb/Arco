// Afinador automático: escucha solo, reconoce la cuerda y marca las que ya están afinadas
import { settings, store, save, practiceTimer } from '../store.js';
import { ICONS, $, $$, micErrorMessage } from '../ui.js';
import { STRINGS, stringName, noteName } from '../notes.js';
import { startMic, stopMic, readPitch, pitchSmoother, audioCtx, sustainTone, midiToFreq } from '../audio.js';

// posición de cada clavija sobre la foto de la voluta (en %)
const PEGS = { D: [25, 48, 'left'], G: [25, 72, 'left'], A: [85, 40, 'right'], E: [86, 63, 'right'] };
const TURN = '<svg viewBox="0 0 40 40"><path d="M20 4 A16 16 0 0 1 36 20"/><path d="M36 20 l-4 -6 M36 20 l5 -5"/></svg>';

export function tunerUI() {
  return `
    <div class="tuner-head">
      <img src="img/head.webp" alt="">
      ${STRINGS.map(s => { const [x, y, side] = PEGS[s.id]; return `<div class="peg ${side}" data-s="${s.id}" style="left:${x}%;top:${y}%"><span class="turn">${TURN}</span><b>${stringName(s)}</b></div>`; }).join('')}
    </div>
    <div class="tn-big"><span class="tn-note">—</span><sub class="tn-oct"></sub></div>
    <div class="pitch"><span class="fl">♭</span><div class="line"></div><div class="zone" style="width:10%"></div><div class="dot"></div><span class="sh">♯</span></div>
    <div class="hint">Toca una cuerda al aire</div>
    <div class="strings4">${STRINGS.map(s => `<button class="glass" data-s="${s.id}"><span class="ck">${ICONS.check}</span><b>${stringName(s)}</b><small>${s.id}${Math.floor(s.midi / 12) - 1}</small></button>`).join('')}</div>
    <p class="intro small" style="margin:4px 0 0">La = ${settings().a4} Hz · toca una cuerda para oír su nota</p>`;
}

/** Corre el afinador dentro de root. opts.onAllTuned() cuando las 4 cuerdas quedan afinadas. */
export function runTuner(root, opts = {}) {
  const q = (s) => root.querySelector(s);
  const qa = (s) => [...root.querySelectorAll(s)];
  let analyser = null, raf = 0, last = 0, display = 0, toneStop = null, toneBtn = null, destroyed = false;
  const tunedMs = { G: 0, D: 0, A: 0, E: 0 };
  const tuned = new Set();
  const smooth = pitchSmoother(7);
  let silent = 0;

  function mark(id) {
    tuned.add(id);
    qa(`[data-s="${id}"]`).forEach(e => e.classList.add('tuned'));
    if (navigator.vibrate) try { navigator.vibrate(20); } catch (e) {}
    if (tuned.size === 4) { store().tunedAt = Date.now(); save(); opts.onAllTuned && opts.onAllTuned(); }
  }

  function loop(ts) {
    raf = requestAnimationFrame(loop);
    const dt = last ? Math.min(100, ts - last) : 16; last = ts;
    if (!analyser) return;
    const r = readPitch(analyser);
    const f = smooth(r.freq > 0 && r.clarity > 0.8 && r.rms > 0.008 ? r.freq : 0);
    const pitch = q('.pitch'), hint = q('.hint');
    if (!f) {
      silent += dt;
      pitch.classList.remove('live', 'ok');
      qa('.peg').forEach(p => p.classList.remove('on', 'up', 'down'));
      if (silent > 1200) hint.textContent = tuned.size ? `Faltan ${4 - tuned.size} cuerdas` : 'Toca una cuerda al aire';
      hint.classList.remove('ok');
      return;
    }
    silent = 0;
    const a4 = settings().a4;
    const midiF = 69 + 12 * Math.log2(f / a4);
    // ¿cerca de una cuerda al aire?
    let near = null;
    for (const s of STRINGS) if (Math.abs(midiF - s.midi) < 2.5) near = s;
    const ref = near ? near.midi : Math.round(midiF);
    const cents = (midiF - ref) * 100;
    display = display * 0.55 + cents * 0.45;
    const ok = Math.abs(display) <= 5;
    q('.tn-note').textContent = noteName(ref);
    q('.tn-oct').textContent = Math.floor(ref / 12) - 1;
    pitch.classList.add('live'); pitch.classList.toggle('ok', ok);
    q('.pitch .dot').style.left = `${50 + Math.max(-50, Math.min(50, display))}%`;
    hint.classList.toggle('ok', ok);
    qa('.peg').forEach(p => p.classList.remove('on', 'up', 'down'));
    qa('.strings4 button').forEach(b => b.classList.toggle('near', near && b.dataset.s === near.id));
    if (near) {
      const peg = q(`.peg[data-s="${near.id}"]`);
      peg.classList.add('on');
      if (!ok) peg.classList.add(display < 0 ? 'up' : 'down');
      hint.textContent = ok ? `${stringName(near)} afinada` : display < 0 ? `${stringName(near)}: aprieta un poco (sube)` : `${stringName(near)}: afloja un poco (baja)`;
      if (Math.abs(display) <= 6) { tunedMs[near.id] += dt; if (tunedMs[near.id] > 900 && !tuned.has(near.id)) mark(near.id); }
      else tunedMs[near.id] = Math.max(0, tunedMs[near.id] - dt);
    } else {
      hint.textContent = `${noteName(ref)} ${display > 0 ? '+' : ''}${Math.round(display)}¢`;
    }
  }

  function stopTone() { if (toneStop) { toneStop(); toneStop = null; } if (toneBtn) toneBtn.classList.remove('playing'); toneBtn = null; }
  qa('.strings4 button').forEach(b => b.onclick = () => {
    const was = toneBtn === b; stopTone(); if (was) return;
    const s = STRINGS.find(x => x.id === b.dataset.s);
    toneStop = sustainTone(midiToFreq(s.midi, settings().a4)); toneBtn = b; b.classList.add('playing');
    setTimeout(() => { if (toneBtn === b) stopTone(); }, 4000);
  });

  async function start() {
    if (destroyed) return;
    try { audioCtx(); if (!analyser) analyser = await startMic(); if (!raf) raf = requestAnimationFrame(loop); }
    catch (e) { opts.onMicError && opts.onMicError(e); }
  }
  function destroy() { destroyed = true; cancelAnimationFrame(raf); stopTone(); if (analyser) { stopMic(); analyser = null; } }
  start();
  return { destroy, start, get tunedCount() { return tuned.size; } };
}

export function renderTuner(el) {
  const timer = practiceTimer('Afinación');
  el.innerHTML = `
    <section class="focus">
      <div class="focus-top"><button class="icon-btn" id="tnClose" aria-label="Cerrar">${ICONS.close}</button><span class="ttl">Afinador</span><span class="spacer"></span></div>
      <div class="focus-body" id="tnBody">${tunerUI()}</div>
    </section>`;
  $('#tnClose', el).onclick = () => history.length > 1 ? history.back() : (location.hash = '#/');
  const body = $('#tnBody', el);
  const t = runTuner(body, {
    onMicError: (e) => { body.insertAdjacentHTML('afterbegin', `<p class="mic-help">${micErrorMessage(e)}</p><button class="btn" id="tnRetry">${ICONS.mic} Permitir micrófono</button>`); $('#tnRetry', el).onclick = () => { $('#tnRetry', el).remove(); t.start(); }; },
    onAllTuned: () => {
      body.querySelector('.hint').insertAdjacentHTML('afterend', `<div class="tuned-all"><b>¡Violín afinado!</b><a class="btn" href="#/sesion">${ICONS.play} Iniciar práctica</a></div>`);
    },
  });
  timer.start();
  return () => { t.destroy(); timer.stop(); };
}
