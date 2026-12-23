import type { CSSProperties } from 'react';
import {
  SLOT_KEY_REGEX,
  isImageDisplayDefault,
  type ImageDimensionValue,
  type ImageDisplayConfig,
  type ImageResolutionPreset,
} from '@/lib/validation/image-display';

export function escapeCssAttrValue(value: string): string {
  return value.replace(/[\r\n\0\f]/g, '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function formatDimensionCss(dim: ImageDimensionValue<string>): string | null {
  if (!dim || dim.unit === 'default') return null;
  if (dim.unit === 'auto') return 'auto';
  if (typeof dim.value !== 'number' || !Number.isFinite(dim.value) || dim.value < 0) {
    return null;
  }
  return `${dim.value}${dim.unit}`;
}

export function formatAspectRatioCss(config: ImageDisplayConfig): string | null {
  if (config.aspectRatio === 'default') return null;
  if (config.aspectRatio === 'auto') return 'auto';
  if (config.aspectRatio === 'custom') {
    if (
      typeof config.customRatioW === 'number' &&
      Number.isFinite(config.customRatioW) &&
      config.customRatioW > 0 &&
      typeof config.customRatioH === 'number' &&
      Number.isFinite(config.customRatioH) &&
      config.customRatioH > 0
    ) {
      return `${config.customRatioW} / ${config.customRatioH}`;
    }
    return null;
  }
  return config.aspectRatio.replace('/', ' / ');
}

export function formatPositionCss(config: ImageDisplayConfig): string | null {
  if (config.position === 'default') return null;
  if (config.position === 'custom') {
    const xVal = Number.isFinite(config.positionX.value) ? config.positionX.value : 50;
    const yVal = Number.isFinite(config.positionY.value) ? config.positionY.value : 50;
    return `${xVal}${config.positionX.unit} ${yVal}${config.positionY.unit}`;
  }
  return config.position;
}

function mapBackgroundSizeToObjectFit(bgSize: ImageDisplayConfig['backgroundSize']): string | null {
  switch (bgSize) {
    case 'cover':
      return 'cover';
    case 'contain':
      return 'contain';
    case '100% 100%':
      return 'fill';
    case 'auto':
      return 'none';
    default:
      return null;
  }
}

/**
 * Generates sanitized, slot-scoped CSS rules for a single ImageDisplayConfig.
 * Only emits allowlisted enums and finite numeric values to prevent CSS injection.
 */
export function buildSlotCssRules(config: ImageDisplayConfig): string {
  if (!config || !SLOT_KEY_REGEX.test(config.slotKey) || isImageDisplayDefault(config)) {
    return '';
  }

  const esc = escapeCssAttrValue(config.slotKey);
  const widthCss = formatDimensionCss(config.width);
  const heightCss = formatDimensionCss(config.height);
  const aspectCss = formatAspectRatioCss(config);
  const positionCss = formatPositionCss(config);
  const hasExplicitRatio = Boolean(aspectCss && aspectCss !== 'auto');

  const rules: string[] = [];

  if (config.renderMode === 'background') {
    const bgDecls: string[] = [];
    const bgImgDecls: string[] = [];
    const hostDecls: string[] = [];

    if (config.backgroundSize !== 'default') {
      bgDecls.push(`background-size: ${config.backgroundSize} !important;`);
      if (config.backgroundSize === '100% auto') {
        bgImgDecls.push(
          'width: 100% !important;',
          'height: auto !important;',
          'object-fit: contain !important;'
        );
      } else if (config.backgroundSize === 'auto 100%') {
        bgImgDecls.push(
          'width: auto !important;',
          'height: 100% !important;',
          'object-fit: contain !important;'
        );
      } else {
        const mappedFit = mapBackgroundSizeToObjectFit(config.backgroundSize);
        if (mappedFit) {
          bgImgDecls.push(`object-fit: ${mappedFit} !important;`);
        }
      }
    }
    if (config.backgroundRepeat !== 'default') {
      bgDecls.push(`background-repeat: ${config.backgroundRepeat} !important;`);
    }
    if (positionCss) {
      bgDecls.push(`background-position: ${positionCss} !important;`);
      bgImgDecls.push(`object-position: ${positionCss} !important;`);
    }

    if (config.containerFit === 'fill-section') {
      hostDecls.push('width: 100% !important;', 'max-width: 100% !important;');
    } else if (widthCss) {
      hostDecls.push(`width: ${widthCss} !important;`, 'max-width: 100% !important;');
    }
    if (heightCss) {
      hostDecls.push(`height: ${heightCss} !important;`, 'min-height: 0 !important;');
    } else if (hasExplicitRatio && aspectCss) {
      hostDecls.push(`aspect-ratio: ${aspectCss} !important;`, 'min-height: 0 !important;');
    }

    if (bgDecls.length > 0) {
      rules.push(`[data-image-bg-slot="${esc}"] { ${bgDecls.join(' ')} }`);
    }
    if (bgImgDecls.length > 0) {
      rules.push(`[data-image-bg-slot="${esc}"] img { ${bgImgDecls.join(' ')} }`);
    }
    if (hostDecls.length > 0) {
      rules.push(
        `[data-image-bg-host="${esc}"], [data-image-bg-slot="${esc}"]:not(.inset-0) { ${hostDecls.join(' ')} }`
      );
    }

    return rules.join('\n');
  }

  // Standard image mode
  const wrapperDecls: string[] = [];
  const imgDecls: string[] = [];

  if (config.containerFit === 'fit-image') {
    const resolvedWrapperWidth = widthCss || (hasExplicitRatio ? '100%' : 'fit-content');
    wrapperDecls.push(
      `width: ${resolvedWrapperWidth} !important;`,
      'max-width: 100% !important;',
      `height: ${heightCss || 'auto'} !important;`,
      'min-height: 0 !important;',
      `aspect-ratio: ${hasExplicitRatio && aspectCss ? aspectCss : 'auto'} !important;`
    );
    imgDecls.push(
      'position: static !important;',
      'inset: auto !important;',
      'display: block !important;',
      `width: ${widthCss || hasExplicitRatio ? '100%' : 'auto'} !important;`,
      `height: ${heightCss ? '100%' : 'auto'} !important;`,
      'max-width: 100% !important;'
    );
  } else {
    if (config.containerFit === 'fill-section') {
      wrapperDecls.push('width: 100% !important;', 'max-width: 100% !important;');
    } else if (widthCss) {
      wrapperDecls.push(`width: ${widthCss} !important;`, 'max-width: 100% !important;');
    }

    if (aspectCss === 'auto') {
      wrapperDecls.push(
        'aspect-ratio: auto !important;',
        `height: ${heightCss || 'auto'} !important;`,
        'min-height: 0 !important;'
      );
      imgDecls.push(
        'position: static !important;',
        'inset: auto !important;',
        'display: block !important;',
        'width: 100% !important;',
        `height: ${heightCss ? '100%' : 'auto'} !important;`
      );
    } else if (hasExplicitRatio && aspectCss) {
      wrapperDecls.push(
        `aspect-ratio: ${aspectCss} !important;`,
        'min-height: 0 !important;',
        `height: ${heightCss || 'auto'} !important;`
      );
    } else if (heightCss) {
      wrapperDecls.push(`height: ${heightCss} !important;`, 'min-height: 0 !important;');
    }
  }

  if (config.objectFit !== 'default') {
    imgDecls.push(`object-fit: ${config.objectFit} !important;`);
  }
  if (positionCss) {
    imgDecls.push(`object-position: ${positionCss} !important;`);
  }

  if (wrapperDecls.length > 0) {
    const wrapperSel = `[data-image-slot="${esc}"]`;
    rules.push(`${wrapperSel} { ${wrapperDecls.join(' ')} }`);
    rules.push(`${wrapperSel} [data-shaped-inner] { ${wrapperDecls.join(' ')} }`);
  }
  if (imgDecls.length > 0) {
    rules.push(`[data-image-slot="${esc}"] img { ${imgDecls.join(' ')} }`);
  }

  return rules.join('\n');
}

export function buildAllImageDisplayCss(configs: ImageDisplayConfig[]): string {
  if (!Array.isArray(configs) || configs.length === 0) return '';
  const chunks: string[] = [];
  for (const cfg of configs) {
    const rule = buildSlotCssRules(cfg);
    if (rule) chunks.push(rule);
  }
  return chunks.join('\n');
}

export interface PreviewStyleOptions {
  defaultAspectRatio?: string;
  defaultWidth?: string;
  defaultHeight?: string;
  naturalWidth?: number | null;
  naturalHeight?: number | null;
  maxStageWidth?: number;
  maxStageHeight?: number;
}

export interface ResolvedPreviewRatio {
  w: number;
  h: number;
  label: string;
  source: 'explicit' | 'dimensions' | 'natural' | 'default';
}

export function parseAspectRatioNumber(raw?: string): { w: number; h: number } | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed === 'auto' || trimmed === 'default') return null;
  const m = trimmed.match(/^(\d+(?:\.\d+)?)\s*[:/]\s*(\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const w = Number(m[1]);
  const h = Number(m[2]);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return null;
  return { w, h };
}

export function parsePixelNumber(raw?: string): number | null {
  if (!raw || typeof raw !== 'string') return null;
  const m = raw.trim().toLowerCase().match(/^(\d+(?:\.\d+)?)\s*px$/);
  if (!m) return null;
  const val = Number(m[1]);
  return Number.isFinite(val) && val > 0 ? val : null;
}

function formatRatioNum(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
}

/**
 * Resolves the true proportional aspect ratio for the dashboard mini-preview frame.
 * Never returns raw pixel widths — only a clean W:H ratio so the preview stays bounded
 * inside the preview stage while accurately reflecting every ratio change live.
 */
export function resolvePreviewRatio(
  config: ImageDisplayConfig,
  options?: PreviewStyleOptions
): ResolvedPreviewRatio {
  const hasNatural =
    typeof options?.naturalWidth === 'number' &&
    Number.isFinite(options.naturalWidth) &&
    options.naturalWidth > 0 &&
    typeof options?.naturalHeight === 'number' &&
    Number.isFinite(options.naturalHeight) &&
    options.naturalHeight > 0;

  // 1. Explicit aspect ratio preset or custom W:H
  if (config.aspectRatio === 'custom') {
    if (
      typeof config.customRatioW === 'number' &&
      Number.isFinite(config.customRatioW) &&
      config.customRatioW > 0 &&
      typeof config.customRatioH === 'number' &&
      Number.isFinite(config.customRatioH) &&
      config.customRatioH > 0
    ) {
      return {
        w: config.customRatioW,
        h: config.customRatioH,
        label: `${formatRatioNum(config.customRatioW)}:${formatRatioNum(config.customRatioH)}`,
        source: 'explicit',
      };
    }
  } else if (config.aspectRatio !== 'default' && config.aspectRatio !== 'auto') {
    const parsed = parseAspectRatioNumber(config.aspectRatio);
    if (parsed) {
      return {
        w: parsed.w,
        h: parsed.h,
        label: `${formatRatioNum(parsed.w)}:${formatRatioNum(parsed.h)}`,
        source: 'explicit',
      };
    }
  }

  // 2. Original (Auto) ratio or Fit-to-Image without explicit ratio
  if (
    hasNatural &&
    (config.aspectRatio === 'auto' || config.containerFit === 'fit-image')
  ) {
    const nw = options!.naturalWidth!;
    const nh = options!.naturalHeight!;
    return {
      w: nw,
      h: nh,
      label: `${Math.round(nw)}×${Math.round(nh)}`,
      source: 'natural',
    };
  }

  // 3. Matching custom Width + Height pair (same unit, both > 0) defines a true W/H ratio
  const numericUnits = new Set(['px', 'rem', '%']);
  if (
    numericUnits.has(config.width.unit) &&
    config.width.unit === config.height.unit &&
    typeof config.width.value === 'number' &&
    Number.isFinite(config.width.value) &&
    config.width.value > 0 &&
    typeof config.height.value === 'number' &&
    Number.isFinite(config.height.value) &&
    config.height.value > 0
  ) {
    return {
      w: config.width.value,
      h: config.height.value,
      label: `${formatRatioNum(config.width.value)}:${formatRatioNum(config.height.value)} (W/H)`,
      source: 'dimensions',
    };
  }

  // 4. Slot default aspect ratio
  const defaultRatio = parseAspectRatioNumber(options?.defaultAspectRatio);
  if (defaultRatio) {
    return {
      w: defaultRatio.w,
      h: defaultRatio.h,
      label: `${formatRatioNum(defaultRatio.w)}:${formatRatioNum(defaultRatio.h)}`,
      source: 'default',
    };
  }

  // 5. Slot default W/H px pair
  const defaultW = parsePixelNumber(options?.defaultWidth);
  const defaultH = parsePixelNumber(options?.defaultHeight);
  if (defaultW && defaultH) {
    return {
      w: defaultW,
      h: defaultH,
      label: `${Math.round(defaultW)}:${Math.round(defaultH)}`,
      source: 'default',
    };
  }

  // 6. Natural image ratio if available
  if (hasNatural) {
    const nw = options!.naturalWidth!;
    const nh = options!.naturalHeight!;
    return {
      w: nw,
      h: nh,
      label: `${Math.round(nw)}×${Math.round(nh)}`,
      source: 'natural',
    };
  }

  // 7. Safe universal fallback
  return { w: 16, h: 10, label: '16:10', source: 'default' };
}

/**
 * Computes exact proportional inline styles for the interactive mini-preview box
 * inside the dashboard controls panel.
 */
export function resolvePreviewStyles(
  config: ImageDisplayConfig,
  options?: PreviewStyleOptions
): {
  wrapperStyle: CSSProperties;
  mediaStyle: CSSProperties;
  isShrinkWrap: boolean;
  ratioLabel: string;
} {
  const positionCss = formatPositionCss(config);
  const isShrinkWrap = config.containerFit === 'fit-image';
  const resolved = resolvePreviewRatio(config, options);

  const maxStageWidth = options?.maxStageWidth ?? 240;
  const maxStageHeight = options?.maxStageHeight ?? 180;
  const clampedRatio = Math.max(0.2, Math.min(6, resolved.w / resolved.h));
  const stageRatio = maxStageWidth / maxStageHeight;

  let boxWidth: number;
  let boxHeight: number;
  if (clampedRatio >= stageRatio) {
    boxWidth = maxStageWidth;
    boxHeight = Math.max(36, Math.round(maxStageWidth / clampedRatio));
  } else {
    boxHeight = maxStageHeight;
    boxWidth = Math.max(36, Math.round(maxStageHeight * clampedRatio));
  }

  const wrapperStyle: CSSProperties = {
    width: `${boxWidth}px`,
    height: `${boxHeight}px`,
    maxWidth: '100%',
    aspectRatio: `${resolved.w} / ${resolved.h}`,
  };

  if (config.renderMode === 'background') {
    const mediaStyle: CSSProperties = {
      width: '100%',
      height: '100%',
      backgroundSize: config.backgroundSize === 'default' ? 'cover' : config.backgroundSize,
      backgroundRepeat: config.backgroundRepeat === 'default' ? 'no-repeat' : config.backgroundRepeat,
      backgroundPosition: positionCss || 'center',
    };
    return { wrapperStyle, mediaStyle, isShrinkWrap, ratioLabel: resolved.label };
  }

  const mediaStyle: CSSProperties = {
    width: '100%',
    height: '100%',
    display: 'block',
    objectFit: config.objectFit === 'default' ? 'cover' : config.objectFit,
    objectPosition: positionCss || 'center',
  };

  return { wrapperStyle, mediaStyle, isShrinkWrap, ratioLabel: resolved.label };
}

export function normalizeUrlForSlotLookup(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const queryIdx = trimmed.search(/[?#]/);
  return queryIdx >= 0 ? trimmed.slice(0, queryIdx) : trimmed;
}

const OPTIMIZABLE_EXACT_HOSTS = new Set([
  'images.unsplash.com',
  'pub-e908bcd9e763481eb2c8ac2e24869f18.r2.dev',
]);

const NON_OPTIMIZABLE_EXT_REGEX = /\.(?:svg|gif|ico)$/i;

export const RESOLUTION_QUALITY_MAP: Record<
  Exclude<ImageResolutionPreset, 'default' | 'original'>,
  number
> = {
  '384': 75,
  '640': 80,
  '828': 80,
  '1080': 85,
  '1440': 85,
  '1920': 90,
  '2560': 90,
};

/**
 * Unwraps a Next.js /_next/image optimizer URL back to its original source URL.
 */
export function extractOriginalImageUrl(rawUrl: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/_next/image?') || trimmed.includes('/_next/image?')) {
    try {
      const parsed = new URL(trimmed, 'http://localhost');
      if (parsed.pathname === '/_next/image') {
        const inner = parsed.searchParams.get('url');
        if (inner) return inner.trim();
      }
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

/**
 * Checks whether a URL is safe and allowlisted for Next.js /_next/image Sharp optimization.
 * Rejects SVG/GIF/ICO, data/blob URLs, and arbitrary external hostnames not in remotePatterns.
 */
export function isOptimizableImageUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = extractOriginalImageUrl(rawUrl);
  if (!trimmed) return false;
  if (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/_next/image')
  ) {
    return false;
  }

  if (trimmed.startsWith('/')) {
    const cleanPath = normalizeUrlForSlotLookup(trimmed);
    return !NON_OPTIMIZABLE_EXT_REGEX.test(cleanPath);
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    const isAllowedHost = OPTIMIZABLE_EXACT_HOSTS.has(host) || host.endsWith('.r2.dev');
    if (!isAllowedHost) return false;
    return !NON_OPTIMIZABLE_EXT_REGEX.test(parsed.pathname);
  } catch {
    return false;
  }
}

/**
 * Builds a lightweight /_next/image URL for compact dashboard thumbnails and grids.
 */
export function buildOptimizedThumbUrl(
  rawUrl: string,
  width: 128 | 256 | 384 | 480 = 256,
  quality: 70 | 75 | 80 = 75
): string {
  const clean = extractOriginalImageUrl(rawUrl);
  if (!clean || !isOptimizableImageUrl(clean)) return clean;
  return `/_next/image?url=${encodeURIComponent(clean)}&w=${width}&q=${quality}`;
}

/**
 * Builds a resolution-capped URL for a saved ImageDisplayConfig resolution override.
 */
export function buildResolutionImageUrl(
  rawUrl: string,
  resolution: ImageResolutionPreset
): string {
  const original = extractOriginalImageUrl(rawUrl);
  if (!original || resolution === 'default' || resolution === 'original') {
    return original;
  }
  if (!isOptimizableImageUrl(original)) {
    return original;
  }
  const quality = RESOLUTION_QUALITY_MAP[resolution];
  return `/_next/image?url=${encodeURIComponent(original)}&w=${resolution}&q=${quality}`;
}
