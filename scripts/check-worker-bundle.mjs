// Fails the build if the Worker bundle still contains CommonJS require() calls
// for Node builtins. Those crash at request time in workerd with
// "Calling `require` for "path" in an environment that doesn't expose the
// `require` function", which is how /news/<slug> returned 500 in production
// after @astrojs/cloudflare 14.4.9 (see astro.config.mjs).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { join } from 'node:path';

const root = new URL('../dist/server', import.meta.url).pathname;
const builtins = new Set(builtinModules.flatMap((m) => [m, `node:${m}`]));
const pattern = /__require\(\s*["']([^"']+)["']\s*\)/g;

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (p.endsWith('.mjs') || p.endsWith('.js')) yield p;
  }
}

const offenders = [];
for (const file of walk(root)) {
  const text = readFileSync(file, 'utf8');
  for (const match of text.matchAll(pattern)) {
    if (builtins.has(match[1])) offenders.push(`${file.slice(root.length + 1)}: require("${match[1]}")`);
  }
}

if (offenders.length > 0) {
  console.error('Worker bundle has require() calls for Node builtins that workerd cannot resolve:');
  for (const o of [...new Set(offenders)]) console.error(`  ${o}`);
  console.error('Externalise them in astro.config.mjs (esmExternalRequirePlugin).');
  process.exit(1);
}
console.log('check-worker-bundle: no unresolved Node builtin require() calls.');
