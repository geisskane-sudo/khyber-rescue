// Runs a TypeScript test without a browser: node scripts/run.mjs tests/sim.ts [args]
import { buildSync } from 'esbuild';
import { spawnSync } from 'node:child_process';
const [f, ...a] = process.argv.slice(2);
buildSync({ entryPoints: [f], bundle: true, platform: 'node', outfile: '/tmp/kr-test.cjs', loader: { '.webp': 'empty' }, logLevel: 'error' });
process.exit(spawnSync('node', ['/tmp/kr-test.cjs', ...a], { stdio: 'inherit' }).status ?? 1);
