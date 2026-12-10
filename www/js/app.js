import { renderHome } from './views/home.js';
import { renderLibrary, renderLevel } from './views/library.js';
import { renderBook } from './views/book.js';
import { renderExercise } from './views/exercise.js';
import { renderSession } from './views/session.js';
import { renderRepertoire } from './views/repertoire.js';
import { renderReading } from './views/reading.js';
import { renderTuner } from './views/tuner.js';
import { renderMetronome } from './views/metronome.js';
import { renderProgress } from './views/progress.js';
import { renderSettings } from './views/settings.js';
import { ICONS } from './ui.js';
import { hushAll } from './audio.js';
import { stopPlayback } from './recorder.js';
import { setAwake } from './awake.js';
import { initReminders, refreshReminders } from './notify.js';
import { checkMilestone } from './streaks.js';

const main = document.getElementById('main');
const nav = document.getElementById('nav');
let cleanup = null;

const TABS = [
  { href: '#/', icon: 'violin', label: 'Inicio', match: /^#\/(afinador|metronomo|repertorio|lectura|sesion|practicar.*)?$/ },
  { href: '#/biblioteca', icon: 'library', label: 'Biblioteca', match: /^#\/(biblioteca|nivel|leccion)/ },
  { href: '#/progreso', icon: 'trend', label: 'Progreso', match: /^#\/progreso/ },
  { href: '#/ajustes', icon: 'gear', label: 'Ajustes', match: /^#\/ajustes/ },
];
nav.innerHTML = TABS.map(t => `<a href="${t.href}">${ICONS[t.icon]}<span>${t.label}</span></a>`).join('');

// pantallas a pantalla completa (sin barra inferior)
const IMMERSIVE = /^#\/(afinador|sesion|practicar\/ex|leccion)/;

function route() {
  const h = location.hash || '#/';
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  hushAll(); stopPlayback(); // nada de la pantalla anterior sigue sonando
  setAwake(/^#\/(afinador|sesion|practicar\/ex|metronomo|leccion|lectura)/.test(h)); // pantalla encendida mientras practicas
  document.body.classList.toggle('immersive', IMMERSIVE.test(h));
  main.innerHTML = '';
  window.scrollTo(0, 0);
  let m;
  try {
    if ((m = h.match(/^#\/leccion\/(.+)$/))) cleanup = renderBook(main, m[1]);
    else if ((m = h.match(/^#\/nivel\/(.+)$/))) cleanup = renderLevel(main, m[1]);
    else if ((m = h.match(/^#\/practicar\/ex\/(.+)$/))) cleanup = renderExercise(main, m[1]);
    else if (h.startsWith('#/biblioteca')) cleanup = renderLibrary(main);
    else if (h.startsWith('#/sesion')) cleanup = renderSession(main);
    else if (h.startsWith('#/repertorio') || h.startsWith('#/practicar')) cleanup = renderRepertoire(main);
    else if (h.startsWith('#/lectura')) cleanup = renderReading(main);
    else if (h.startsWith('#/afinador')) cleanup = renderTuner(main);
    else if (h.startsWith('#/metronomo')) cleanup = renderMetronome(main);
    else if (h.startsWith('#/progreso')) cleanup = renderProgress(main);
    else if (h.startsWith('#/ajustes')) cleanup = renderSettings(main);
    else cleanup = renderHome(main);
  } catch (e) {
    console.error(e);
    main.innerHTML = `<p class="intro">Algo salió mal al abrir esta pantalla.</p>`;
  }
  [...nav.children].forEach((a, i) => a.classList.toggle('on', TABS[i].match.test(h)));
}

window.addEventListener('hashchange', route);
route();
document.addEventListener('visibilitychange', () => { if (document.hidden) { hushAll(); stopPlayback(); } });
initReminders();

// Botón "atrás" de Android
const App = window.Capacitor?.Plugins?.App;
if (App) {
  App.addListener('backButton', () => {
    const h = location.hash || '#/';
    if (h === '#/' || h === '#') App.exitApp();
    else if (/^#\/(biblioteca|progreso|ajustes|repertorio|afinador|metronomo|sesion)$/.test(h)) location.hash = '#/';
    else history.back();
  });
  App.addListener('pause', () => { if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; } hushAll(); refreshReminders(); });
  App.addListener('resume', () => { route(); refreshReminders(); });
}
