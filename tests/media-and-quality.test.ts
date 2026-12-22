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

test('media picker keeps attachment details inspector sticky inside scroll container', () => {
  const mediaDir = path.join(
    process.cwd(),
    'app',
    '[lang]',
    '(dashboard)',
    '_shared',
    'components',
    'media'
  );
  const pickerSrc = fs.readFileSync(path.join(mediaDir, 'media-picker-modal.tsx'), 'utf8');
  const browserSrc = fs.readFileSync(path.join(mediaDir, 'media-storage-browser.tsx'), 'utf8');
  const inspectorSrc = fs.readFileSync(path.join(mediaDir, 'media-details-inspector.tsx'), 'utf8');

  assert.ok(pickerSrc.includes('flex-1 min-h-0 overflow-y-auto'));
  assert.ok(browserSrc.includes('relative flex flex-col min-h-full'));
  assert.ok(!browserSrc.includes('flex flex-col h-full'));
  assert.ok(browserSrc.includes('grow min-h-[420px] items-start'));
  assert.ok(browserSrc.includes('self-start h-fit lg:sticky'));
  assert.ok(inspectorSrc.includes('h-fit'));
  assert.ok(inspectorSrc.includes('bg-slate-50/70 shrink-0'));
  assert.ok(inspectorSrc.includes('bg-slate-50 flex items-center justify-between shrink-0'));
  assert.ok(inspectorSrc.includes('overflow-y-auto scrollbar-thin'));
});
