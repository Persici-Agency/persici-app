'use client';

import { useEffect, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import {
  buildResolutionImageUrl,
  extractOriginalImageUrl,
  normalizeUrlForSlotLookup,
} from '@/lib/media/image-display';
import type { ImageDisplayConfig } from '@/lib/validation/image-display';

const CSS_URL_EXTRACT = /url\(\s*["']?([^"')]+)["']?\s*\)/i;

function isInsideIgnoredArea(el: Element): boolean {
  return Boolean(el.closest('[data-image-display-ignore="true"]'));
}

function findImageWrapperHost(img: HTMLImageElement): HTMLElement {
  const parent = img.parentElement;
  if (!parent) return img;
  const tag = parent.tagName.toLowerCase();
  if (tag === 'picture' && parent.parentElement) {
    return parent.parentElement;
  }
  return parent;
}

function escapeAttrSelector(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }
  return value.replace(/["\\]/g, '\\$&');
}

function applyResolutionToImg(img: HTMLImageElement, cfg: ImageDisplayConfig) {
  if (isInsideIgnoredArea(img)) return;
  if (!cfg.resolution || cfg.resolution === 'default') return;

  const currentAttr = img.getAttribute('src') || img.currentSrc || '';
  const originalSrc = img.dataset.originalSrc || extractOriginalImageUrl(currentAttr);
  if (!originalSrc) return;
  if (!img.dataset.originalSrc) {
    img.dataset.originalSrc = originalSrc;
  }

  const targetUrl = buildResolutionImageUrl(originalSrc, cfg.resolution);
  if (!targetUrl) return;
  if (img.getAttribute('src') !== targetUrl || img.hasAttribute('srcset')) {
    img.removeAttribute('srcset');
    img.removeAttribute('sizes');
    img.setAttribute('src', targetUrl);
  }
}

/**
 * Lightweight client fallback that binds saved ImageDisplayConfig slots and
 * resolution overrides onto <img> / background-image nodes inside <main>,
 * strictly skipping [data-image-display-ignore="true"] areas (e.g. Client Logos Swiper).
 */
export function SiteImageDisplayRuntime({
  configs,
}: {
  configs: ImageDisplayConfig[];
}) {
  const pathname = usePathname();

  const urlLookup = useMemo(() => {
    const map = new Map<string, ImageDisplayConfig>();
    for (const cfg of configs) {
      if (!cfg.imageUrl) continue;
      const clean = extractOriginalImageUrl(cfg.imageUrl);
      if (clean && !map.has(clean)) map.set(clean, cfg);
      const stripped = normalizeUrlForSlotLookup(clean);
      if (stripped && !map.has(stripped)) map.set(stripped, cfg);
    }
    return map;
  }, [configs]);

  const resolutionConfigs = useMemo(
    () => configs.filter((cfg) => Boolean(cfg.resolution && cfg.resolution !== 'default')),
    [configs]
  );

  useEffect(() => {
    if (urlLookup.size === 0 && resolutionConfigs.length === 0) return;

    const matchConfigByUrl = (rawUrl: string | null | undefined): ImageDisplayConfig | null => {
      if (!rawUrl) return null;
      const clean = extractOriginalImageUrl(rawUrl);
      if (!clean) return null;
      const direct = urlLookup.get(clean) || urlLookup.get(normalizeUrlForSlotLookup(clean));
      if (direct) return direct;
      if (typeof window !== 'undefined') {
        try {
          const parsed = new URL(clean, window.location.origin);
          if (parsed.origin === window.location.origin) {
            return (
              urlLookup.get(parsed.pathname) ||
              urlLookup.get(`${parsed.pathname}${parsed.search}`) ||
              null
            );
          }
        } catch {
          return null;
        }
      }
      return null;
    };

    const applyResolutionOverrides = (main: HTMLElement) => {
      for (const cfg of resolutionConfigs) {
        const escaped = escapeAttrSelector(cfg.slotKey);
        if (cfg.renderMode === 'background') {
          const bgNodes = main.querySelectorAll<HTMLElement>(`[data-image-bg-slot="${escaped}"]`);
          for (const node of bgNodes) {
            if (isInsideIgnoredArea(node)) continue;
            const innerImgs = node.querySelectorAll<HTMLImageElement>('img');
            for (const img of innerImgs) {
              applyResolutionToImg(img, cfg);
            }
            const bgValue = node.style.backgroundImage;
            if (!bgValue) continue;
            const match = CSS_URL_EXTRACT.exec(bgValue);
            if (!match?.[1]) continue;
            const originalBg = node.dataset.originalBgUrl || extractOriginalImageUrl(match[1]);
            if (!originalBg) continue;
            if (!node.dataset.originalBgUrl) {
              node.dataset.originalBgUrl = originalBg;
            }
            const targetUrl = buildResolutionImageUrl(originalBg, cfg.resolution);
            const expectedCss = `url("${targetUrl.replace(/"/g, '\\"')}")`;
            if (targetUrl && node.style.backgroundImage !== expectedCss) {
              node.style.backgroundImage = expectedCss;
            }
          }
        } else {
          const slotImgs = main.querySelectorAll<HTMLImageElement>(
            `[data-image-slot="${escaped}"] img`
          );
          for (const img of slotImgs) {
            applyResolutionToImg(img, cfg);
          }
        }
      }
    };

    const applyAnnotations = () => {
      const main = document.querySelector('main');
      if (!main) return;

      if (urlLookup.size > 0) {
        const images = main.querySelectorAll('img');
        for (const img of images) {
          if (isInsideIgnoredArea(img)) continue;
          if (img.closest('[data-image-slot]') || img.closest('[data-image-bg-slot]')) continue;
          const srcAttr = img.getAttribute('src') || img.currentSrc;
          const cfg = matchConfigByUrl(srcAttr);
          if (!cfg || cfg.renderMode !== 'image') continue;
          const host = findImageWrapperHost(img);
          if (host && host !== main && !host.hasAttribute('data-image-slot')) {
            host.setAttribute('data-image-slot', cfg.slotKey);
          }
        }

        const bgNodes = main.querySelectorAll<HTMLElement>('[style*="background-image"]');
        for (const node of bgNodes) {
          if (isInsideIgnoredArea(node)) continue;
          if (node.hasAttribute('data-image-bg-slot')) continue;
          const bgValue = node.style.backgroundImage;
          if (!bgValue) continue;
          const match = CSS_URL_EXTRACT.exec(bgValue);
          if (!match?.[1]) continue;
          const cfg = matchConfigByUrl(match[1]);
          if (cfg && cfg.renderMode === 'background') {
            node.setAttribute('data-image-bg-slot', cfg.slotKey);
          }
        }
      }

      if (resolutionConfigs.length > 0) {
        applyResolutionOverrides(main);
      }
    };

    applyAnnotations();

    const main = document.querySelector('main');
    if (!main) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const observer = new MutationObserver(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(applyAnnotations, 120);
    });
    observer.observe(main, { childList: true, subtree: true });

    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, [pathname, urlLookup, resolutionConfigs]);

  return null;
}
