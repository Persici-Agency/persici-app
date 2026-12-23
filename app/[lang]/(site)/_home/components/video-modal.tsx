'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { Dictionary } from '@dictionaries';
import { getHomePartnerShowcase } from '../services';
import type { PartnerShowcaseData } from '@shared/types';
import { isOptimizableImageUrl } from '@/lib/media/image-display';

export function VideoPreviewModal({
  dict,
  lang,
  showcase: customShowcase,
}: {
  dict: Dictionary;
  lang?: string;
  showcase?: any;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const defaultShowcase = getHomePartnerShowcase();
  const showcase = customShowcase || defaultShowcase;

  const isAr = lang === 'ar';
  const speakerName =
    showcase?.videoSpeaker?.[isAr ? 'ar' : 'en'] ||
    (isAr ? showcase?.videoSpeakerAr : showcase?.videoSpeakerEn) ||
    showcase?.videoSpeaker ||
    dict.partnerShowcase.videoSpeaker;

  const speakerRole =
    showcase?.videoRole?.[isAr ? 'ar' : 'en'] ||
    (isAr ? showcase?.videoRoleAr : showcase?.videoRoleEn) ||
    showcase?.videoRole ||
    dict.partnerShowcase.videoRole;

  const quote =
    showcase?.quote?.[isAr ? 'ar' : 'en'] ||
    (isAr ? showcase?.quoteAr : showcase?.quoteEn) ||
    showcase?.quote ||
    dict.partnerShowcase.quote;

  const author =
    showcase?.author?.[isAr ? 'ar' : 'en'] ||
    (isAr ? showcase?.authorAr : showcase?.authorEn) ||
    showcase?.author ||
    dict.partnerShowcase.author;

  const company =
    showcase?.company?.[isAr ? 'ar' : 'en'] ||
    (isAr ? showcase?.companyAr : showcase?.companyEn) ||
    showcase?.company ||
    dict.partnerShowcase.company;

  const title =
    showcase?.title?.[isAr ? 'ar' : 'en'] ||
    (isAr ? showcase?.titleAr : showcase?.titleEn) ||
    showcase?.title ||
    dict.partnerShowcase.title;

  const coverImage = showcase?.videoCoverImage || defaultShowcase.videoCoverImage;
  const videoUrl = showcase?.videoUrl || defaultShowcase.videoUrl;
  const speakerAvatar =
    showcase?.speakerAvatar ||
    defaultShowcase.speakerAvatar ||
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=1920&q=90';

  return (
    <>
      <div
        onClick={() => setIsOpen(true)}
        className="group relative aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-3xl border border-black/5 bg-persici-black shadow-xl"
      >
        <Image
          src={coverImage}
          alt={title || 'Persici Growth Strategy Session'}
          fill
          loading="lazy"
          quality={85}
          unoptimized={!isOptimizableImageUrl(coverImage)}
          sizes="(max-width: 1024px) 100vw, 660px"
          className="object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

        {/* Floating Speaker Tag in bottom-left */}
        <div className="absolute bottom-6 start-6 flex items-center gap-3">
          <div className="relative h-10 w-10 overflow-hidden rounded-full border border-white/30">
            <Image
              src={speakerAvatar}
              alt={speakerName}
              fill
              loading="lazy"
              quality={80}
              sizes="48px"
              unoptimized={!isOptimizableImageUrl(speakerAvatar)}
              className="object-cover"
            />
          </div>
          <div>
            <div className="text-xs font-semibold text-white">
              {speakerName}
            </div>
            <div className="text-[9.5px] text-white/70">
              {speakerRole}
            </div>
          </div>
        </div>

        {/* Center / Bottom-Right Play Button */}
        <div className="absolute bottom-6 end-6 flex h-12 w-12 items-center justify-center rounded-full bg-white text-persici-crimson shadow-2xl transition-transform duration-300 group-hover:scale-110">
          <svg className="h-5 w-5 fill-current ms-0.5" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        </div>
      </div>

      {/* Video Lightbox Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-3xl bg-persici-black p-4 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3">
              <h4 className="font-primary text-sm font-medium">
                {title}
              </h4>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black">
              {videoUrl ? (
                <video
                  src={videoUrl}
                  poster={coverImage}
                  controls
                  autoPlay
                  className="h-full w-full object-contain"
                />
              ) : (
                <>
                  <Image
                    src={coverImage}
                    alt="Growth Preview"
                    fill
                    loading="lazy"
                    quality={85}
                    sizes="(max-width: 1024px) 100vw, 960px"
                    unoptimized={!isOptimizableImageUrl(coverImage)}
                    className="object-cover opacity-60"
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-persici-crimson text-white shadow-xl animate-pulse">
                      <svg className="h-8 w-8 fill-current ms-1" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                    <p className="mt-4 text-sm font-medium text-white/90">
                      {quote}
                    </p>
                    <span className="mt-2 text-xs text-persici-blush">
                      {author} — {company}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
