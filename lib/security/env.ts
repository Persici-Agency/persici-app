/**
 * Edge- and Node-compatible environment secret helpers.
 * Do not import `server-only` or Node-only built-ins here so `proxy.ts` can reuse it.
 */

const MIN_JWT_SECRET_LENGTH = 16;

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET environment variable must be set and at least ${MIN_JWT_SECRET_LENGTH} characters long.`
    );
  }
  return secret;
}

export function getDashboardPasskey(): string {
  const passkey = process.env.DASHBOARD_PASSKEY?.trim();
  if (!passkey) {
    throw new Error('DASHBOARD_PASSKEY environment variable must be set.');
  }
  return passkey;
}

export async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    globalThis.crypto.subtle.digest('SHA-256', encoder.encode(a)),
    globalThis.crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = bytesA.length ^ bytesB.length;
  for (let i = 0; i < Math.min(bytesA.length, bytesB.length); i += 1) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0 && a.length === b.length;
}
