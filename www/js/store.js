// Datos guardados en el teléfono (localStorage)
const KEY = 'arco.v1';

const DEFAULTS = {
  done: {},          // lecciones terminadas { id: fecha }
  quiz: {},          // mejores resultados de quizzes { id: aciertos }
  log: {},           // segundos practicados por día { 'AAAA-MM-DD': s }
  sessions: [],      // [{ date, secs, what }]
  stats: {},         // práctica con micrófono { exId: { best, last, date } }
  reading: { best: 0, total: 0, correct: 0 },
  tunedAt: 0,        // última vez que se afinó (ms)
  pages: {},         // página donde se quedó cada lección del libro
  bpm: 80,           // último tempo del metrónomo
  bestStreak: 0,     // racha más larga
  celebrated: [],    // hitos de racha ya celebrados
  reminders: { on: false, hour: 19, minute: 0, asked: false },
  settings: { names: 'es', a4: 440, level: 'principiante', goal: 20 },
};

let data;
function load() {
  try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { data = {}; }
  for (const k in DEFAULTS) if (data[k] === undefined) data[k] = structuredClone(DEFAULTS[k]);
  data.settings = { ...DEFAULTS.settings, ...data.settings };
}
load();

export function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }
export const store = () => data;
export const settings = () => data.settings;
export function setSetting(k, v) { data.settings[k] = v; save(); }

export const today = (d = new Date()) => {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};

export function addPractice(secs, what = 'Práctica') {
  if (secs < 1) return;
  setTimeout(() => window.dispatchEvent(new Event('arco:practice')), 0);
  const d = today();
  data.log[d] = (data.log[d] || 0) + secs;
  const last = data.sessions[data.sessions.length - 1];
  // une sesiones seguidas del mismo tipo en el mismo día
  if (last && last.date === d && last.what === what && Date.now() - (last.end || 0) < 10 * 60 * 1000) {
    last.secs += secs; last.end = Date.now();
  } else {
    data.sessions.push({ date: d, secs, what, end: Date.now() });
    if (data.sessions.length > 400) data.sessions.splice(0, data.sessions.length - 400);
  }
  save();
}

// un día cuenta para la racha con al menos 2 minutos de práctica
export const STREAK_SECS = 120;
export function streak() {
  let n = 0;
  const d = new Date();
  if (!(data.log[today(d)] >= STREAK_SECS)) d.setDate(d.getDate() - 1); // hoy aún no cuenta en contra
  while (data.log[today(d)] >= STREAK_SECS) { n++; d.setDate(d.getDate() - 1); }
  if (n > (data.bestStreak || 0)) { data.bestStreak = n; save(); }
  return n;
}

export function markDone(id, val = true) {
  if (val) data.done[id] = today(); else delete data.done[id];
  save();
}

export function resetAll() { localStorage.removeItem(KEY); load(); }

/** Cronómetro que suma tiempo de práctica mientras está activo */
export function practiceTimer(what) {
  let start = 0;
  return {
    start() { if (!start) start = Date.now(); },
    stop() { if (start) { addPractice(Math.round((Date.now() - start) / 1000), what); start = 0; } },
    get running() { return !!start; },
  };
}

/** Reemplaza todo el progreso por un respaldo */
export function importStore(obj) {
  localStorage.setItem(KEY, JSON.stringify(obj));
  load();
}
