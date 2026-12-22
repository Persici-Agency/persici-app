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
  formatPositionCss,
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
});
