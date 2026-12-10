// Respaldo del progreso: exportar a un archivo (compartir a Drive, WhatsApp, correo…) e importarlo
import { store, importStore, today } from './store.js';

const P = () => window.Capacitor?.Plugins || {};
const native = () => !!window.Capacitor?.isNativePlatform?.();

export async function exportBackup() {
  const payload = { app: 'arco', version: 4, exportedAt: new Date().toISOString(), data: store() };
  const json = JSON.stringify(payload, null, 1);
  const name = `arco-respaldo-${today()}.json`;
  const { Filesystem, Share } = P();
  if (native() && Filesystem && Share) {
    const res = await Filesystem.writeFile({ path: name, data: json, directory: 'CACHE', encoding: 'utf8' });
    await Share.share({ title: 'Respaldo de Arco', text: 'Mi progreso en Arco', files: [res.uri], dialogTitle: 'Guardar respaldo en…' });
    return 'shared';
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  return 'downloaded';
}

/** Lee un archivo elegido por la persona. Devuelve un resumen o lanza un error con mensaje claro. */
export async function readBackup(file) {
  const text = await file.text();
  let obj;
  try { obj = JSON.parse(text); } catch (e) { throw new Error('El archivo no es un respaldo de Arco.'); }
  if (!obj || obj.app !== 'arco' || !obj.data || typeof obj.data.log !== 'object') throw new Error('El archivo no es un respaldo de Arco.');
  const d = obj.data;
  const mins = Math.round(Object.values(d.log || {}).reduce((a, b) => a + b, 0) / 60);
  return { obj, summary: `${Object.keys(d.done || {}).length} lecciones, ${mins} min practicados (${(obj.exportedAt || '').slice(0, 10)})` };
}

export function applyBackup(obj) { importStore(obj.data); }
