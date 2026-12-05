// Signs and verifies an admin session JWT inside workerd, with the same
// compatibility date and flags as wrangler.jsonc. Node's Web Crypto is not
// a substitute: this is the runtime that serves /admin.
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { unstable_dev } from 'wrangler';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const cacheDir = path.join(root, 'node_modules/.cache');
await mkdir(cacheDir, { recursive: true });
const dir = await mkdtemp(path.join(cacheDir, 'admin-jwt-workerd-'));
const entry = path.join(dir, 'worker.ts');

await writeFile(
  path.join(dir, 'wrangler.jsonc'),
  JSON.stringify(
    {
      name: 'admin-jwt-workerd',
      main: 'worker.ts',
      compatibility_date: '2026-02-01',
      compatibility_flags: ['nodejs_compat', 'disable_nodejs_process_v2'],
    },
    null,
    2,
  ),
);

await writeFile(
  entry,
  `
import { signAdminJwt, verifyAdminJwt } from ${JSON.stringify(path.join(root, 'src/lib/admin-jwt.ts'))};
import { SignJWT } from 'jose';

const SECRET = '0123456789abcdef0123456789abcdef';

function b64url(value) {
  return btoa(value).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/g, '');
}

export default {
  async fetch() {
    const now = Math.floor(Date.now() / 1000);
    const token = await signAdminJwt(SECRET, '1');
    const claims = await verifyAdminJwt(token, SECRET);
    const [header, payload, signature] = token.split('.');
    const tamperedBody = JSON.parse(new TextDecoder().decode(
      Uint8Array.from(atob(payload.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)),
    ));
    tamperedBody.ver = '9';
    const tampered = header + '.' + b64url(JSON.stringify(tamperedBody)) + '.' + signature;
    const expired = await new SignJWT({ ver: '1' })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setIssuedAt(now - 7200)
      .setExpirationTime(now - 60)
      .sign(new TextEncoder().encode(SECRET));
    const hs512 = await new SignJWT({ ver: '1' })
      .setProtectedHeader({ alg: 'HS512', typ: 'JWT' })
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(SECRET));
    const none = b64url(JSON.stringify({ alg: 'none', typ: 'JWT' }))
      + '.' + b64url(JSON.stringify({ ver: '1', iat: now, exp: now + 3600 }))
      + '.';
    return Response.json({
      valid: claims?.ver === '1' && claims.exp === claims.iat + 86400 && !token.includes('+') && !token.includes('/'),
      expired: (await verifyAdminJwt(expired, SECRET)) === null,
      tampered: (await verifyAdminJwt(tampered, SECRET)) === null,
      wrongAlg: (await verifyAdminJwt(hs512, SECRET)) === null && (await verifyAdminJwt(none, SECRET)) === null,
    });
  },
};
`,
);

let worker;
try {
  worker = await unstable_dev(entry, {
    config: path.join(dir, 'wrangler.jsonc'),
    logLevel: 'error',
    ip: '127.0.0.1',
    localProtocol: 'http',
  });
  const response = await worker.fetch('http://example.com/', { signal: AbortSignal.timeout(20_000) });
  const body = await response.json();
  const expected = { valid: true, expired: true, tampered: true, wrongAlg: true };
  if (response.status !== 200 || JSON.stringify(body) !== JSON.stringify(expected)) {
    console.error('admin JWT failed inside workerd:', response.status, body);
    process.exitCode = 1;
  } else {
    console.log('check-admin-jwt-workerd: valid, expired, tampered, and wrong-alg tokens ok');
  }
} finally {
  if (worker) await worker.stop();
  await rm(dir, { recursive: true, force: true });
}
