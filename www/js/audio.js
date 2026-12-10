// Audio: contexto, violín con muestras reales (VSCO‑2, CC0), metrónomo, micrófono y detección de tono (YIN)

let ctx = null;
export function audioCtx() {
  if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); loadSamples(); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export const midiToFreq = (m, a4 = 440) => a4 * Math.pow(2, (m - 69) / 12);
export const freqToMidi = (f, a4 = 440) => 69 + 12 * Math.log2(f / a4);

// ── Cadena de salida ──────────────────────────────────────────
// fuentes → escenario (stage) → seco + reverberación → compresor → bocinas
// "hushAll" desconecta el escenario: todo lo programado se calla al instante.
let master = null, reverbIn = null, stage = null;

function impulse(c, secs = 1.8, decay = 3.2) {
  const len = Math.floor(c.sampleRate * secs);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * (i < 200 ? i / 200 : 1);
  }
  return buf;
}

function chain() {
  const c = audioCtx();
  if (!master) {
    master = c.createGain(); master.gain.value = 0.85;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -12; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.2;
    master.connect(comp).connect(c.destination);
    const conv = c.createConvolver(); conv.buffer = impulse(c);
    const wet = c.createGain(); wet.gain.value = 0.22;
    const tone = c.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 5000;
    reverbIn = c.createGain();
    reverbIn.connect(tone).connect(conv).connect(wet).connect(master);
  }
  if (!stage) {
    stage = c.createGain();
    stage.connect(master); stage.connect(reverbIn);
  }
  return stage;
}

/** Un bus propio (por reproductor). bus.kill() lo calla aunque tenga notas programadas. */
export function makeBus() {
  const c = audioCtx();
  const g = c.createGain();
  g.connect(chain());
  g.kill = () => { try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, 0.015); setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 120); } catch (e) {} };
  return g;
}

/** Silencia todo lo que esté sonando o programado (al cambiar de pantalla o salir de la app). */
export function hushAll() {
  if (!ctx || !stage) return;
  const old = stage; stage = null;
  try { old.gain.setTargetAtTime(0, ctx.currentTime, 0.012); } catch (e) {}
  setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 100);
}

// ── Muestras ─────────────────────────────────────────────────
// nota midi → [archivo, afinación medida de la grabación en cents]
const SAMPLES = [[55, 'G3', -1.1], [57, 'A3', 0.1], [60, 'C4', 2.5], [64, 'E4', 6.9], [67, 'G4', 3.8], [69, 'A4', 9.6], [72, 'C5', 5.0], [76, 'E5', 12.8],
  [79, 'G5', 6.0], [81, 'A5', -2.3], [84, 'C6', -7.2], [88, 'E6', 23.9], [91, 'G6', 16.5], [93, 'A6', 11.2], [96, 'C7', 10.1]];
const buffers = {};
// piano vertical (VSCO‑2, Ivy Audio): una muestra cada 4 semitonos
const PIANO = [33, 37, 41, 45, 49, 53, 57, 61, 65, 69, 73, 77];
let loading = null;
export function loadSamples() {
  if (loading) return loading;
  const c = ctx;
  const get = (url) => fetch(url).then(r => r.arrayBuffer()).then(a => new Promise((res, rej) => c.decodeAudioData(a, res, rej)));
  loading = Promise.all([
    ...SAMPLES.map(([m, n]) => get(`snd/vln_${n}.ogg`).then(b => { buffers[m] = b; }).catch(() => {})),
    ...['v1', 'v2', 'v3'].map(v => get(`snd/clave_${v}.ogg`).then(b => { buffers['clave_' + v] = b; }).catch(() => {})),
    ...PIANO.map(m => get(`snd/pno_${m}.ogg`).then(b => { buffers['pno_' + m] = b; }).catch(() => {})),
  ]);
  return loading;
}
export const samplesReady = () => SAMPLES.every(([m]) => buffers[m]);

function nearestSample(midi) {
  let best = SAMPLES[0];
  for (const s of SAMPLES) if (Math.abs(s[0] - midi) < Math.abs(best[0] - midi) || (Math.abs(s[0] - midi) === Math.abs(best[0] - midi) && s[0] < midi)) best = s;
  return best;
}

/** Toca una nota. when y dur en segundos (tiempo del AudioContext). Devuelve función stop. */
export function playNote(freq, when, dur, { vol = 0.9, bus = null } = {}) {
  const c = audioCtx();
  const t0 = Math.max(when, c.currentTime);
  const midi = freqToMidi(freq);
  const [sm, , tune] = nearestSample(midi);
  const buf = buffers[sm];
  if (!buf) return synthNote(freq, t0, dur, { bus });
  const src = c.createBufferSource();
  src.buffer = buf;
  // corrige la afinación de la grabación y transpone a la nota pedida
  src.playbackRate.value = Math.pow(2, (midi - sm - tune / 100) / 12);
  const g = c.createGain();
  const rel = Math.min(0.25, Math.max(0.06, dur * 0.25));
  const end = t0 + Math.min(dur, 6.5);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.setValueAtTime(vol, Math.max(t0 + 0.02, end - rel));
  g.gain.linearRampToValueAtTime(0, end);
  src.connect(g).connect(bus || chain());
  src.start(t0, 0.02);
  src.stop(end + 0.05);
  return () => { try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, 0.02); } catch (e) {} };
}

// Respaldo: sintetizador suave (si las muestras no cargaron)
function synthNote(freq, t0, dur, { bus } = {}) {
  const c = audioCtx();
  const osc = c.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = freq;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(3200, freq * 5); lp.Q.value = 0.5;
  const g = c.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(0.18, t0 + 0.06);
  g.gain.setValueAtTime(0.16, t0 + Math.max(0.07, dur - 0.1));
  g.gain.linearRampToValueAtTime(0, t0 + dur);
  osc.connect(lp).connect(g).connect(bus || chain());
  osc.start(t0); osc.stop(t0 + dur + 0.05);
  return () => { try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, 0.02); } catch (e) {} };
}

/** Nota de piano (acompañamiento) */
export function playPiano(midi, when, dur, { vol = 0.5, bus = null } = {}) {
  const c = audioCtx();
  const t0 = Math.max(when, c.currentTime);
  let sm = PIANO[0];
  for (const m of PIANO) if (Math.abs(m - midi) < Math.abs(sm - midi)) sm = m;
  const buf = buffers['pno_' + sm];
  const g = c.createGain();
  const end = t0 + Math.min(Math.max(dur, 0.15), 3.2);
  g.gain.setValueAtTime(vol, t0);
  g.gain.setValueAtTime(vol, Math.max(t0, end - 0.12));
  g.gain.linearRampToValueAtTime(0, end);
  g.connect(bus || chain());
  if (buf) {
    const src = c.createBufferSource(); src.buffer = buf;
    src.playbackRate.value = Math.pow(2, (midi - sm) / 12);
    src.connect(g); src.start(t0); src.stop(end + 0.05);
  } else {
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = midiToFreq(midi);
    const e = c.createGain(); e.gain.setValueAtTime(0.3, t0); e.gain.exponentialRampToValueAtTime(0.01, end);
    o.connect(e).connect(g); o.start(t0); o.stop(end + 0.05);
  }
}

/** Tono de referencia limpio (sin vibrato) para afinar. Devuelve stop(). */
export function sustainTone(freq, bus = null) {
  const c = audioCtx();
  const t0 = c.currentTime + 0.01;
  const g = c.createGain();
  const mk = (mult, amp) => { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = freq * mult; const a = c.createGain(); a.gain.value = amp; o.connect(a).connect(g); o.start(t0); return o; };
  const oscs = [mk(1, 0.6), mk(2, 0.22), mk(3, 0.12), mk(4, 0.06), mk(5, 0.04)];
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.32, t0 + 0.15);
  g.connect(bus || chain());
  return () => { try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, 0.05); oscs.forEach(o => o.stop(c.currentTime + 0.3)); } catch (e) {} };
}

/** Golpe del metrónomo: claves reales (acento = 2, pulso = 1, subdivisión = 0) */
export function click(when, accent = 0, bus = null) {
  const c = audioCtx();
  const buf = buffers['clave_' + (accent === 2 ? 'v3' : accent === 1 ? 'v2' : 'v1')];
  const g = c.createGain();
  g.gain.value = accent === 2 ? 1 : accent === 1 ? 0.75 : 0.4;
  g.connect(bus || chain());
  if (buf) {
    const s = c.createBufferSource(); s.buffer = buf;
    if (accent === 2) s.playbackRate.value = 1.12;
    s.connect(g); s.start(when);
    return;
  }
  // respaldo: bloque de madera sintetizado
  const o = c.createOscillator(), e = c.createGain();
  o.type = 'triangle'; o.frequency.value = accent === 2 ? 1650 : accent === 1 ? 1200 : 900;
  e.gain.setValueAtTime(0.5, when); e.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
  o.connect(e).connect(g); o.start(when); o.stop(when + 0.06);
}

/** Campanita suave para logros */
export function chime(bus = null) {
  const c = audioCtx();
  const t0 = c.currentTime + 0.02;
  [[1318.5, 0], [1975.5, 0.09]].forEach(([f, d]) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t0 + d); g.gain.linearRampToValueAtTime(0.16, t0 + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.9);
    o.connect(g).connect(bus || chain()); o.start(t0 + d); o.stop(t0 + d + 1);
  });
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

/** El flujo del micrófono (para grabar) */
export const getMicStream = () => micStream;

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
