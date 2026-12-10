// Mantener la pantalla encendida mientras practicas
let want = false, lock = null;
const plugin = () => window.Capacitor?.Plugins?.KeepAwake;

export async function setAwake(on) {
  want = on;
  const p = plugin();
  try {
    if (p) { await (on ? p.keepAwake() : p.allowSleep()); return; }
    if (on && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
    if (!on && lock) { await lock.release(); lock = null; }
  } catch (e) {}
}

// el bloqueo web se pierde al cambiar de app: se pide otra vez al volver
document.addEventListener('visibilitychange', () => { if (!document.hidden && want) setAwake(true); });
