// Bundles the game: node scripts/build.mjs  ->  dist/index.html, main.js, styles.css (no network needed)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), at = p => resolve(root, p);
mkdirSync(at('dist'), { recursive: true });
await build({ entryPoints: [at('src/main.ts')], bundle: true, format: 'esm', target: 'es2020', outfile: at('dist/main.js'), loader: { '.webp': 'dataurl' }, logLevel: 'info' });
writeFileSync(at('dist/index.html'), readFileSync(at('index.html'), 'utf8').replace('/src/main.ts', './main.js').replace('/src/styles.css', './styles.css'));
copyFileSync(at('src/styles.css'), at('dist/styles.css'));
