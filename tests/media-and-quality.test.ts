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

test('next.config enables responsive Sharp optimization with full resolution ladder', () => {
  assert.notEqual(nextConfig.images?.unoptimized, true);
  assert.ok(nextConfig.images?.qualities?.includes(70));
  assert.ok(nextConfig.images?.qualities?.includes(80));
  assert.ok(nextConfig.images?.qualities?.includes(85));
  assert.ok(nextConfig.images?.qualities?.includes(90));
  assert.ok(nextConfig.images?.deviceSizes?.includes(828));
  assert.ok(nextConfig.images?.deviceSizes?.includes(1080));
  assert.ok(nextConfig.images?.deviceSizes?.includes(1440));
  assert.ok(nextConfig.images?.deviceSizes?.includes(1920));
  assert.ok(nextConfig.images?.imageSizes?.includes(256));
  assert.ok(nextConfig.images?.imageSizes?.includes(384));
});

test('media library thumbnails use lazy medium resolution while full preview stays original', () => {
  const mediaDir = path.join(
    process.cwd(),
    'app',
    '[lang]',
    '(dashboard)',
    '_shared',
    'components',
    'media'
  );
  const browserSrc = fs.readFileSync(path.join(mediaDir, 'media-storage-browser.tsx'), 'utf8');
  const previewSrc = fs.readFileSync(path.join(mediaDir, 'media-preview-modal.tsx'), 'utf8');
  const thumbSrc = fs.readFileSync(path.join(mediaDir, 'image-preview-thumb.tsx'), 'utf8');

  assert.ok(browserSrc.includes('quality={70}'));
  assert.ok(browserSrc.includes('loading="lazy"'));
  assert.ok(browserSrc.includes('unoptimized={!isOptimizableImageUrl(item.url)}'));
  assert.ok(previewSrc.includes('unoptimized'));
  assert.ok(thumbSrc.includes('buildOptimizedThumbUrl'));
  assert.ok(thumbSrc.includes('loading="lazy"'));
});

test('below-the-fold sections use lazy loading and avatars declare explicit sizes', () => {
  const read = (rel: string) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

  for (const rel of [
    'app/[lang]/(site)/_home/components/home-contact-section.tsx',
    'app/[lang]/(site)/about/_about/components/about-heritage-card.tsx',
    'app/[lang]/(site)/about/_about/components/about-milestones-timeline.tsx',
    'app/[lang]/(site)/client-stories/[slug]/_client-story-detail/components/story-media-showcase.tsx',
  ]) {
    const src = read(rel);
    assert.equal(/\bpriority\b/.test(src), false, `${rel} should not use priority below the fold`);
    assert.ok(src.includes('loading="lazy"'), `${rel} should set loading="lazy"`);
  }

  for (const rel of [
    'app/[lang]/(site)/_shared/components/avatar-social-proof/avatar-social-proof.tsx',
    'app/[lang]/(site)/_home/components/dark-testimonial-card.tsx',
    'app/[lang]/(site)/_home/components/discovery-section.tsx',
    'app/[lang]/(site)/_shared/components/floating-appointment-widget/floating-appointment-widget.tsx',
  ]) {
    const src = read(rel);
    assert.ok(/sizes="\d+px"/.test(src), `${rel} should define explicit small pixel sizes`);
    assert.ok(src.includes('loading="lazy"'), `${rel} should set loading="lazy"`);
  }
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
