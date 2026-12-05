import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SignJWT } from "jose";
import { signAdminJwt, verifyAdminJwt } from "./admin-jwt.ts";

const SECRET = "0123456789abcdef0123456789abcdef";

// Copy into a fresh ArrayBuffer. TextEncoder's view is ArrayBufferLike, which
// crypto.subtle.importKey's BufferSource type rejects under TypeScript 5.7+.
function secretKey(): Uint8Array<ArrayBuffer> {
  const encoded = new TextEncoder().encode(SECRET);
  const copy = new Uint8Array(encoded.byteLength);
  copy.set(encoded);
  return copy;
}

describe("admin session JWT", () => {
  it("accepts a token signed with HS256, iat, and exp", async () => {
    const before = Math.floor(Date.now() / 1000);
    const token = await signAdminJwt(SECRET, "1");
    const after = Math.floor(Date.now() / 1000);

    assert.match(token, /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    const [headerPart, payloadPart] = token.split(".");
    const header = JSON.parse(Buffer.from(headerPart, "base64url").toString("utf8"));
    const body = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8"));
    assert.equal(header.alg, "HS256");
    assert.equal(header.typ, "JWT");
    assert.equal(body.ver, "1");
    assert.equal(typeof body.iat, "number");
    assert.equal(typeof body.exp, "number");
    assert.ok(body.iat >= before && body.iat <= after);
    assert.equal(body.exp - body.iat, 24 * 60 * 60);

    const claims = await verifyAdminJwt(token, SECRET);
    assert.deepEqual(claims, { ver: "1", iat: body.iat, exp: body.exp });
  });

  it("rejects an expired token", async () => {
    const now = Math.floor(Date.now() / 1000);
    const token = await new SignJWT({ ver: "1" })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setIssuedAt(now - 2 * 60 * 60)
      .setExpirationTime(now - 60)
      .sign(secretKey());

    assert.equal(await verifyAdminJwt(token, SECRET), null);
  });

  it("rejects a tampered token", async () => {
    const token = await signAdminJwt(SECRET, "1");
    const [header, payload, signature] = token.split(".");

    // Flip a decoded byte, then re-encode. Changing the last base64url
    // character of a 32-byte HMAC can land in unused bits and leave the
    // signature bytes identical, so verification would still succeed.
    const payloadBytes = Buffer.from(payload, "base64url");
    const changedPayload = Buffer.from(payloadBytes);
    changedPayload[0] ^= 0xff;
    assert.notEqual(changedPayload[0], payloadBytes[0]);
    const tamperedPayload = changedPayload.toString("base64url");
    assert.notDeepEqual(Buffer.from(tamperedPayload, "base64url"), payloadBytes);
    assert.equal(await verifyAdminJwt(`${header}.${tamperedPayload}.${signature}`, SECRET), null);

    const signatureBytes = Buffer.from(signature, "base64url");
    const changedSignature = Buffer.from(signatureBytes);
    changedSignature[0] ^= 0xff;
    assert.notEqual(changedSignature[0], signatureBytes[0]);
    const tamperedSignature = changedSignature.toString("base64url");
    assert.notDeepEqual(Buffer.from(tamperedSignature, "base64url"), signatureBytes);
    assert.equal(await verifyAdminJwt(`${header}.${payload}.${tamperedSignature}`, SECRET), null);

    assert.equal(await verifyAdminJwt(token, `${SECRET}-other`), null);
  });

  it("rejects a token signed with a different algorithm", async () => {
    const hs512 = await new SignJWT({ ver: "1" })
      .setProtectedHeader({ alg: "HS512", typ: "JWT" })
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(secretKey());
    assert.equal(await verifyAdminJwt(hs512, SECRET), null);

    const exp = Math.floor(Date.now() / 1000) + 3600;
    const iat = Math.floor(Date.now() / 1000);
    const noneHeader = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
    const nonePayload = Buffer.from(JSON.stringify({ ver: "1", iat, exp })).toString("base64url");
    assert.equal(await verifyAdminJwt(`${noneHeader}.${nonePayload}.`, SECRET), null);
  });

  it("rejects a legacy standard-base64 session cookie", async () => {
    const key = await crypto.subtle.importKey(
      "raw",
      secretKey(),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const body = btoa(JSON.stringify({ exp: Date.now() + 24 * 60 * 60 * 1000, ver: "1" }));
    const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${header}.${body}`));
    const sigBase64 = btoa(String.fromCharCode(...new Uint8Array(signature)));
    const legacy = `${header}.${body}.${sigBase64}`;

    assert.equal(await verifyAdminJwt(legacy, SECRET), null);
  });
});
