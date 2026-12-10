// Afinador
import { settings, setSetting, practiceTimer } from '../store.js';
import { ICONS, $, $$, toast, micErrorMessage } from '../ui.js';
import { STRINGS, stringName, noteName } from '../notes.js';
import { startMic, stopMic, readPitch, pitchSmoother, audioCtx, sustainTone, midiToFreq } from '../audio.js';
import { gaugeSVG } from './practice.js';

export function renderTuner(el) {
  el.innerHTML = `
    <header class="top"><div><p class="eyebrow">Afinador</p><h1>Afinar</h1></div></header>
    <section class="tuner">
      <div class="tn-note"><span id="tnNote">—</span><sub id="tnOct"></sub></div>
      <div class="gauge-wrap big">${gaugeSVG()}</div>
      <div class="tn-read"><b id="tnCents">&nbsp;</b><span id="tnHz">&nbsp;</span></div>
      <button class="btn wide" id="tnMic">${ICONS.mic} Activar micrófono</button>
      <h3 class="sec">Cuerdas · toca para escuchar la referencia</h3>
      <div class="strings">${STRINGS.map(s => `<button data-s="${s.id}"><b>${stringName(s)}</b><small>${s.id}${Math.floor(s.midi / 12) - 1}</small></button>`).join('')}</div>
      <div class="calib">
        <span>La de referencia</span>
        <button class="icon-btn sm" id="a4m">−</button><b id="a4v">${settings().a4} Hz</b><button class="icon-btn sm" id="a4p">+</button>
      </div>
      <p class="intro small">La mayoría de orquestas afinan entre 440 y 442 Hz. Usa la misma referencia que tu maestro o grupo.</p>
    </section>`;

  let analyser = null, raf = 0, toneStop = null, toneBtn = null;
  const smooth = pitchSmoother(7);
  const timer = practiceTimer('Afinación');
  let display = 0;

  function loop() {
    raf = requestAnimationFrame(loop);
    if (!analyser) return;
    const r = readPitch(analyser);
    const f = smooth(r.freq > 0 && r.clarity > 0.8 && r.rms > 0.008 ? r.freq : 0);
    const needle = $('#gNeedle', el), arc = $('.gauge', el);
    if (!f) {
      needle.classList.add('idle');
      return;
    }
    const a4 = settings().a4;
    const midiF = 69 + 12 * Math.log2(f / a4);
    const midi = Math.round(midiF);
    const cents = (midiF - midi) * 100;
    display = display * 0.6 + cents * 0.4;
    needle.classList.remove('idle');
    needle.style.transform = `rotate(${display * 1.2}deg)`;
    const ok = Math.abs(display) <= 5;
    arc.classList.toggle('ok', ok);
    $('#tnNote', el).textContent = noteName(midi);
    $('#tnOct', el).textContent = Math.floor(midi / 12) - 1;
    $('#tnCents', el).textContent = ok ? 'Afinado' : `${display > 0 ? '+' : ''}${Math.round(display)} cents · ${display > 0 ? 'baja un poco' : 'sube un poco'}`;
    $('#tnCents', el).className = ok ? 'ok' : '';
    $('#tnHz', el).textContent = `${f.toFixed(1)} Hz`;
    // cuerda cercana
    $$('.strings button', el).forEach(b => {
      const s = STRINGS.find(x => x.id === b.dataset.s);
      b.classList.toggle('near', Math.abs(midiF - s.midi) < 1);
      b.classList.toggle('tuned', Math.abs(midiF - s.midi) < 0.05);
    });
  }

  async function micToggle() {
    const btn = $('#tnMic', el);
    if (analyser) {
      stopMic(); analyser = null; timer.stop();
      btn.innerHTML = `${ICONS.mic} Activar micrófono`; btn.classList.remove('on');
      return;
    }
    try {
      audioCtx(); analyser = await startMic(); timer.start();
      btn.innerHTML = `${ICONS.stop} Detener micrófono`; btn.classList.add('on');
    } catch (e) { toast(micErrorMessage(e)); }
  }

  function stopTone() { if (toneStop) { toneStop(); toneStop = null; } if (toneBtn) toneBtn.classList.remove('playing'); toneBtn = null; }

  $('#tnMic', el).onclick = micToggle;
  $$('.strings button', el).forEach(b => b.onclick = () => {
    const was = toneBtn === b;
    stopTone();
    if (was) return;
    const s = STRINGS.find(x => x.id === b.dataset.s);
    toneStop = sustainTone(midiToFreq(s.midi, settings().a4));
    toneBtn = b; b.classList.add('playing');
  });
  const setA4 = (d) => { const v = Math.min(450, Math.max(430, settings().a4 + d)); setSetting('a4', v); $('#a4v', el).textContent = `${v} Hz`; if (toneBtn) toneBtn.click(); };
  $('#a4m', el).onclick = () => setA4(-1);
  $('#a4p', el).onclick = () => setA4(1);

  raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); stopTone(); if (analyser) stopMic(); timer.stop(); };
}
