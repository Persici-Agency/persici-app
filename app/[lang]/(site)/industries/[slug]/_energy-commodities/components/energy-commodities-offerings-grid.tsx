'use client';

import React, { useState } from 'react';
import type { EnergyCommoditiesOfferingItem } from '../data/energy-commodities.data';
import { CapabilityCard } from '@shared';
import { sectionContainer } from '@shared/constants';
import { FadeUp } from '@shared';
import { sanitizeCmsHtml } from '@/lib/security/sanitize-html';
import { UI_TOKENS } from '@/lib/styles/ui-tokens';

interface EnergyCommoditiesOfferingsGridProps {
  offerings: EnergyCommoditiesOfferingItem[];
  title: string;
  subtitle: string;
  badge?: string;
  lang: string;
}

export function EnergyCommoditiesOfferingsGrid({
  offerings,
  title,
  subtitle,
  badge,
  lang,
}: EnergyCommoditiesOfferingsGridProps) {
  const isRtl = lang === 'ar';
  const [isPaused, setIsPaused] = useState(false);

  return (
    <section id="offerings" className={UI_TOKENS.normalSectionPaddingY}>
      <div className={sectionContainer}>
        {/* Section Header */}
        <FadeUp delay={0} duration={700} distance={20} className={UI_TOKENS.sectionHeaderCenter}>
          <span className={UI_TOKENS.sectionEyebrowCrimson}>
            {badge || (isRtl ? 'القدرات والحلول المتخصصة' : 'Core Capabilities')}
          </span>
          <h2 className={UI_TOKENS.sectionHeadingSlate}>
            {title}
          </h2>
          {subtitle.includes('<') && subtitle.includes('>') ? (
            <div
              className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed font-normal [&_p]:inline [&_strong]:font-semibold [&_b]:font-semibold [&_em]:italic [&_i]:italic"
              dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(subtitle) }}
            />
          ) : (
            <p className={UI_TOKENS.sectionSubtitleSlate}>
              {subtitle}
            </p>
          )}
        </FadeUp>

        {/* 6 Capability Cards */}
        <div className={UI_TOKENS.cardGridCentered}>
          {offerings.map((item, idx) => {
            const itemTitle = item.title[lang as 'en' | 'ar'] || item.title.en;
            const itemDesc = item.description[lang as 'en' | 'ar'] || item.description.en;
            const itemTag = item.tag[lang as 'en' | 'ar'] || item.tag.en;
            const highlights = item.highlights[lang as 'en' | 'ar'] || item.highlights.en;

            return (
              <div
                key={item.slug}
                className="w-full sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] xl:w-[calc(33.333%-16px)] max-w-[380px] flex"
              >
                <FadeUp
                  delay={idx * 70}
                  duration={650}
                  distance={24}
                  blur={true}
                  className="w-full flex"
                >
                  <CapabilityCard
                    title={itemTitle}
                    tag={itemTag}
                    description={itemDesc}
                    icon={item.icon}
                    diagramType={item.diagramType}
                    highlights={highlights}
                    highlightsVariant="bullets"
                    isPaused={isPaused}
                  />
                </FadeUp>
              </div>
            );
          })}
        </div>

        {/* Minimal Icon-Only Pause / Resume Button */}
        <div className="mt-10 flex justify-end max-w-7xl mx-auto px-4">
          <button
            type="button"
            onClick={() => setIsPaused(!isPaused)}
            className="group relative flex items-center justify-center w-8 h-8 rounded-full border border-slate-200 bg-white shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition-all duration-200 cursor-pointer"
            title={isPaused ? (isRtl ? 'تشغيل الرسوم المتحركة' : 'Resume animations') : (isRtl ? 'إيقاف الرسوم المتحركة مؤقتاً' : 'Pause animations')}
            aria-label={isPaused ? 'Resume animations' : 'Pause animations'}
          >
            {isPaused ? (
              <svg className="w-3.5 h-3.5 text-slate-600 group-hover:text-persici-crimson transition-colors" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            ) : (
              <svg className="w-3.5 h-3.5 text-slate-600 group-hover:text-persici-crimson transition-colors" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
