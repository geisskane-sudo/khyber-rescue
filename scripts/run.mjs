// Runs a TypeScript test without a browser: node scripts/run.mjs tests/sim.ts [args]
import { buildSync } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
const [f, ...a] = process.argv.slice(2);
const out = `/tmp/kr-test-${process.pid}.cjs`; // its own file, so that several can run at once
buildSync({ entryPoints: [f], bundle: true, platform: 'node', outfile: out, loader: { '.webp': 'empty' }, logLevel: 'error' });
const r = spawnSync('node', [out, ...a], { stdio: 'inherit' }).status ?? 1; rmSync(out, { force: true }); process.exit(r);
