import { renderHome, renderLesson } from './views/learn.js';
import { renderPracticeHome, renderExercise } from './views/practice.js';
import { renderReading } from './views/reading.js';
import { renderTuner } from './views/tuner.js';
import { renderMetronome } from './views/metronome.js';
import { renderProgress } from './views/progress.js';
import { ICONS } from './ui.js';

const main = document.getElementById('main');
const nav = document.getElementById('nav');
let cleanup = null;

const TABS = [
  { href: '#/', icon: 'learn', label: 'Aprender', match: /^#\/(leccion.*)?$/ },
  { href: '#/practicar', icon: 'practice', label: 'Practicar', match: /^#\/(practicar|lectura)/ },
  { href: '#/afinador', icon: 'tuner', label: 'Afinador', match: /^#\/afinador/ },
  { href: '#/metronomo', icon: 'metronome', label: 'Metrónomo', match: /^#\/metronomo/ },
  { href: '#/progreso', icon: 'progress', label: 'Progreso', match: /^#\/progreso/ },
];
nav.innerHTML = TABS.map(t => `<a href="${t.href}">${ICONS[t.icon]}<span>${t.label}</span></a>`).join('');

function route() {
  const h = location.hash || '#/';
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  main.innerHTML = '';
  main.scrollTop = 0; window.scrollTo(0, 0);
  let m;
  try {
    if ((m = h.match(/^#\/leccion\/(.+)$/))) cleanup = renderLesson(main, m[1]);
    else if ((m = h.match(/^#\/practicar\/ex\/(.+)$/))) cleanup = renderExercise(main, m[1]);
    else if (h.startsWith('#/practicar')) cleanup = renderPracticeHome(main);
    else if (h.startsWith('#/lectura')) cleanup = renderReading(main);
    else if (h.startsWith('#/afinador')) cleanup = renderTuner(main);
    else if (h.startsWith('#/metronomo')) cleanup = renderMetronome(main);
    else if (h.startsWith('#/progreso')) cleanup = renderProgress(main);
    else cleanup = renderHome(main);
  } catch (e) {
    console.error(e);
    main.innerHTML = `<p class="intro">Algo salió mal al abrir esta pantalla.</p>`;
  }
  [...nav.children].forEach((a, i) => a.classList.toggle('on', TABS[i].match.test(h)));
}

window.addEventListener('hashchange', route);
route();

// Botón "atrás" de Android
const App = window.Capacitor?.Plugins?.App;
if (App) {
  App.addListener('backButton', () => {
    const h = location.hash || '#/';
    if (h === '#/' || h === '#') App.exitApp();
    else if (/^#\/(practicar|afinador|metronomo|progreso)$/.test(h)) location.hash = '#/';
    else history.back();
  });
  // al salir de la app, detener audio y micrófono
  App.addListener('pause', () => { if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; } });
  App.addListener('resume', () => route());
}
