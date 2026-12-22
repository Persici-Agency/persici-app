'use client';

import React from 'react';
import type { ApplicationVerticalItem } from '../data/application-management.data';
import { IndustryCard } from '@shared';
import { sectionContainer } from '@shared/constants';
import { FadeUp } from '@shared';
import { sanitizeCmsHtml } from '@/lib/security/sanitize-html';
import { UI_TOKENS } from '@/lib/styles/ui-tokens';

interface ApplicationVerticalsSectionProps {
  verticals: ApplicationVerticalItem[];
  badge?: string;
  title: string;
  subtitle: string;
  lang: string;
}

export function ApplicationVerticalsSection({
  verticals,
  badge,
  title,
  subtitle,
  lang,
}: ApplicationVerticalsSectionProps) {
  const isRtl = lang === 'ar';

  return (
    <section className="py-20 sm:py-28 lg:py-32 bg-[#F9F8F6] relative overflow-hidden border-t border-black/[0.05]">
      <div className={sectionContainer}>
        {/* Section Heading */}
        <FadeUp delay={0} duration={700} distance={20} className={UI_TOKENS.sectionHeaderCenter}>
          <span className={UI_TOKENS.sectionEyebrowCrimson}>
            {badge || (isRtl ? 'حلول القطاعات المتخصصة' : 'Domain Architectures')}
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

        {/* 5 Vertical Columns Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {verticals.map((item, idx) => {
            const itemTitle = item.title[lang as 'en' | 'ar'] || item.title.en;
            const itemDesc = item.description[lang as 'en' | 'ar'] || item.description.en;
            const itemTag = item.tag[lang as 'en' | 'ar'] || item.tag.en;
            const capabilities = item.capabilities[lang as 'en' | 'ar'] || item.capabilities.en;

            return (
              <FadeUp
                key={item.id}
                delay={idx * 80}
                duration={700}
                distance={24}
                className={idx === 4 ? 'md:col-span-2 lg:col-span-1 flex' : 'flex'}
              >
                <IndustryCard
                  number={item.number}
                  tag={itemTag}
                  title={itemTitle}
                  description={itemDesc}
                  capabilities={capabilities}
                />
              </FadeUp>
            );
          })}
        </div>
      </div>
    </section>
  );
}
