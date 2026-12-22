'use client';

import React, { useState } from 'react';
import type { ApplicationOfferingItem } from '../data/application-management.data';
import { CapabilityCard } from '@shared';
import { sectionContainer } from '@shared/constants';
import { FadeUp } from '@shared';
import { sanitizeCmsHtml } from '@/lib/security/sanitize-html';
import { UI_TOKENS } from '@/lib/styles/ui-tokens';

interface ApplicationOfferingsGridProps {
  offerings: ApplicationOfferingItem[];
  badge?: string;
  title: string;
  subtitle: string;
  lang: string;
}

export function ApplicationOfferingsGrid({
  offerings,
  badge,
  title,
  subtitle,
  lang,
}: ApplicationOfferingsGridProps) {
  const isRtl = lang === 'ar';
  const [isPaused, setIsPaused] = useState(false);

  return (
    <section id="offerings" className={UI_TOKENS.normalSectionPaddingY}>
      <div className={sectionContainer}>
        {/* Section Header */}
        <FadeUp delay={0} duration={700} distance={20} className={UI_TOKENS.sectionHeaderCenter}>
          <span className={UI_TOKENS.sectionEyebrowCrimson}>
            {badge || (isRtl ? 'ركائز التطوير' : 'Core Capabilities')}
          </span>
          <h2 className={UI_TOKENS.sectionHeadingSlate}>
            {title}
          </h2>
          {/<[a-z][\s\S]*>/i.test(subtitle || "") ? (
            <div
              className={UI_TOKENS.sectionSubtitleRich}
              dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(subtitle) }}
            />
          ) : (
            <p className={UI_TOKENS.sectionSubtitleSlate}>
              {subtitle}
            </p>
          )}
        </FadeUp>

        {/* 5 Cards Centered Flex Wrap */}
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
                    highlightsVariant="pills"
                    isPaused={isPaused}
                  />
                </FadeUp>
              </div>
            );
          })}
        </div>

        {/* Minimal Icon-Only Pause/Resume Animation Toggle on the side (matching Solutions page) */}
        <div className="mt-6 flex justify-end max-w-7xl mx-auto px-2">
          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:text-persici-crimson hover:bg-black/5 active:scale-95 cursor-pointer"
            aria-label={
              isPaused
                ? isRtl
                  ? 'استئناف حركة المخططات'
                  : 'Resume animations'
                : isRtl
                  ? 'إيقاف مؤقت للحركة'
                  : 'Pause animations'
            }
            title={
              isPaused
                ? isRtl
                  ? 'استئناف حركة المخططات'
                  : 'Resume animations'
                : isRtl
                  ? 'إيقاف مؤقت للحركة'
                  : 'Pause animations'
            }
          >
            {isPaused ? (
              <svg className="h-4 w-4 fill-current ml-0.5 rtl:ml-0 rtl:mr-0.5" viewBox="0 0 24 24">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            ) : (
              <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                <rect x="5" y="4" width="4" height="16" rx="1" />
                <rect x="15" y="4" width="4" height="16" rx="1" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
