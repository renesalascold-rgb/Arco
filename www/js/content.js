import { LEVELS, LESSONS_1 } from './content-1.js';
import { LESSONS_2 } from './content-2.js';
import { LESSONS_3 } from './content-3.js';

export { LEVELS };

const all = [...LESSONS_1, ...LESSONS_2, ...LESSONS_3];
// ordenar por nivel conservando el orden dentro de cada nivel
export const LESSONS = LEVELS.flatMap(l => all.filter(x => x.level === l.id));
export const lessonById = (id) => LESSONS.find(l => l.id === id);

// Ejercicios con partitura (para tocar y practicar con micrófono)
export const EXERCISES = {};
for (const les of LESSONS) {
  les.body.forEach((b, i) => {
    if (b && typeof b === 'object' && b.abc) {
      const id = `${les.id}-${i}`;
      b.exId = id;
      EXERCISES[id] = { id, lesson: les, ...b };
    }
  });
}

// Ejercicios extra solo para la sección Practicar
const EXTRA = [
  { id: 'x-aire', title: 'Cuerdas al aire (las cuatro)', tempo: 60, group: 'Calentamiento',
    abc: `M:4/4\nL:1/4\nK:C\nG,4 | D4 | A4 | e4 | e4 | A4 | D4 | G,4 |]` },
  { id: 'x-octavas', title: 'Octavas con cuerdas al aire', tempo: 60, group: 'Afinación',
    abc: `M:4/4\nL:1/4\nK:D\nD2 d2 | A,2 A2 | G,2 G2 | A2 a2 | e2 E2 | D4 |]` },
  { id: 'x-re2', title: 'Re mayor, dos octavas', tempo: 72, group: 'Escalas',
    abc: `M:4/4\nL:1/4\nK:D\nD E F G | A B c d | e f g a | b c' d'2 | d' c' b a | g f e d | c B A G | F E D2 |]` },
  { id: 'x-la2', title: 'La mayor, dos octavas', tempo: 72, group: 'Escalas',
    abc: `M:4/4\nL:1/4\nK:A\nA, B, C D | E F G A | B c d e | f g a2 | a g f e | d c B A | G F E D | C B, A,2 |]` },
  { id: 'x-fa', title: 'Fa mayor, una octava', tempo: 72, group: 'Escalas',
    abc: `M:4/4\nL:1/4\nK:F\nF G A B | c d e f | f e d c | B A G F |]` },
  { id: 'x-sib', title: 'Si bemol mayor, una octava', tempo: 72, group: 'Escalas',
    abc: `M:4/4\nL:1/4\nK:Bb\nB, C D E | F G A B | B A G F | E D C B, |]` },
  { id: 'x-mim', title: 'Mi menor armónica', tempo: 72, group: 'Escalas',
    abc: `M:4/4\nL:1/4\nK:Em\nE F G A | B c ^d e | e ^d c B | A G F E |]` },
  { id: 'x-crom', title: 'Escala cromática en la cuerda La', tempo: 60, group: 'Afinación',
    abc: `M:4/4\nL:1/4\nK:C\nA ^A B c | ^c d ^d e | e _e d _d | c B _B A |]` },
];
for (const e of EXTRA) EXERCISES[e.id] = e;
export const EXTRA_EXERCISES = EXTRA;
