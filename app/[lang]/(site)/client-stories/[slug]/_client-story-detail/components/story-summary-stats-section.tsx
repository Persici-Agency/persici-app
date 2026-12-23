'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  DEFAULT_CLIENT_STORY_DETAIL_SPACING,
  resolveBilingualText,
  type ClientStoryDetail,
  type ClientStoryDetailSpacingConfig,
} from '../../../_client-stories/types';
import { sanitizeCmsHtml } from '@/lib/security/sanitize-html';
import { isOptimizableImageUrl } from '@/lib/media/image-display';
import { sectionContainer } from '@shared/constants';
import { CountUp } from '@shared/components/count-up';
import { StoryHeroImageSlider, type StoryHeroSlideItem } from './story-hero-image-slider';

export interface StorySummaryStatsSectionProps {
  story: ClientStoryDetail;
  lang: string;
  spacingConfig?: ClientStoryDetailSpacingConfig;
}

function normalizeSummaryHtml(raw: string): string {
  if (!raw) return '';
  return raw.replace(
    /&lt;(\/?(?:b|strong|i|em|u|p|br|ul|ol|li|a)(?:\s+[^&]*?)?)&gt;/gi,
    '<$1>'
  );
}

function truncateHtmlPreservingInlineTags(html: string, maxChars: number): string {
  const tokens = html.match(/<[^>]+>|[^<]+/g) || [];
  let visibleCount = 0;
  let result = '';
  const openTags: string[] = [];
  const selfClosing = new Set(['br', 'hr', 'img']);

  for (const token of tokens) {
    if (token.startsWith('<')) {
      const closeMatch = token.match(/^<\/([a-z0-9]+)\s*>/i);
      const openMatch = token.match(/^<([a-z0-9]+)(?:\s[^>]*)?>/i);
      if (closeMatch) {
        const tag = closeMatch[1].toLowerCase();
        if (tag === 'p' || tag === 'div') {
          result += ' ';
        } else {
          const idx = openTags.lastIndexOf(tag);
          if (idx !== -1) openTags.splice(idx, 1);
          result += token;
        }
      } else if (openMatch) {
        const tag = openMatch[1].toLowerCase();
        if (tag === 'p' || tag === 'div') {
          // Flatten block paragraph wrappers for inline Read More truncation
        } else if (selfClosing.has(tag) || token.endsWith('/>')) {
          result += token;
        } else {
          openTags.push(tag);
          result += token;
        }
      }
    } else {
      const remaining = maxChars - visibleCount;
      if (remaining <= 0) break;
      if (token.length <= remaining) {
        result += token;
        visibleCount += token.length;
      } else {
        result += token.slice(0, remaining).trimEnd() + '...';
        visibleCount = maxChars;
        break;
      }
    }
  }

  for (let i = openTags.length - 1; i >= 0; i--) {
    result += `</${openTags[i]}>`;
  }
  return result.trim();
}

export function StorySummaryStatsSection({
  story,
  lang,
  spacingConfig = DEFAULT_CLIENT_STORY_DETAIL_SPACING,
}: StorySummaryStatsSectionProps) {
  const isRtl = lang === 'ar';
  const [isExpanded, setIsExpanded] = useState(false);

  const rawSummary = story.executiveSummary[lang as 'en' | 'ar'] || story.executiveSummary.en || '';
  const summary = normalizeSummaryHtml(rawSummary);
  const metrics = story.metrics || [];
  const isHtmlSummary = summary.includes('<') && summary.includes('>');
  const plainSummary = isHtmlSummary ? summary.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : summary;

  // Threshold for truncation
  const CHAR_LIMIT = 180;
  const isLong = plainSummary.length > CHAR_LIMIT;
  const displaySummary =
    isLong && !isExpanded
      ? isHtmlSummary
        ? truncateHtmlPreservingInlineTags(summary, CHAR_LIMIT)
        : `${plainSummary.slice(0, CHAR_LIMIT).trim()}...`
      : summary;

  return (
    <section
      data-header-luminance="light"
      dir={isRtl ? 'rtl' : 'ltr'}
      style={{
        paddingTop: `clamp(2rem, 5vw, ${spacingConfig.summarySectionPaddingY}px)`,
        paddingBottom: `clamp(2rem, 5vw, ${spacingConfig.summarySectionPaddingY}px)`,
      }}
      className="relative w-full bg-white border-b border-slate-200/80"
    >
      <div className={sectionContainer}>
        {/* Two-Column Grid: Left Content (Summary + Metrics), Right Visual */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Column: Summary heading + normal text with read more + metrics row */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              {/* Summary Heading */}
              <h2
                style={{ marginBottom: `${spacingConfig.summaryTitleGap}px` }}
                className="font-primary text-3xl sm:text-4xl font-normal tracking-tight text-slate-900"
              >
                {isRtl ? 'الملخص' : 'Summary'}
              </h2>

              {/* Normal Size Paragraph with Read More */}
              <div className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
                {isHtmlSummary ? (
                  <span
                    className="inline [&_p]:inline [&_div]:inline [&_strong]:font-semibold [&_strong]:text-slate-800 [&_b]:font-semibold [&_b]:text-slate-800 [&_em]:italic [&_i]:italic [&_u]:underline"
                    dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(displaySummary) }}
                  />
                ) : (
                  <span>{displaySummary}</span>
                )}
                {isLong && (
                  <button
                    type="button"
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="inline-flex items-center font-semibold text-persici-crimson hover:text-persici-crimson/80 hover:underline ms-1.5 transition-colors cursor-pointer text-sm sm:text-base select-none"
                  >
                    {isExpanded ? (isRtl ? 'عرض أقل' : 'Read less') : (isRtl ? 'اقرأ المزيد' : 'Read more')}
                  </button>
                )}
              </div>
            </div>

            {/* Metrics Row (placed at the bottom of the left column) */}
            {metrics.length > 0 && (
              <div
                style={{ marginTop: `${spacingConfig.summaryToMetricsGap}px` }}
                className="pt-6 border-t border-slate-100"
              >
                <div
                  className={`grid gap-6 sm:gap-8 items-start ${
                    metrics.length === 2
                      ? 'grid-cols-2 max-w-md'
                      : metrics.length === 3
                      ? 'grid-cols-2 sm:grid-cols-3'
                      : 'grid-cols-2 sm:grid-cols-4'
                  }`}
                >
                  {metrics.map((metric, idx) => {
                    const label = metric.label[lang as 'en' | 'ar'] || metric.label.en;
                    return (
                      <div key={idx} className="flex flex-col">
                        <div className="font-primary text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold text-slate-900 tracking-tight leading-none">
                          <CountUp value={metric.value} />
                        </div>
                        <span className="mt-2 text-xs sm:text-sm font-normal text-slate-600 leading-snug max-w-[150px]">
                          {label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Featured Image or Interactive Hero Image Slider */}
          <div className="lg:col-span-6 w-full">
            {(() => {
              const baseTitle =
                resolveBilingualText(story.title, lang) ||
                resolveBilingualText(story.client, lang);
              const sliderConfig = story.heroSlider;
              const extraSliderImages = (sliderConfig?.images || []).filter(
                (img) => Boolean(img?.src?.trim())
              );

              if (sliderConfig?.enabled && extraSliderImages.length > 0) {
                const heroSlides: StoryHeroSlideItem[] = [
                  {
                    src: story.heroImage,
                    alt: baseTitle,
                  },
                  ...extraSliderImages.map((img, idx) => ({
                    src: img.src,
                    alt:
                      img.alt?.[lang as 'en' | 'ar'] ||
                      img.alt?.en ||
                      `${baseTitle} — ${idx + 2}`,
                  })),
                ];

                return (
                  <StoryHeroImageSlider
                    key={`${story.slug}-${Boolean(sliderConfig.infinite)}-${heroSlides.length}`}
                    slides={heroSlides}
                    autoScroll={sliderConfig.autoScroll ?? true}
                    infinite={sliderConfig.infinite ?? true}
                    intervalMs={sliderConfig.intervalMs ?? 4000}
                    transitionMs={sliderConfig.transitionMs ?? 650}
                    showArrows={sliderConfig.showArrows ?? true}
                    isRtl={isRtl}
                  />
                );
              }

              return (
                <div className="relative w-full aspect-16/10 rounded-2xl sm:rounded-3xl overflow-hidden shadow-lg border border-slate-200/80 bg-slate-100">
                  <Image
                    src={story.heroImage}
                    alt={baseTitle}
                    fill
                    preload
                    quality={85}
                    unoptimized={!isOptimizableImageUrl(story.heroImage)}
                    sizes="(max-width: 1024px) 100vw, 680px"
                    className="object-cover"
                  />
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </section>
  );
}
