// Ajustes
import { settings, setSetting, resetAll, save } from '../store.js';
import { $, toast, ICONS } from '../ui.js';
import { DIFFICULTY } from '../engine.js';
import { store } from '../store.js';
import { exportBackup, readBackup, applyBackup } from '../backup.js';
import { notificationsAvailable, enableReminders, disableReminders, refreshReminders } from '../notify.js';

export function renderSettings(el) {
  const st = settings();
  const opt = (arr, v) => arr.map(([val, lab]) => `<option value="${val}" ${String(val) === String(v) ? 'selected' : ''}>${lab}</option>`).join('');
  el.innerHTML = `
    <header class="top"><div><p class="eyebrow">Arco</p><h1>Ajustes</h1></div></header>
    <h3 class="sec">Recordatorios</h3>
    <div class="set-group glass">
      ${notificationsAvailable() ? `
      <label class="set-row"><span>Recordatorio diario<small>Te avisa si aún no practicas y cuida tu racha</small></span><input type="checkbox" class="switch" id="stRem" ${store().reminders.on ? 'checked' : ''}></label>
      <label class="set-row" id="stTimeRow" ${store().reminders.on ? '' : 'hidden'}><span>Hora del aviso</span><input type="time" id="stTime" value="${String(store().reminders.hour).padStart(2, '0')}:${String(store().reminders.minute).padStart(2, '0')}"></label>`
      : `<div class="set-row"><span>Recordatorio diario<small>Disponible en la app instalada en Android</small></span></div>`}
    </div>
    <h3 class="sec">Práctica</h3>
    <div class="set-group glass">
      <label class="set-row"><span>Exigencia de afinación<small>Principiante ±25¢ · Intermedio ±15¢ · Avanzado ±8¢</small></span><select id="stLevel">${opt(Object.entries(DIFFICULTY).map(([k, v]) => [k, v.label]), st.level)}</select></label>
      <label class="set-row"><span>Meta diaria<small>Minutos de práctica al día</small></span><select id="stGoal">${opt([10, 15, 20, 30, 45, 60, 90, 120].map(m => [m, `${m} min`]), st.goal)}</select></label>
    </div>
    <h3 class="sec">Afinación y notas</h3>
    <div class="set-group glass">
      <label class="set-row"><span>La de referencia<small>La mayoría usa 440–442 Hz</small></span><select id="stA4">${opt([436, 438, 439, 440, 441, 442, 443, 444, 445].map(v => [v, `${v} Hz`]), st.a4)}</select></label>
      <label class="set-row"><span>Nombres de notas</span><select id="stNames">${opt([['es', 'Do, Re, Mi'], ['en', 'C, D, E']], st.names)}</select></label>
    </div>
    <h3 class="sec">Datos</h3>
    <div class="set-group glass">
      <div class="set-row"><span>Guardar respaldo<small>Un archivo con tu progreso para Drive, correo o WhatsApp</small></span><button class="btn small ghost" id="stExport">${ICONS.share} Guardar</button></div>
      <label class="set-row"><span>Restaurar respaldo<small>Elige un archivo de Arco (.json)</small></span><span class="btn small ghost">${ICONS.download} Abrir</span><input type="file" id="stImport" accept="application/json,.json" hidden></label>
      <div class="set-row" id="stImportConfirm" hidden><span id="stImportTxt"></span><button class="btn small" id="stImportOk">Restaurar</button></div>
      <div class="set-row"><span>Tu progreso<small>Se guarda en este teléfono</small></span><button class="btn small ghost danger" id="stReset">Borrar</button></div>
    </div>
    <p class="foot">Arco · versión 4.0 · libre y sin anuncios</p>`;
  const rem = $('#stRem', el);
  if (rem) {
    rem.onchange = async () => {
      if (rem.checked) {
        const ok = await enableReminders();
        if (!ok) { rem.checked = false; toast('Activa las notificaciones de Arco en los ajustes del teléfono'); return; }
        $('#stTimeRow', el).hidden = false; toast('Recordatorio activado');
      } else { await disableReminders(); $('#stTimeRow', el).hidden = true; }
    };
    $('#stTime', el).onchange = (e) => {
      const [h, m] = e.target.value.split(':').map(Number);
      Object.assign(store().reminders, { hour: h, minute: m }); save(); refreshReminders();
      toast(`Te aviso a las ${e.target.value}`);
    };
  }
  $('#stExport', el).onclick = async () => {
    try { const r = await exportBackup(); toast(r === 'shared' ? 'Elige dónde guardarlo' : 'Respaldo descargado'); }
    catch (e) { toast('No se pudo crear el respaldo'); }
  };
  let pending = null;
  $('#stImport', el).onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const { obj, summary } = await readBackup(f);
      pending = obj;
      $('#stImportTxt', el).innerHTML = `Respaldo encontrado<small>${summary}. Reemplazará tu progreso actual.</small>`;
      $('#stImportConfirm', el).hidden = false;
    } catch (err) { toast(err.message); }
    e.target.value = '';
  };
  $('#stImportOk', el).onclick = () => { if (!pending) return; applyBackup(pending); toast('Progreso restaurado'); setTimeout(() => location.reload(), 600); };
  $('#stLevel', el).onchange = (e) => setSetting('level', e.target.value);
  $('#stGoal', el).onchange = (e) => setSetting('goal', +e.target.value);
  $('#stA4', el).onchange = (e) => setSetting('a4', +e.target.value);
  $('#stNames', el).onchange = (e) => setSetting('names', e.target.value);
  $('#stReset', el).onclick = () => {
    const b = $('#stReset', el);
    if (b.dataset.confirm) { resetAll(); toast('Progreso borrado'); renderSettings(el); }
    else { b.dataset.confirm = '1'; b.textContent = '¿Seguro?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.confirm; b.textContent = 'Borrar'; } }, 3000); }
  };
}
