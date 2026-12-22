import crypto from 'node:crypto';
import { getJwtSecret } from '@/lib/security/env';

const ENC_PREFIX = 'enc:v1:';
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function deriveEncryptionKey(): Buffer {
  const rawKey = process.env.AI_ENCRYPTION_KEY?.trim();
  if (rawKey) {
    return crypto.createHash('sha256').update(rawKey).digest();
  }
  return crypto
    .createHmac('sha256', getJwtSecret())
    .update('persici:ai-key-encryption:v1')
    .digest();
}

export function isEncryptedSecret(value: string): boolean {
  return value.startsWith(ENC_PREFIX);
}

/**
 * Encrypts a sensitive string at rest using AES-256-GCM.
 * Returns empty string for empty inputs and preserves already-encrypted values.
 */
export function encryptSecret(plainText: string): string {
  if (!plainText) return '';
  if (isEncryptedSecret(plainText)) return plainText;

  const key = deriveEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${ENC_PREFIX}${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

/**
 * Decrypts an `enc:v1:...` AES-256-GCM envelope.
 * Passes legacy plaintext values through unchanged until re-saved.
 */
export function decryptSecret(stored: string): string {
  if (!stored) return '';
  if (!isEncryptedSecret(stored)) return stored;

  const payload = stored.slice(ENC_PREFIX.length);
  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw new Error('Malformed encrypted secret envelope.');
  }

  const [ivB64, tagB64, cipherB64] = parts;
  const iv = Buffer.from(ivB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const cipherText = Buffer.from(cipherB64, 'base64');

  if (iv.length !== IV_LENGTH || tag.length !== AUTH_TAG_LENGTH) {
    throw new Error('Invalid encrypted secret parameters.');
  }

  const key = deriveEncryptionKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);

  return Buffer.concat([decipher.update(cipherText), decipher.final()]).toString('utf8');
}
