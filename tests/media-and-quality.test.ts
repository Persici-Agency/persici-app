import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import nextConfig from '@/next.config';

function walkSiteFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkSiteFiles(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

test('next.config serves unoptimized original-quality images', () => {
  assert.equal(nextConfig.images?.unoptimized, true);
});

test('all site Unsplash URLs request at least 1920px width', () => {
  const siteDir = path.join(process.cwd(), 'app', '[lang]', '(site)');
  const lowRes: string[] = [];

  for (const file of walkSiteFiles(siteDir)) {
    const content = fs.readFileSync(file, 'utf8');
    const urls = content.match(/https:\/\/images\.unsplash\.com\/[^\s"'`)]+/g) || [];
    for (const url of urls) {
      const wMatch = url.match(/[?&]w=(\d+)/);
      if (wMatch && Number(wMatch[1]) < 1920) {
        lowRes.push(`${path.relative(process.cwd(), file)}: ${url}`);
      }
    }
  }

  assert.deepEqual(lowRes, []);
});

test('lib/storage reduced-webp preset stays above Full HD clarity', () => {
  const storageSrc = fs.readFileSync(path.join(process.cwd(), 'lib', 'storage.ts'), 'utf8');
  assert.ok(storageSrc.includes('isHighQuality ? 3840 : 2560'));
  assert.ok(storageSrc.includes('isHighQuality ? 94 : 88'));
});
