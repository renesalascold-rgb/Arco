// Audio: contexto, sintetizador tipo violín, micrófono y detección de tono (YIN)

let ctx = null;
export function audioCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export const midiToFreq = (m, a4 = 440) => a4 * Math.pow(2, (m - 69) / 12);
export const freqToMidi = (f, a4 = 440) => 69 + 12 * Math.log2(f / a4);

// ── Sintetizador ──────────────────────────────────────────────
let master = null;
function out() {
  const c = audioCtx();
  if (!master) {
    master = c.createGain();
    master.gain.value = 0.7;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp).connect(c.destination);
  }
  return master;
}

// Tabla de onda con armónicos parecidos a una cuerda frotada
let wave = null;
function violinWave(c) {
  if (wave) return wave;
  const n = 24, real = new Float32Array(n), imag = new Float32Array(n);
  for (let k = 1; k < n; k++) imag[k] = (1 / k) * (k % 2 ? 1 : 0.78) * (k > 8 ? 0.7 : 1);
  wave = c.createPeriodicWave(real, imag);
  return wave;
}

/** Toca una nota. when y dur en segundos (tiempo del AudioContext). Devuelve función stop. */
export function playNote(freq, when, dur, { vol = 0.32, vibrato = true } = {}) {
  const c = audioCtx();
  const t0 = Math.max(when, c.currentTime);
  const osc = c.createOscillator();
  osc.setPeriodicWave(violinWave(c));
  osc.frequency.value = freq;

  // vibrato que entra después del ataque
  const lfo = c.createOscillator(), lfoGain = c.createGain();
  lfo.frequency.value = 5.6;
  lfoGain.gain.setValueAtTime(0, t0);
  if (vibrato && dur > 0.35) lfoGain.gain.linearRampToValueAtTime(freq * 0.0045, t0 + Math.min(0.45, dur * 0.6));
  lfo.connect(lfoGain).connect(osc.frequency);

  // cuerpo: resonancias del violín
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; lp.Q.value = 0.6;
  const body1 = c.createBiquadFilter(); body1.type = 'peaking'; body1.frequency.value = 480; body1.gain.value = 5; body1.Q.value = 1.2;
  const body2 = c.createBiquadFilter(); body2.type = 'peaking'; body2.frequency.value = 2900; body2.gain.value = 4; body2.Q.value = 1.5;
  const g = c.createGain();
  const att = Math.min(0.07, dur * 0.3), rel = Math.min(0.12, dur * 0.3);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + att);
  g.gain.setValueAtTime(vol * 0.92, t0 + Math.max(att, dur - rel));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

  osc.connect(lp).connect(body1).connect(body2).connect(g).connect(out());
  osc.start(t0); lfo.start(t0);
  osc.stop(t0 + dur + 0.05); lfo.stop(t0 + dur + 0.05);
  return () => { try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0.0001, c.currentTime, 0.03); osc.stop(c.currentTime + 0.15); lfo.stop(c.currentTime + 0.15); } catch (e) {} };
}

/** Tono sostenido de referencia (afinador). Devuelve stop(). */
export function sustainTone(freq) {
  const c = audioCtx();
  return playNote(freq, c.currentTime, 30, { vol: 0.28, vibrato: false });
}

/** Click del metrónomo */
export function click(when, accent = 0) {
  const c = audioCtx();
  const o = c.createOscillator(), g = c.createGain();
  o.type = 'square';
  o.frequency.value = accent === 2 ? 1760 : accent === 1 ? 1250 : 900;
  const v = accent === 2 ? 0.5 : accent === 1 ? 0.32 : 0.18;
  g.gain.setValueAtTime(v, when);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.035);
  o.connect(g).connect(out());
  o.start(when); o.stop(when + 0.05);
}

// ── Micrófono ────────────────────────────────────────────────
let micStream = null, micSource = null, analyser = null, micUsers = 0;

export async function startMic() {
  const c = audioCtx();
  if (!micStream) {
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    micSource = c.createMediaStreamSource(micStream);
    analyser = c.createAnalyser();
    analyser.fftSize = 2048;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 150;
    micSource.connect(hp).connect(analyser);
  }
  micUsers++;
  return analyser;
}

export function stopMic() {
  micUsers = Math.max(0, micUsers - 1);
  if (micUsers === 0 && micStream) {
    micStream.getTracks().forEach(t => t.stop());
    try { micSource.disconnect(); } catch (e) {}
    micStream = null; micSource = null; analyser = null;
  }
}

const buf = new Float32Array(2048);
/** Lee el micrófono y devuelve { freq, rms, clarity } o freq = 0 si no hay tono claro */
export function readPitch(an) {
  an.getFloatTimeDomainData(buf);
  return detectPitch(buf, audioCtx().sampleRate);
}

/** YIN simplificado. Rango útil del violín: ~180 Hz a ~3500 Hz */
export function detectPitch(data, sr) {
  const N = data.length;
  let rms = 0;
  for (let i = 0; i < N; i++) rms += data[i] * data[i];
  rms = Math.sqrt(rms / N);
  if (rms < 0.006) return { freq: 0, rms, clarity: 0 };

  const W = Math.floor(N / 2);
  const minLag = Math.floor(sr / 3600), maxLag = Math.min(W - 1, Math.floor(sr / 170));
  const d = new Float32Array(maxLag + 2);
  for (let tau = 1; tau <= maxLag + 1; tau++) {
    let s = 0;
    for (let i = 0; i < W; i++) { const x = data[i] - data[i + tau]; s += x * x; }
    d[tau] = s;
  }
  // diferencia normalizada acumulada
  const cm = new Float32Array(maxLag + 2); cm[0] = 1;
  let run = 0;
  for (let tau = 1; tau <= maxLag + 1; tau++) { run += d[tau]; cm[tau] = d[tau] * tau / (run || 1); }

  const TH = 0.15;
  let tau = -1;
  for (let t = Math.max(2, minLag); t <= maxLag; t++) {
    if (cm[t] < TH) {
      while (t + 1 <= maxLag && cm[t + 1] < cm[t]) t++;
      tau = t; break;
    }
  }
  if (tau < 0) {
    // sin cruce del umbral: toma el mínimo global si es razonable
    let best = Math.max(2, minLag);
    for (let t = best; t <= maxLag; t++) if (cm[t] < cm[best]) best = t;
    if (cm[best] > 0.3) return { freq: 0, rms, clarity: 1 - cm[best] };
    tau = best;
  }
  // interpolación parabólica sobre la diferencia sin normalizar
  const interp = (dm, dc, dp) => { const den = dm - 2 * dc + dp; const sh = den ? 0.5 * (dm - dp) / den : 0; return Math.abs(sh) > 1 ? 0 : sh; };
  let period = tau + interp(d[tau - 1], d[tau], d[tau + 1]);
  // refinamiento: mide varios periodos seguidos (mucha más precisión en notas agudas)
  const diffAt = (lag) => { let s = 0; for (let i = 0; i < W; i++) { const x = data[i] - data[i + lag]; s += x * x; } return s; };
  for (let k = 2; period * k + 3 < W; k *= 2) {
    const L0 = Math.round(period * k);
    let bestL = L0, bestV = Infinity;
    const vals = {};
    for (let L = L0 - 2; L <= L0 + 2; L++) { vals[L] = diffAt(L); if (vals[L] < bestV) { bestV = vals[L]; bestL = L; } }
    const dm = vals[bestL - 1] ?? diffAt(bestL - 1), dp = vals[bestL + 1] ?? diffAt(bestL + 1);
    period = (bestL + interp(dm, bestV, dp)) / k;
  }
  const freq = sr / period;
  if (freq < 170 || freq > 3300) return { freq: 0, rms, clarity: 0 };
  return { freq, rms, clarity: 1 - cm[tau] };
}

/** Suavizador de tono: mediana de las últimas lecturas */
export function pitchSmoother(n = 5) {
  const hist = [];
  return (f) => {
    if (!f) { hist.length = 0; return 0; }
    hist.push(f); if (hist.length > n) hist.shift();
    const s = [...hist].sort((x, y) => x - y);
    return s[Math.floor(s.length / 2)];
  };
}
