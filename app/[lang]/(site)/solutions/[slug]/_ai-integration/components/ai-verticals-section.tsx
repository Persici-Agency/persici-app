'use client';

import React from 'react';
import type { AiVerticalItem } from '../data/ai-integration.data';
import { IndustryCard } from '@shared';
import { sectionContainer } from '@shared/constants';
import { FadeUp } from '@shared';
import {
  TbBuildingBank,
  TbHeartRateMonitor,
  TbShoppingBag,
  TbTruck,
  TbScale,
  TbCpu,
} from 'react-icons/tb';
import { sanitizeCmsHtml } from '@/lib/security/sanitize-html';

interface AiVerticalsSectionProps {
  verticals: AiVerticalItem[];
  badge?: string;
  title: string;
  subtitle: string;
  lang: string;
}

const verticalIconMap: Record<string, React.ElementType> = {
  'banking-fintech': TbBuildingBank,
  'healthcare-diagnostics': TbHeartRateMonitor,
  'ecommerce-retail': TbShoppingBag,
  'supply-chain': TbTruck,
  'legal-governance': TbScale,
};

export function AiVerticalsSection({
  verticals,
  badge,
  title,
  subtitle,
  lang,
}: AiVerticalsSectionProps) {
  const isRtl = lang === 'ar';

  return (
    <section id="verticals" className="py-20 sm:py-28 lg:py-32 bg-[#F9F8F6] border-y border-black/[0.04] scroll-mt-24">
      <div className={sectionContainer}>
        {/* Section Header */}
        <FadeUp delay={0} duration={700} distance={20} className="text-center max-w-3xl mx-auto mb-14 sm:mb-20">
          <span className="text-xs sm:text-sm font-semibold uppercase tracking-widest text-persici-crimson block mb-3">
            {badge || (isRtl ? 'القطاعات والأسواق المتخصصة' : 'Domain Verticals')}
          </span>
          <h2 className="font-primary text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-slate-900">
            {title}
          </h2>
          {/<[a-z][\s\S]*>/i.test(subtitle || "") ? (
            <div
              className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed font-normal [&_p]:mb-2 [&_p:last-child]:mb-0"
              dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(subtitle) }}
            />
          ) : (
            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
              {subtitle}
            </p>
          )}
        </FadeUp>

        {/* 5 Verticals Grid with Monospace Numeral Badges */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
          {verticals.map((vert, idx) => {
            const vertTitle = vert.title[lang as 'en' | 'ar'] || vert.title.en;
            const vertDesc = vert.description[lang as 'en' | 'ar'] || vert.description.en;
            const vertTag = vert.tag[lang as 'en' | 'ar'] || vert.tag.en;
            const capabilities = vert.capabilities[lang as 'en' | 'ar'] || vert.capabilities.en;
            const IconComponent = verticalIconMap[vert.id] || TbCpu;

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
