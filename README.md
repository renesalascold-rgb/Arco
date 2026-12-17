# Arco — aprende violín

App para Android para aprender violín desde cero hasta nivel avanzado. Libre, sin anuncios y sin conexión a internet.

## Novedades de la versión 5

- **Láminas pintadas**: cada capítulo tiene su propia ilustración, pintada sobre el papel del libro.
- **Postura y agarre del arco**: láminas nuevas con indicaciones animadas, paso a paso.
- **Partes del violín y movimiento del arco**: ahora sobre la fotografía del violín.
- **Portadas con emblemas dorados** para los seis libros.

Las láminas se hicieron con Higgsfield (Nano Banana 3) y se preparan con `scripts/lamina.py`.

## Novedades de la versión 4

- **Pantalla siempre encendida** mientras afinas, practicas, lees o usas el metrónomo.
- **Grabarte y escucharte**: cada ejercicio se graba solo; al terminar aparece "Escúchate". Las últimas 15 grabaciones quedan en Progreso → Mis grabaciones.
- **Acompañamiento de piano** (piano vertical de VSCO‑2): usa los acordes escritos en la partitura o arma la armonía sola, compás por compás.
- **Modo Con tempo**: cuenta de entrada, la partitura avanza al tempo con el piano y cada nota se califica en su tiempo. Velocidad 60–100 %.
- **Repertorio mexicano**: Cielito lindo, La cucaracha y Sobre las olas (Juventino Rosas), con acordes.
- **Respaldo**: Ajustes → Datos → Guardar respaldo (compartir a Drive, correo o WhatsApp) y Restaurar respaldo.

## Novedades de la versión 3

- **Sonido de violín real**: grabaciones de un violín solista (VSCO‑2 Community Edition, dominio público CC0) con afinación corregida nota por nota y reverberación de sala. El metrónomo usa claves de madera reales.
- **Rachas**: contador en el inicio, mejor racha, semana y calendario de 5 semanas, celebraciones a los 3, 7, 14, 21, 30, 50, 100… días. Un día cuenta con 2 minutos de práctica.
- **Recordatorios**: notificación diaria a la hora que elijas (Ajustes → Recordatorios), aviso de "tu racha termina hoy" a las 21:30 si aún no practicas, y al tocarla se abre la práctica del día.
- **Arreglo**: al salir de una lección (o de la app) se detiene todo el sonido.

## Qué trae (versión 2)

- **Inicio** con el violín al centro y cuatro accesos: Afinador, Lecciones, Práctica (metrónomo) y Repertorio. Un solo botón, **Iniciar práctica**, arma la sesión del día.
- **Práctica guiada automática**: afina (si hace falta), calentamiento, escala, ejercicio de tu lección y una pieza. El micrófono se activa solo, la partitura avanza contigo, si una nota cuesta suena sola y aparece en el diapasón, y pasa al siguiente ejercicio sin tocar nada.
- **Afinador automático**: reconoce qué cuerda tocas, ilumina su clavija en la foto del violín, dice si apretar o aflojar y marca cada cuerda afinada.
- **Biblioteca**: seis libros (uno por nivel); cada lección es un capítulo con portada, imágenes, páginas que se pasan deslizando o tocando el borde, y página final.

Además:

- **Curso de 38 lecciones** en 6 niveles: Antes de tocar, Principiante I y II, Intermedio, Avanzado, Musicalidad y estudio.
- **Partituras que suenan**: más de 50 ejercicios y canciones; se pueden escuchar a distintas velocidades.
- **Práctica con micrófono**: la app escucha cada nota y avanza cuando está afinada (tres niveles de exigencia).
- **Diagramas del diapasón**: dónde va cada dedo en cada cuerda.
- **Ilustraciones animadas**: partes del violín, postura, agarre del arco, movimiento del arco, cambios de cuerda y de posición, y vibrato.
- **Afinador** con aguja, tonos de referencia y La ajustable (430–450 Hz).
- **Metrónomo** con compás, subdivisiones, acento y tap.
- **Lectura de notas**: juego de tres niveles, eligiendo el nombre o tocando la nota en el violín.
- **Registro de práctica**: minutos por día, meta diaria, racha, gráfica de 14 días y avance por nivel.

## Compilar el APK con GitHub (sin instalar nada)

1. Crea un repositorio nuevo en GitHub (por ejemplo `Arco`).
2. Sube todo el contenido de esta carpeta (incluida la carpeta oculta `.github`).
3. Entra a la pestaña **Actions**: el flujo **Compilar APK** corre solo con cada push a `main` (o ejecútalo a mano con *Run workflow*).
4. Cuando termine (unos 5 minutos), abre la ejecución y descarga el artefacto **Arco-APK**. Dentro está `app-debug.apk`.
5. Pásalo al teléfono e instálalo (Android pedirá permitir instalar apps de origen desconocido).

La primera vez que uses el afinador o la práctica, la app pedirá permiso para el micrófono.

## Compilar en tu computadora

Necesitas Node.js 24, JDK 21 y Android Studio (o el Android SDK).

```bash
npm install
npm run sync          # copia la web a Android
cd android
./gradlew assembleDebug
# APK en android/app/build/outputs/apk/debug/app-debug.apk
```

Para probar la interfaz en el navegador: `cd www && python3 -m http.server 8000` y abre http://localhost:8000.

## Estructura

```
www/                    la app (HTML, CSS y JavaScript sin compilar)
  js/content-1.js       lecciones: Antes de tocar, Principiante I
  js/content-2.js       lecciones: Principiante II, Intermedio
  js/content-3.js       lecciones: lectura III, Avanzado, Musicalidad
  js/content.js         índice de lecciones y ejercicios extra
  js/audio.js           sintetizador, micrófono y detección de tono (YIN)
  js/score.js           partituras (abcjs) y reproducción
  js/fingerboard.js     diagrama del diapasón
  js/illustrations.js   ilustraciones animadas
  js/views/             pantallas: aprender, practicar, lectura, afinador, metrónomo, progreso
android/                proyecto nativo de Capacitor (permiso de micrófono incluido)
.github/workflows/      compilación automática del APK
```

## Agregar o editar lecciones

Cada lección es un objeto en `content-*.js`. El cuerpo es una lista de bloques:

- Texto con mini‑markdown: `## subtítulo`, `- lista`, `> consejo`, `**negritas**`.
- `{ abc: '...', title, tempo }` — partitura en notación ABC (se escucha y se puede practicar con micrófono). Agrega `nopractice: true` si tiene notas dobles.
- `{ board: 'A:2:1 A:4:2', title }` — diapasón: `cuerda:semitono:dedo`.
- `{ anim: 'postura' }` — ilustración animada.
- `{ tool: 'tuner' }` o `{ tool: 'metronome' }` — acceso a la herramienta.
- `{ quiz: [{ q, options, a }] }` — preguntas de repaso.

Los sonidos de violín y claves vienen de VSCO‑2 CE (CC0, ver `www/snd/LICENSE-VSCO2-CC0.txt`); el piano es el Upright Piano de Simon Dalzell (Ivy Audio) distribuido por Versilian Studios con permiso de redistribución (`www/snd/LICENSE-piano-VSCO2.txt`). Las melodías incluidas son de dominio público (tradicionales, Beethoven, Petzold) o ejercicios originales.
