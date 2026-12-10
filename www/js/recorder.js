// Grabaciones: se graba solo mientras tocas y se guardan las últimas en el teléfono (IndexedDB)
const MAX = 15;

export function canRecord() { return typeof MediaRecorder !== 'undefined'; }

/** Empieza a grabar el flujo del micrófono. Devuelve { stop(): Promise<Blob|null> } */
export function startRecording(stream) {
  if (!stream || !canRecord()) return { stop: async () => null, cancel() {} };
  const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  const mimeType = types.find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
  let rec;
  try { rec = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 96000 } : undefined); } catch (e) { return { stop: async () => null, cancel() {} }; }
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  rec.start(1000);
  const startedAt = Date.now();
  return {
    stop: () => new Promise((res) => {
      if (rec.state === 'inactive') return res(null);
      rec.onstop = () => res(chunks.length ? new Blob(chunks, { type: rec.mimeType || 'audio/webm' }) : null);
      try { rec.stop(); } catch (e) { res(null); }
    }),
    cancel() { try { if (rec.state !== 'inactive') rec.stop(); } catch (e) {} },
    get secs() { return Math.round((Date.now() - startedAt) / 1000); },
  };
}

let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open('arco-grabaciones', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('recs', { keyPath: 'id', autoIncrement: true });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('recs', mode); const st = t.objectStore('recs'); const out = fn(st); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error); }); };

export async function saveRecording(meta, blob) {
  if (!blob) return null;
  const id = await tx('readwrite', st => st.add({ ...meta, blob, date: Date.now() }));
  const all = await listRecordings();
  if (all.length > MAX) for (const r of all.slice(MAX)) await deleteRecording(r.id);
  return id;
}
export async function listRecordings() {
  const all = await tx('readonly', st => st.getAll());
  return (all || []).sort((a, b) => b.date - a.date);
}
export async function deleteRecording(id) { return tx('readwrite', st => st.delete(id)); }

/** Reproductor simple: toca un Blob y devuelve el elemento <audio> */
let current = null;
export function playBlob(blob, onEnd) {
  stopPlayback();
  const url = URL.createObjectURL(blob);
  const a = new Audio(url);
  a.onended = () => { URL.revokeObjectURL(url); current = null; onEnd && onEnd(); };
  a.play().catch(() => {});
  current = { a, url, onEnd };
  return a;
}
export function stopPlayback() {
  if (current) { try { current.a.pause(); } catch (e) {} URL.revokeObjectURL(current.url); const cb = current.onEnd; current = null; cb && cb(); }
}
