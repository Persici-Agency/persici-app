import test from 'node:test';
import assert from 'node:assert/strict';
import { encryptSecret, decryptSecret, isEncryptedSecret } from '@/lib/crypto/encryption';
import { sanitizeCmsHtml } from '@/lib/security/sanitize-html';
import { escapeRegex } from '@/lib/security/regex';
import { constantTimeEqual } from '@/lib/security/env';
import { checkRateLimit, resetRateLimit, getClientIp } from '@/lib/security/rate-limit';
import {
  validateFileMagicBytes,
  isSvgSafe,
  sanitizeFilenameForHeader,
} from '@/lib/security/upload-validation';
import { hasPermission, isRoleAllowed } from '@/lib/auth/rbac';

process.env.AI_ENCRYPTION_KEY = 'test-encryption-key-32-bytes-minimum-length';

test('encryptSecret / decryptSecret round-trip and tamper protection', () => {
  const plain = 'sk-test-secret-api-key-12345';
  const encrypted = encryptSecret(plain);
  assert.equal(isEncryptedSecret(encrypted), true);
  assert.notEqual(encrypted, plain);
  assert.equal(decryptSecret(encrypted), plain);
  assert.equal(encryptSecret(encrypted), encrypted);
  assert.equal(encryptSecret(''), '');
  assert.equal(decryptSecret(''), '');
  assert.equal(decryptSecret('legacy-plaintext-key'), 'legacy-plaintext-key');

  const tampered = encrypted.slice(0, -4) + (encrypted.endsWith('AAAA') ? 'BBBB' : 'AAAA');
  assert.throws(() => decryptSecret(tampered));
});

test('sanitizeCmsHtml removes dangerous markup and preserves safe content', () => {
  const dirty = '<p>Hello <strong>World</strong></p><script>alert(1)</script><img src="x" onerror="alert(2)" /><a href="javascript:alert(3)" target="_blank">Bad</a><a href="https://persici.com" target="_blank">Good</a>';
  const clean = sanitizeCmsHtml(dirty);
  assert.ok(clean.includes('<p>Hello <strong>World</strong></p>'));
  assert.ok(!clean.includes('<script'));
  assert.ok(!clean.includes('onerror'));
  assert.ok(!clean.includes('javascript:'));
  assert.ok(clean.includes('rel="noopener noreferrer"'));
  assert.equal(sanitizeCmsHtml(null), '');
});

test('escapeRegex escapes metacharacters and truncates length', () => {
  assert.equal(escapeRegex('a+b*(c)?[d]{1}$^\\.'), 'a\\+b\\*\\(c\\)\\?\\[d\\]\\{1\\}\\$\\^\\\\\\.');
  assert.equal(escapeRegex('x'.repeat(200), 50).length, 50);
  assert.equal(escapeRegex('  hello  '), 'hello');
});

test('constantTimeEqual compares strings accurately', async () => {
  assert.equal(await constantTimeEqual('persici-pass', 'persici-pass'), true);
  assert.equal(await constantTimeEqual('persici-pass', 'persici-pasz'), false);
  assert.equal(await constantTimeEqual('short', 'much-longer-string'), false);
});

test('checkRateLimit enforces limits and resetRateLimit clears bucket', () => {
  const store = 'unit-test-store';
  resetRateLimit(store, 'ip-1');
  const first = checkRateLimit(store, 'ip-1', { limit: 2, windowMs: 60_000 });
  const second = checkRateLimit(store, 'ip-1', { limit: 2, windowMs: 60_000 });
  const third = checkRateLimit(store, 'ip-1', { limit: 2, windowMs: 60_000 });
  assert.equal(first.allowed, true);
  assert.equal(second.allowed, true);
  assert.equal(third.allowed, false);
  resetRateLimit(store, 'ip-1');
  const fourth = checkRateLimit(store, 'ip-1', { limit: 2, windowMs: 60_000 });
  assert.equal(fourth.allowed, true);
});

test('getClientIp prefers trusted proxy headers and parses first forwarded IP', () => {
  const req = {
    headers: {
      get: (name: string) => {
        if (name === 'x-forwarded-for') return '203.0.113.10, 10.0.0.1';
        return null;
      },
    },
  };
  assert.equal(getClientIp(req), '203.0.113.10');
});

test('upload validation checks magic bytes, SVG safety, and header filenames', () => {
  assert.equal(validateFileMagicBytes(Buffer.from('%PDF-1.7'), '.pdf'), true);
  assert.equal(validateFileMagicBytes(Buffer.from('not-a-pdf'), '.pdf'), false);
  assert.equal(validateFileMagicBytes(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d]), '.png'), true);
  assert.equal(validateFileMagicBytes(Buffer.from([0xff, 0xd8, 0xff, 0xe0]), '.jpg'), true);
  assert.equal(isSvgSafe(Buffer.from('<svg><rect width="10" height="10"/></svg>')), true);
  assert.equal(isSvgSafe(Buffer.from('<svg><script>alert(1)</script></svg>')), false);
  assert.equal(isSvgSafe(Buffer.from('<svg onload="alert(1)"></svg>')), false);
  assert.equal(sanitizeFilenameForHeader('../../evil\r\n"name.pdf'), 'evilname.pdf');
});

test('rbac permissions enforce role boundaries', () => {
  assert.equal(hasPermission('admin', 'users', 'delete'), true);
  assert.equal(hasPermission('editor', 'users', 'read'), false);
  assert.equal(hasPermission('hr', 'careers_ats', 'update'), true);
  assert.equal(hasPermission('media buying', 'leads', 'read'), true);
  assert.equal(isRoleAllowed('author', ['admin', 'editor']), false);
  assert.equal(isRoleAllowed('admin', ['hr']), true);
});
