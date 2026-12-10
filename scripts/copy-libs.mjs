import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('www/lib', { recursive: true });
mkdirSync('www/fonts', { recursive: true });
copyFileSync('node_modules/abcjs/dist/abcjs-basic-min.js', 'www/lib/abcjs-basic-min.js');
const fonts = [
  ['cinzel', 'cinzel-latin-400-normal'], ['cinzel', 'cinzel-latin-600-normal'],
  ['inter', 'inter-latin-300-normal'], ['inter', 'inter-latin-400-normal'], ['inter', 'inter-latin-500-normal'], ['inter', 'inter-latin-600-normal'], ['inter', 'inter-latin-700-normal'],
  ['cormorant-garamond', 'cormorant-garamond-latin-500-normal'], ['cormorant-garamond', 'cormorant-garamond-latin-500-italic'],
  ['cormorant-garamond', 'cormorant-garamond-latin-600-normal'], ['cormorant-garamond', 'cormorant-garamond-latin-700-normal'],
];
for (const [pkg, f] of fonts) copyFileSync(`node_modules/@fontsource/${pkg}/files/${f}.woff2`, `www/fonts/${f}.woff2`);
console.log('abcjs y fuentes copiados a www/');
