// Motor de práctica automática: escucha, compara y avanza sola por la partitura
import { renderAbc, practiceTargets, highlight } from './score.js';
import { startMic, stopMic, readPitch, pitchSmoother, midiToFreq, playNote, audioCtx } from './audio.js';
import { noteName, fingering, keyUsesFlats, stringById, stringName } from './notes.js';
import { boardSVG } from './fingerboard.js';
import { settings, store, save, today } from './store.js';

export const DIFFICULTY = {
  principiante: { tol: 25, hold: 250, label: 'Principiante' },
  intermedio: { tol: 15, hold: 300, label: 'Intermedio' },
  avanzado: { tol: 8, hold: 350, label: 'Avanzado' },
};

const C = 2 * Math.PI * 46;

export function exerciseUI() {
  return `
    <div class="focus-paper paper"><div class="abc"></div></div>
    <div class="dial">
      <div class="dial-glow"></div>
      <svg class="dial-ring" viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="46"/><circle class="prog" cx="50" cy="50" r="46" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>
      <div class="dial-face"><span class="count"></span><span class="note">—</span><span class="sub"></span></div>
    </div>
    <div class="pitch"><span class="fl">♭</span><div class="line"></div><div class="zone"></div><div class="dot"></div><span class="sh">♯</span></div>
    <div class="hint"></div>
    <div class="stuck-slot"></div>`;
}

/**
 * Monta y corre un ejercicio dentro de root (que ya contiene exerciseUI()).
 * opts: onDone(result), onProgress(frac), onMicError(err)
 */
export function runExercise(root, ex, opts = {}) {
  const q = (s) => root.querySelector(s);
  const flats = keyUsesFlats(ex.abc);
  const { events } = renderAbc(q('.abc'), ex.abc, ex.tempo || 80, { measuresPerLine: 3, staffwidth: 440 });
  const targets = practiceTargets(events);
  const diff = () => DIFFICULTY[settings().level] || DIFFICULTY.principiante;
  q('.pitch .zone').style.width = `${(diff().tol / 50) * 50}%`;

  let i = 0, analyser = null, raf = 0, last = 0, running = false, destroyed = false;
  let hold = 0, needRelease = false, prevMidi = null, peakRms = 0, releaseRms = 0;
  let noteStart = 0, centsAcc = [], results = [], hinted = false, silentMs = 0;
  const smooth = pitchSmoother(5);
  const startedAt = Date.now();

  function scrollTo(el) {
    const paper = q('.focus-paper');
    if (!el || !paper) return;
    const pr = paper.getBoundingClientRect(), r = el.getBoundingClientRect();
    const y = r.top - pr.top + paper.scrollTop - pr.height * 0.3;
    paper.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }

  function showTarget() {
    root.querySelectorAll('.abc-target').forEach(e => e.classList.remove('abc-target'));
    q('.stuck-slot').innerHTML = '';
    if (i >= targets.length) return;
    const t = targets[i];
    highlight(t.elements, true, 'abc-target');
    scrollTo(t.elements[0]);
    q('.count').textContent = `${i + 1} / ${targets.length}`;
    q('.note').innerHTML = `${noteName(t.midi, { flats })}<sub>${Math.floor(t.midi / 12) - 1}</sub>`;
    const f = fingering(t.midi);
    let sub = '';
    if (f) {
      const sName = stringName(stringById(f.string));
      sub = f.finger === null ? `Cuerda ${sName} · ${f.pos}ª posición` : f.finger === 0 ? `Cuerda ${sName} al aire` : `Cuerda ${sName} · dedo ${f.finger}`;
    }
    q('.sub').textContent = sub;
    hold = 0; centsAcc = []; noteStart = performance.now(); hinted = false;
    setRing(0); setPitch(null);
    opts.onProgress && opts.onProgress(i / targets.length);
  }

  function setRing(frac) { q('.dial-ring .prog').style.strokeDashoffset = C * (1 - Math.min(1, frac)); }
  function setPitch(cents, heard) {
    const p = q('.pitch'), dial = q('.dial'), hint = q('.hint');
    if (cents === null) { p.classList.remove('live', 'ok'); dial.classList.remove('ok'); return; }
    const tol = diff().tol;
    const ok = Math.abs(cents) <= tol;
    p.classList.add('live'); p.classList.toggle('ok', ok); dial.classList.toggle('ok', ok);
    const c = Math.max(-50, Math.min(50, cents));
    q('.pitch .dot').style.left = `${50 + c}%`;
    hint.classList.toggle('ok', ok);
    hint.textContent = Math.abs(cents) > 150 ? (Math.abs(Math.abs(cents) - 1200) < 80 ? 'Misma nota, otra octava' : `Estás tocando ${noteName(heard, { flats })}`) : ok ? '¡Así! Sostenla' : cents > 0 ? 'Un poco más bajo ↓' : 'Un poco más alto ↑';
  }

  function loop(ts) {
    raf = requestAnimationFrame(loop);
    const dt = last ? Math.min(100, ts - last) : 16; last = ts;
    if (!analyser || !running || i >= targets.length) return;
    const r = readPitch(analyser);
    const valid = r.freq > 0 && r.clarity > 0.82 && r.rms > 0.01;
    const f = smooth(valid ? r.freq : 0);
    const t = targets[i];
    const a4 = settings().a4;
    const waited = performance.now() - noteStart;

    // pistas automáticas cuando una nota cuesta
    if (!hinted && waited > 7000) {
      hinted = true;
      const c = audioCtx(); playNote(midiToFreq(t.midi, a4), c.currentTime + 0.02, 1.2);
      const fg = fingering(t.midi);
      if (fg && fg.semi <= 14) q('.stuck-slot').innerHTML = `<div class="stuck-board">${boardSVG([{ string: fg.string, semi: fg.semi, label: fg.finger ?? '' }], { highlight: true, flats })}</div>`;
      q('.hint').textContent = 'Escucha la nota y búscala aquí';
    }
    if (waited > 20000) { skip(); return; }

    if (needRelease) {
      const prevF = midiToFreq(prevMidi, a4);
      if (!f || Math.abs(1200 * Math.log2(f / prevF)) > 80 || r.rms < releaseRms) needRelease = false;
      else return;
    }
    if (!f) {
      hold = Math.max(0, hold - dt * 2); setRing(hold / diff().hold); setPitch(null);
      silentMs += dt;
      if (!hinted && silentMs > 1500) q('.hint').textContent = i === 0 ? 'Toca la primera nota' : '';
      return;
    }
    silentMs = 0;
    const cents = 1200 * Math.log2(f / midiToFreq(t.midi, a4));
    setPitch(cents, 69 + 12 * Math.log2(f / a4));
    if (Math.abs(cents) <= diff().tol) { hold += dt; centsAcc.push(Math.abs(cents)); peakRms = Math.max(peakRms, r.rms); }
    else hold = Math.max(0, hold - dt * 1.5);
    setRing(hold / diff().hold);
    if (hold >= diff().hold) success();
  }

  function success() {
    const t = targets[i];
    const avg = centsAcc.reduce((a, b) => a + b, 0) / (centsAcc.length || 1);
    results.push({ midi: t.midi, ms: performance.now() - noteStart, cents: avg });
    highlight(t.elements, false, 'abc-target');
    highlight(t.elements, true, 'abc-ok');
    prevMidi = t.midi; needRelease = true; releaseRms = peakRms * 0.55; peakRms = 0;
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {}
    i++;
    if (i >= targets.length) finish(); else showTarget();
  }

  function skip() {
    if (i >= targets.length) return;
    results.push({ midi: targets[i].midi, ms: 20000, cents: 25, skipped: true });
    highlight(targets[i].elements, false, 'abc-target');
    prevMidi = targets[i].midi; needRelease = false;
    i++; if (i >= targets.length) finish(); else showTarget();
  }

  function finish() {
    running = false;
    const avgC = results.reduce((a, r) => a + r.cents, 0) / (results.length || 1);
    const quick = results.filter(r => r.ms < 2500).length;
    const skipped = results.filter(r => r.skipped).length;
    const score = Math.max(0, Math.round((quick / (results.length || 1)) * 70 + Math.max(0, 30 - avgC) - skipped * 3));
    const stars = score >= 85 ? 3 : score >= 60 ? 2 : 1;
    const worst = [...results].sort((a, b) => b.ms - a.ms).slice(0, 3).filter(r => r.ms > 2500).map(r => `${noteName(r.midi, { flats })}${Math.floor(r.midi / 12) - 1}`);
    if (ex.id) {
      const st = store().stats[ex.id] || { best: 0 };
      store().stats[ex.id] = { best: Math.max(st.best || 0, score), last: score, date: today() };
      save();
    }
    opts.onProgress && opts.onProgress(1);
    opts.onDone && opts.onDone({ score, stars, avgCents: avgC, notes: results.length, secs: Math.round((Date.now() - startedAt) / 1000), worst });
  }

  async function start() {
    if (destroyed) return;
    try {
      audioCtx();
      if (!analyser) analyser = await startMic();
      running = true;
      if (!raf) raf = requestAnimationFrame(loop);
    } catch (e) { opts.onMicError && opts.onMicError(e); }
  }
  function pause() { running = false; setPitch(null); }
  function destroy() {
    destroyed = true; running = false;
    cancelAnimationFrame(raf);
    if (analyser) { stopMic(); analyser = null; }
  }

  if (!targets.length) { setTimeout(() => opts.onDone && opts.onDone({ score: 100, stars: 3, avgCents: 0, notes: 0, secs: 0, worst: [] }), 400); }
  else showTarget();
  return { start, pause, destroy, skip, get total() { return targets.length; } };
}

export function starsHTML(n) {
  const s = '<svg viewBox="0 0 24 24"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>';
  return `<div class="stars">${[1, 2, 3].map(k => s.replace('<svg', `<svg class="${k <= n ? 'on' : ''}"`)).join('')}</div>`;
}
