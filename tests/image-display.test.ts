import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  createDefaultImageDisplayConfig,
  imageDisplayUpsertSchema,
  isImageDisplayDefault,
} from '@/lib/validation/image-display';
import {
  buildSlotCssRules,
  buildAllImageDisplayCss,
  buildOptimizedThumbUrl,
  buildResolutionImageUrl,
  extractOriginalImageUrl,
  formatPositionCss,
  isOptimizableImageUrl,
  resolvePreviewStyles,
} from '@/lib/media/image-display';

describe('Image display validation & CSS generation', () => {
  it('treats unmodified configs as default and skips emitting CSS', () => {
    const cfg = createDefaultImageDisplayConfig('page:home:approachTeamImage', 'image');
    assert.equal(isImageDisplayDefault(cfg), true);
    assert.equal(buildSlotCssRules(cfg), '');
  });

  it('validates custom ratios, dimensions, fits, custom X/Y position, and container fit', () => {
    const payload = {
      slotKey: 'page:about:purpose',
      imageUrl: 'https://cdn.example.com/about/purpose.webp',
      renderMode: 'image' as const,
      width: { value: 640, unit: 'px' as const },
      height: { value: null, unit: 'auto' as const },
      aspectRatio: 'custom' as const,
      customRatioW: 16,
      customRatioH: 9,
      objectFit: 'contain' as const,
      backgroundSize: 'default' as const,
      backgroundRepeat: 'default' as const,
      position: 'custom' as const,
      positionX: { value: 30, unit: '%' as const },
      positionY: { value: 75, unit: '%' as const },
      containerFit: 'fit-image' as const,
      resolution: 'default' as const,
    };

    const parsed = imageDisplayUpsertSchema.safeParse(payload);
    assert.equal(parsed.success, true);
    assert.equal(isImageDisplayDefault(payload), false);
    assert.equal(formatPositionCss(payload), '30% 75%');

    const css = buildSlotCssRules(payload);
    assert.ok(css.includes('[data-image-slot="page:about:purpose"]'));
    assert.ok(css.includes('width: 640px !important;'));
    assert.ok(css.includes('max-width: 100% !important;'));
    assert.ok(css.includes('aspect-ratio: 16 / 9 !important;'));
    assert.ok(css.includes('position: static !important;'));
    assert.ok(css.includes('object-fit: contain !important;'));
    assert.ok(css.includes('object-position: 30% 75% !important;'));
  });

  it('supports background mode with background-size, repeat, and inner img sync', () => {
    const cfg = {
      ...createDefaultImageDisplayConfig('page:shared-contact:bgImage', 'background'),
      backgroundSize: '100% 100%' as const,
      backgroundRepeat: 'no-repeat' as const,
      position: 'custom' as const,
      positionX: { value: -12, unit: 'px' as const },
      positionY: { value: 1.5, unit: 'rem' as const },
    };

    const parsed = imageDisplayUpsertSchema.safeParse(cfg);
    assert.equal(parsed.success, true);

    const css = buildAllImageDisplayCss([cfg]);
    assert.ok(css.includes('[data-image-bg-slot="page:shared-contact:bgImage"]'));
    assert.ok(css.includes('background-size: 100% 100% !important;'));
    assert.ok(css.includes('background-repeat: no-repeat !important;'));
    assert.ok(css.includes('background-position: -12px 1.5rem !important;'));
    assert.ok(css.includes('object-fit: fill !important;'));
    assert.ok(css.includes('object-position: -12px 1.5rem !important;'));
  });

  it('rejects CSS injection payloads in slotKey and invalid enum/range values', () => {
    const base = createDefaultImageDisplayConfig('page:home:hero');
    assert.equal(
      imageDisplayUpsertSchema.safeParse({
        ...base,
        slotKey: 'foo"] { background: red }',
      }).success,
      false
    );
    assert.equal(
      imageDisplayUpsertSchema.safeParse({
        ...base,
        width: { value: -10, unit: 'px' },
      }).success,
      false
    );
    assert.equal(
      imageDisplayUpsertSchema.safeParse({
        ...base,
        aspectRatio: '5/7',
      }).success,
      false
    );
    assert.equal(
      imageDisplayUpsertSchema.safeParse({
        ...base,
        extraProp: 'nope',
      }).success,
      false
    );
  });

  it('explicitly excludes the Client Logos Swiper from image display overrides', () => {
    const swiperPath = path.join(
      process.cwd(),
      'app/[lang]/(site)/_shared/components/swiper-wrapper/swiper-wrapper.tsx'
    );
    const swiperSource = fs.readFileSync(swiperPath, 'utf8');
    assert.ok(swiperSource.includes('data-image-display-ignore="true"'));

    const logosEditorPath = path.join(
      process.cwd(),
      'app/[lang]/(dashboard)/_shared/components/editor/client-logos-editor.tsx'
    );
    const logosEditorSource = fs.readFileSync(logosEditorPath, 'utf8');
    assert.equal(logosEditorSource.includes('ImageDisplayControls'), false);
  });

  it('scales the live mini-preview proportionally to the exact active ratio', () => {
    const parsePx = (v: string | number | undefined) => Number(String(v).replace('px', ''));

    // Portrait 9:16 -> taller than wide
    const portrait = resolvePreviewStyles({
      ...createDefaultImageDisplayConfig('page:home:story'),
      aspectRatio: '9/16',
    });
    assert.ok(parsePx(portrait.wrapperStyle.width) < parsePx(portrait.wrapperStyle.height));
    assert.equal(portrait.wrapperStyle.height, '180px');
    assert.equal(portrait.ratioLabel, '9:16');

    // Square 1:1 -> equal dimensions
    const square = resolvePreviewStyles({
      ...createDefaultImageDisplayConfig('page:home:avatar'),
      aspectRatio: '1/1',
    });
    assert.equal(square.wrapperStyle.width, square.wrapperStyle.height);
    assert.equal(square.ratioLabel, '1:1');

    // Landscape 21:9 -> wider than tall
    const ultraWide = resolvePreviewStyles({
      ...createDefaultImageDisplayConfig('page:home:banner'),
      aspectRatio: '21/9',
    });
    assert.ok(parsePx(ultraWide.wrapperStyle.width) > parsePx(ultraWide.wrapperStyle.height));
    assert.equal(ultraWide.wrapperStyle.width, '240px');

    // Setting ONLY custom width must NOT blow up the preview box
    const widthOnly = resolvePreviewStyles(
      {
        ...createDefaultImageDisplayConfig('page:home:card'),
        width: { value: 900, unit: 'px' },
      },
      { defaultAspectRatio: '4:3' }
    );
    assert.ok(parsePx(widthOnly.wrapperStyle.width) <= 240);
    assert.equal(widthOnly.ratioLabel, '4:3');

    // Matching custom W + H pair sets proportional ratio (800x400 -> 2:1 -> 240x120)
    const whPair = resolvePreviewStyles({
      ...createDefaultImageDisplayConfig('page:home:custom'),
      width: { value: 800, unit: 'px' },
      height: { value: 400, unit: 'px' },
    });
    assert.equal(whPair.wrapperStyle.width, '240px');
    assert.equal(whPair.wrapperStyle.height, '120px');

    // Original (Auto) uses natural image dimensions
    const autoNatural = resolvePreviewStyles(
      {
        ...createDefaultImageDisplayConfig('page:home:natural'),
        aspectRatio: 'auto',
      },
      { naturalWidth: 1000, naturalHeight: 2000 }
    );
    assert.equal(autoNatural.wrapperStyle.width, '90px');
    assert.equal(autoNatural.wrapperStyle.height, '180px');
    assert.equal(autoNatural.ratioLabel, '1000×2000');
  });

  it('uses explicit save-only drafts and gates multi-image selector on multiple images', () => {
    const contextPath = path.join(
      process.cwd(),
      'app/[lang]/(dashboard)/_shared/components/media/image-display-admin-context.tsx'
    );
    const contextSource = fs.readFileSync(contextPath, 'utf8');
    assert.ok(contextSource.includes('savePendingChanges'));
    assert.ok(contextSource.includes('discardDraft'));
    assert.equal(contextSource.includes('keepalive: true'), false);

    const controlsPath = path.join(
      process.cwd(),
      'app/[lang]/(dashboard)/_shared/components/media/image-display-controls.tsx'
    );
    const controlsSource = fs.readFileSync(controlsPath, 'utf8');
    assert.ok(controlsSource.includes('const isMultiImage = validImages.length > 1;'));
    assert.ok(controlsSource.includes('{isMultiImage && ('));
  });

  it('validates resolution presets and builds safe optimized/override URLs', () => {
    const base = createDefaultImageDisplayConfig('page:home:approachTeamImage', 'image');
    const customRes = { ...base, resolution: '1080' as const };
    assert.equal(isImageDisplayDefault(customRes), false);
    assert.equal(imageDisplayUpsertSchema.safeParse(customRes).success, true);
    assert.equal(
      imageDisplayUpsertSchema.safeParse({ ...base, resolution: '9999' }).success,
      false
    );

    const r2Url = 'https://pub-e908bcd9e763481eb2c8ac2e24869f18.r2.dev/projects/demo.webp';
    assert.equal(isOptimizableImageUrl(r2Url), true);
    assert.equal(isOptimizableImageUrl('https://images.unsplash.com/photo-1?w=1920'), true);
    assert.equal(isOptimizableImageUrl('/images/hero.webp'), true);
    assert.equal(isOptimizableImageUrl('/icons/badge.svg'), false);
    assert.equal(isOptimizableImageUrl('/images/footer/footer.gif'), false);
    assert.equal(isOptimizableImageUrl('https://evil.example.com/a.jpg'), false);

    const resUrl = buildResolutionImageUrl(r2Url, '1080');
    assert.ok(resUrl.startsWith('/_next/image?url='));
    assert.ok(resUrl.includes('&w=1080&q=85'));
    assert.equal(extractOriginalImageUrl(resUrl), r2Url);
    assert.equal(buildResolutionImageUrl(resUrl, 'original'), r2Url);
    assert.equal(buildResolutionImageUrl(resUrl, 'default'), r2Url);
    assert.equal(
      buildResolutionImageUrl('https://evil.example.com/a.jpg', '640'),
      'https://evil.example.com/a.jpg'
    );

    const thumbUrl = buildOptimizedThumbUrl(r2Url, 256, 70);
    assert.ok(thumbUrl.startsWith('/_next/image?url='));
    assert.ok(thumbUrl.includes('&w=256&q=70'));
  });
});
