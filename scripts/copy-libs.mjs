import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('www/lib', { recursive: true });
copyFileSync('node_modules/abcjs/dist/abcjs-basic-min.js', 'www/lib/abcjs-basic-min.js');
console.log('abcjs copiado a www/lib');
