import type { CSSProperties } from 'react';
import {
  SLOT_KEY_REGEX,
  isImageDisplayDefault,
  type ImageDimensionValue,
  type ImageDisplayConfig,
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

/**
 * Computes inline styles for the interactive mini-preview box inside the dashboard controls panel.
 */
export function resolvePreviewStyles(config: ImageDisplayConfig): {
  wrapperStyle: CSSProperties;
  mediaStyle: CSSProperties;
  isShrinkWrap: boolean;
} {
  const aspectCss = formatAspectRatioCss(config);
  const positionCss = formatPositionCss(config);
  const isShrinkWrap = config.containerFit === 'fit-image';
  const hasExplicitRatio = Boolean(aspectCss && aspectCss !== 'auto');

  const wrapperStyle: CSSProperties = {
    aspectRatio: hasExplicitRatio && aspectCss ? aspectCss : isShrinkWrap ? 'auto' : '16 / 10',
    width: isShrinkWrap && !hasExplicitRatio ? 'fit-content' : '100%',
    maxWidth: '100%',
    maxHeight: '140px',
  };

  if (config.renderMode === 'background') {
    const mediaStyle: CSSProperties = {
      width: '100%',
      height: '100%',
      backgroundSize: config.backgroundSize === 'default' ? 'cover' : config.backgroundSize,
      backgroundRepeat: config.backgroundRepeat === 'default' ? 'no-repeat' : config.backgroundRepeat,
      backgroundPosition: positionCss || 'center',
    };
    return { wrapperStyle, mediaStyle, isShrinkWrap };
  }

  const mediaStyle: CSSProperties = {
    width: isShrinkWrap && !hasExplicitRatio ? 'auto' : '100%',
    height: isShrinkWrap && !hasExplicitRatio ? 'auto' : '100%',
    maxWidth: '100%',
    maxHeight: '138px',
    display: 'block',
    objectFit: config.objectFit === 'default' ? 'cover' : config.objectFit,
    objectPosition: positionCss || 'center',
  };

  return { wrapperStyle, mediaStyle, isShrinkWrap };
}

export function normalizeUrlForSlotLookup(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const queryIdx = trimmed.search(/[?#]/);
  return queryIdx >= 0 ? trimmed.slice(0, queryIdx) : trimmed;
}
