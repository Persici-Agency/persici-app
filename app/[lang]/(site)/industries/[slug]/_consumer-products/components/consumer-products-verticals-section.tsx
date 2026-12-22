'use client';

import React from 'react';
import type { ConsumerProductsVerticalItem } from '../data/consumer-products.data';
import { IndustryCard } from '@shared';
import { sectionContainer } from '@shared/constants';
import { FadeUp } from '@shared';
import {
  TbDiamond,
  TbSparkles,
  TbCoffee,
  TbShirt,
  TbShoppingBag,
} from 'react-icons/tb';
import { UI_TOKENS } from '@/lib/styles/ui-tokens';
import { sanitizeCmsHtml } from '@/lib/security/sanitize-html';

interface ConsumerProductsVerticalsSectionProps {
  verticals: ConsumerProductsVerticalItem[];
  title: string;
  subtitle: string;
  badge?: string;
  lang: string;
}

const verticalIconMap: Record<string, React.ElementType> = {
  'luxury-goods': TbDiamond,
  'beauty-personal-care': TbSparkles,
  'food-beverage': TbCoffee,
  'fashion-apparel': TbShirt,
};

export function ConsumerProductsVerticalsSection({
  verticals,
  title,
  subtitle,
  badge,
  lang,
}: ConsumerProductsVerticalsSectionProps) {
  const isRtl = lang === 'ar';

  return (
    <section id="verticals" className="py-20 sm:py-28 lg:py-32 bg-[#F9F8F6] border-y border-black/[0.04] scroll-mt-24">
      <div className={sectionContainer}>
        {/* Section Header */}
        <FadeUp delay={0} duration={700} distance={20} className={UI_TOKENS.sectionHeaderCenter}>
          <span className={UI_TOKENS.sectionEyebrowCrimson}>
            {badge || (isRtl ? 'القطاعات والأسواق المتخصصة' : 'Domain Verticals')}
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

        {/* Verticals Grid with Monospace Numeral Badges */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 max-w-5xl mx-auto">
          {verticals.map((vert, idx) => {
            const vertTitle = vert.title[lang as 'en' | 'ar'] || vert.title.en;
            const vertDesc = vert.description[lang as 'en' | 'ar'] || vert.description.en;
            const vertTag = vert.tag[lang as 'en' | 'ar'] || vert.tag.en;
            const capabilities = vert.capabilities[lang as 'en' | 'ar'] || vert.capabilities.en;
            const IconComponent = verticalIconMap[vert.id] || TbShoppingBag;

            return (
              <FadeUp
                key={vert.id}
                delay={idx * 80}
                duration={650}
                distance={24}
                className="flex"
              >
                <IndustryCard
                  number={vert.number}
                  tag={vertTag}
                  title={vertTitle}
                  description={vertDesc}
                  capabilities={capabilities}
                  icon={IconComponent}
                  iconStyle="badge"
                />
              </FadeUp>
            );
          })}
        </div>
      </div>
    </section>
  );
}
