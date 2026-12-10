// Ajustes
import { settings, setSetting, resetAll } from '../store.js';
import { $, toast } from '../ui.js';
import { DIFFICULTY } from '../engine.js';

export function renderSettings(el) {
  const st = settings();
  const opt = (arr, v) => arr.map(([val, lab]) => `<option value="${val}" ${String(val) === String(v) ? 'selected' : ''}>${lab}</option>`).join('');
  el.innerHTML = `
    <header class="top"><div><p class="eyebrow">Arco</p><h1>Ajustes</h1></div></header>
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
      <div class="set-row"><span>Tu progreso<small>Se guarda solo en este teléfono</small></span><button class="btn small ghost danger" id="stReset">Borrar</button></div>
    </div>
    <p class="foot">Arco · versión 2.0 · libre y sin anuncios</p>`;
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
