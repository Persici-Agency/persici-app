'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { IndustryOfferingItem } from '@shared/types';
import { SolutionsVectorDiagram } from '@/app/[lang]/(site)/solutions/_solutions/components/solutions-vector-diagram';
import { sectionContainer, sectionPaddingY } from '@shared/constants';
import { FadeUp } from '@shared';
import { TbPlayerPause, TbPlayerPlay } from 'react-icons/tb';
import { sanitizeCmsHtml } from '@/lib/security/sanitize-html';
import { UI_TOKENS } from '@/lib/styles/ui-tokens';
import { isOptimizableImageUrl } from '@/lib/media/image-display';

interface IndustriesOfferingsGridProps {
  offerings: IndustryOfferingItem[];
  title: string;
  subtitle: string;
  badge?: string;
  lang: string;
}

export function IndustriesOfferingsGrid({
  offerings,
  title,
  subtitle,
  badge,
  lang,
}: IndustriesOfferingsGridProps) {
  const isRtl = lang === 'ar';
  const [isPaused, setIsPaused] = useState(false);

  return (
    <section id="industries-grid" className={`${sectionPaddingY} bg-white relative scroll-mt-24`}>
      <div className={sectionContainer}>
        {/* Section Header with FadeUp */}
        <FadeUp delay={0} duration={700} distance={20} className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-persici-crimson/10 text-persici-crimson text-xs font-semibold uppercase tracking-wider mb-4">
            {badge || (isRtl ? 'القطاعات المتخصصة' : 'Target Industries')}
          </div>
          <h2 className={UI_TOKENS.sectionHeadingSlate}>
            {title}
          </h2>
          {subtitle.includes('<') && subtitle.includes('>') ? (
            <div
              className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed [&_p]:inline [&_strong]:font-semibold [&_b]:font-semibold [&_em]:italic [&_i]:italic"
              dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(subtitle) }}
            />
          ) : (
            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
              {subtitle}
            </p>
          )}
        </FadeUp>

        {/* 6 Industry Cards (3 Columns on Desktop, 2 on Tablet, 1 on Mobile) */}
        <div className="flex flex-wrap justify-center gap-6 sm:gap-7 max-w-7xl mx-auto">
          {offerings.map((item, idx) => {
            const itemTitle = item.title[lang as 'en' | 'ar'] || item.title.en;
            const itemDesc = item.description[lang as 'en' | 'ar'] || item.description.en;
            const itemTag = item.tag[lang as 'en' | 'ar'] || item.tag.en;
            const detailHref = `/${lang}${item.href}`;
            const isImageIcon = item.icon && (item.icon.startsWith('/') || item.icon.startsWith('http'));

            return (
              <div
                key={item.slug}
                className="w-full sm:w-[calc(50%-14px)] lg:w-[calc(33.333%-19px)] max-w-[380px] flex"
              >
                <FadeUp
                  delay={idx * 75}
                  duration={650}
                  distance={24}
                  blur={true}
                  className="w-full flex"
                >
                  <div className="group relative flex flex-col justify-between rounded-2xl bg-persici-black-20 p-6 sm:p-7 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lg w-full">
                    {/* Top: Tag + Custom Dual-Tone SVG Icon */}
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <span className="text-[9.5px] font-semibold tracking-wider uppercase text-persici-crimson bg-persici-crimson/5 px-2.5 py-1 rounded-md">
                          {itemTag}
                        </span>
                        {item.icon && (
                          <div className="relative h-7 w-7 shrink-0 overflow-hidden opacity-90 group-hover:opacity-100 transition-opacity">
                            {isImageIcon ? (
                              <Image
                                src={item.icon}
                                alt={itemTitle}
                                fill
                                loading="lazy"
                                quality={80}
                                unoptimized={!isOptimizableImageUrl(item.icon)}
                                sizes="28px"
                                className="object-contain"
                              />
                            ) : (
                              <span className="text-base" aria-hidden="true">
                                {item.icon}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <h3 className="font-primary text-lg sm:text-xl font-medium text-slate-900 transition-colors group-hover:text-persici-crimson leading-snug">
                        {itemTitle}
                      </h3>
                    </div>

                    {/* Center: Animated Vector Diagram (Freezes in place on pause) */}
                    <div className="my-6 flex items-center justify-center py-4 bg-white/70 rounded-xl border border-black/[0.03] group-hover:bg-white transition-colors">
                      <div className="transition-transform duration-300 group-hover:scale-110">
                        <SolutionsVectorDiagram
                          type={item.diagramType}
                          isPaused={isPaused}
                          className="h-18 w-18 drop-shadow-xs"
                        />
                      </div>
                    </div>

                    {/* Bottom: Description + Kinetic Link */}
                    <div>
                      {itemDesc.includes('<') && itemDesc.includes('>') ? (
                        <div
                          className="text-xs sm:text-[12px] leading-relaxed text-slate-600 line-clamp-3 mb-5 font-normal [&_p]:inline [&_strong]:font-semibold [&_b]:font-semibold [&_em]:italic [&_i]:italic"
                          dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(itemDesc) }}
                        />
                      ) : (
                        <p className="text-xs sm:text-[12px] leading-relaxed text-slate-600 line-clamp-3 mb-5 font-normal">
                          {itemDesc}
                        </p>
                      )}

                      <div className="pt-4 border-t border-persici-black/5">
                        <Link
                          href={detailHref}
                          className="group/link inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 transition-colors hover:text-persici-crimson"
                        >
                          <span
                            className={`relative py-0.5 after:absolute after:bottom-0 after:h-[1.5px] after:w-full after:scale-x-0 after:bg-current after:transition-transform after:duration-300 after:ease-in-out group-hover/link:after:scale-x-100 ${
                              isRtl
                                ? 'after:right-0 after:origin-bottom-right'
                                : 'after:left-0 after:origin-bottom-left'
                            }`}
                          >
                            {isRtl ? 'استكشف القطاع' : 'Explore Industry'}
                          </span>
                          <span
                            className={`transition-transform duration-300 ease-in-out ${
                              isRtl
                                ? 'group-hover/link:-translate-x-1'
                                : 'group-hover/link:translate-x-1'
                            }`}
                          >
                            {isRtl ? '←' : '→'}
                          </span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </FadeUp>
              </div>
            );
          })}
        </div>

        {/* Bottom Bar: Synchronized Pause/Resume Button */}
        <div className="mt-10 flex items-center justify-end max-w-7xl mx-auto px-2">
          <button
            type="button"
            onClick={() => setIsPaused(!isPaused)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 hover:text-slate-900 transition-colors cursor-pointer select-none"
            aria-label={isPaused ? 'Resume vector animations' : 'Pause vector animations'}
          >
            {isPaused ? (
              <>
                <TbPlayerPlay className="h-4 w-4 text-persici-crimson" />
                <span>{isRtl ? 'استئناف الحركة' : 'Resume Animations'}</span>
              </>
            ) : (
              <>
                <TbPlayerPause className="h-4 w-4 text-slate-500" />
                <span>{isRtl ? 'إيقاف الحركة' : 'Pause Animations'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
