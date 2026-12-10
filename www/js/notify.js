// Recordatorios de práctica con notificaciones locales (funcionan sin internet)
import { store, save, streak, today, STREAK_SECS } from './store.js';

const LN = () => window.Capacitor?.Plugins?.LocalNotifications;
export const notificationsAvailable = () => !!LN() && window.Capacitor?.isNativePlatform?.();

const DAILY = [
  ['Tu violín te espera', 'Diez minutos hoy valen más que una hora el domingo.'],
  ['Hora de practicar', 'Toca "Iniciar práctica" y la app hace el resto.'],
  ['Un poco cada día', 'Calienta con cuerdas al aire y una escala.'],
  ['¿Una pieza hoy?', 'Abre el repertorio y toca algo que te guste.'],
  ['Tus dedos lo recuerdan', 'Repasa la lección de ayer antes de seguir.'],
  ['Arco listo', 'Afina, respira y toca tu primera nota.'],
  ['La constancia suena bonito', 'Practica unos minutos y suma un día a tu racha.'],
];
const BASE_ID = 100, RISK_ID = 140;

let busy = null;
export function refreshReminders() {
  if (!notificationsAvailable()) return Promise.resolve();
  busy = (busy || Promise.resolve()).then(doRefresh).catch(() => {});
  return busy;
}

async function doRefresh() {
  const ln = LN();
  const r = store().reminders || {};
  const pending = await ln.getPending();
  const ours = (pending.notifications || []).filter(n => n.id >= BASE_ID && n.id <= RISK_ID).map(n => ({ id: n.id }));
  if (ours.length) await ln.cancel({ notifications: ours });
  if (!r.on) return;

  const now = new Date();
  const practiced = (store().log[today()] || 0) >= STREAK_SECS;
  const n = streak();
  const list = [];
  for (let k = 0; k < 14; k++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k, r.hour, r.minute, 0);
    if (at <= now) continue;
    if (k === 0 && practiced) continue; // hoy ya practicó
    let [title, body] = DAILY[(at.getDate() + k) % DAILY.length];
    if (k === 0 && n > 0) { title = `🔥 Racha de ${n} ${n === 1 ? 'día' : 'días'}`; body = 'Practica 2 minutos hoy para no perderla.'; }
    if (k === 1 && n > 0 && practiced) { title = `🔥 ${n + 0} días seguidos`; body = 'Mañana puedes llegar a ' + (n + 1) + '. ¡Vamos!'; }
    list.push({ id: BASE_ID + k, title, body, channelId: 'practica', schedule: { at, allowWhileIdle: true }, extra: { go: '#/sesion' } });
  }
  // último aviso de la noche si la racha está en riesgo
  const late = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 21, 30, 0);
  if (n > 0 && !practiced && late > now && (r.hour * 60 + r.minute) < 21 * 60) {
    list.push({ id: RISK_ID, title: '⏳ Tu racha termina hoy', body: `Llevas ${n} ${n === 1 ? 'día' : 'días'}. Dos minutos bastan para mantenerla.`, channelId: 'practica', schedule: { at: late, allowWhileIdle: true }, extra: { go: '#/sesion' } });
  }
  if (list.length) await ln.schedule({ notifications: list });
}

/** Pide permiso y activa el recordatorio diario. Devuelve true si quedó activo. */
export async function enableReminders(hour, minute) {
  if (!notificationsAvailable()) return false;
  const ln = LN();
  let p = await ln.checkPermissions();
  if (p.display !== 'granted') p = await ln.requestPermissions();
  const r = store().reminders; r.asked = true;
  if (p.display !== 'granted') { save(); return false; }
  if (hour !== undefined) { r.hour = hour; r.minute = minute || 0; }
  r.on = true; save();
  await refreshReminders();
  return true;
}

export async function disableReminders() {
  store().reminders.on = false; save();
  await refreshReminders();
}

export async function initReminders() {
  if (!notificationsAvailable()) return;
  const ln = LN();
  try {
    await ln.createChannel({ id: 'practica', name: 'Recordatorios de práctica', description: 'Avisos para practicar y cuidar tu racha', importance: 4, visibility: 1, vibration: true });
  } catch (e) {}
  ln.addListener('localNotificationActionPerformed', (a) => {
    const go = a?.notification?.extra?.go;
    if (go) location.hash = go;
  });
  let t = 0;
  window.addEventListener('arco:practice', () => { clearTimeout(t); t = setTimeout(refreshReminders, 1500); });
  refreshReminders();
}
