// Runtime smoke test for the article route. Needs a prior `pnpm run build`.
// Starts the built Worker with `wrangler dev --local` and requests a /news
// slug that does not exist: the page module still has to load (sanitize-html,
// marked, ...), then the page redirects to /news. A 500 means the module
// failed to load, which is what broke production in v1.1.5 (see
// astro.config.mjs). Run with: pnpm run smoke:worker
import { spawn } from 'node:child_process';

const port = Number(process.env.SMOKE_PORT ?? 8788);
const child = spawn(
  'npx',
  ['wrangler', 'dev', '--local', '--port', String(port), '--inspector-port', String(port + 300), '--var', 'CRON_SECRET:smoke-placeholder'],
  { stdio: ['ignore', 'pipe', 'pipe'], detached: true },
);
let log = '';
child.stdout.on('data', (d) => (log += d));
child.stderr.on('data', (d) => (log += d));

// wrangler spawns workerd as a grandchild, so signal the whole process group.
const stop = () => {
  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch {}
};
process.on('exit', stop);

try {
  const deadline = Date.now() + 60_000;
  while (!log.includes('Ready on')) {
    if (Date.now() > deadline) throw new Error(`wrangler dev did not start:\n${log}`);
    await new Promise((r) => setTimeout(r, 500));
  }
  // Unauthenticated cron routes load rss-parser and should answer 401, not 500.
  for (const path of ['/news/smoke-test-slug', '/api/cron/fetch-news', '/api/cron/monitor-wdtk']) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, { redirect: 'manual' });
    if (res.status >= 500) throw new Error(`${path} returned ${res.status}\n${log.split('\n').slice(-25).join('\n')}`);
    console.log(`smoke:worker ok: ${path} -> ${res.status}`);
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  stop();
  process.exit(process.exitCode ?? 0);
}
