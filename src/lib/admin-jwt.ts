import { SignJWT, jwtVerify } from 'jose';

/**
 * Admin session cookies are compact JWTs signed with HS256.
 *
 * `jose` uses Web Crypto and base64url, and it runs on Cloudflare Workers.
 * The previous signer used standard `btoa` (not base64url) and stored `exp`
 * in milliseconds with no `iat`. Those cookies do not verify here; admins
 * sign in again. The HMAC key is still `ADMIN_JWT_SECRET`.
 *
 * Only HS256 is accepted. `jwtVerify` rejects `alg: "none"` and any other
 * algorithm even when the bytes under the signature would match.
 */
const ALGORITHM = 'HS256';

/** Matches the `admin_auth` cookie `maxAge` in `src/middleware.ts`. */
const SESSION_TTL_SECONDS = 24 * 60 * 60;

type AdminJwtClaims = {
  ver: string;
  iat: number;
  exp: number;
};

function secretKey(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

export async function signAdminJwt(secret: string, ver: string): Promise<string> {
  return new SignJWT({ ver })
    .setProtectedHeader({ alg: ALGORITHM, typ: 'JWT' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secretKey(secret));
}

export async function verifyAdminJwt(token: string, secret: string): Promise<AdminJwtClaims | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(secret), {
      algorithms: [ALGORITHM],
      requiredClaims: ['exp', 'iat', 'ver'],
      maxTokenAge: `${SESSION_TTL_SECONDS}s`,
      typ: 'JWT',
    });
    if (typeof payload.ver !== 'string' || payload.ver.length === 0) return null;
    if (typeof payload.iat !== 'number' || typeof payload.exp !== 'number') return null;
    return { ver: payload.ver, iat: payload.iat, exp: payload.exp };
  } catch {
    return null;
  }
}
