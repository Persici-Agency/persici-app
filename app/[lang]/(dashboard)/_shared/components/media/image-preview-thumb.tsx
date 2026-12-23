'use client';

import React, { useState } from 'react';
import { TbPhoto, TbVideo } from 'react-icons/tb';
import { buildOptimizedThumbUrl } from '@/lib/media/image-display';

export interface ImagePreviewThumbProps {
  src?: string | null;
  alt?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ImagePreviewThumbProps['size']>, string> = {
  sm: 'w-10 h-10',
  md: 'w-14 h-11',
  lg: 'w-20 h-16',
};

function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|mov|ogg)(\?|$)/i.test(url);
}

/**
 * Compact inline image preview thumbnail rendered beside dashboard image URL inputs.
 */
export function ImagePreviewThumb({
  src,
  alt = 'Image preview',
  size = 'md',
  className = '',
}: ImagePreviewThumbProps) {
  const cleanSrc = typeof src === 'string' ? src.trim() : '';
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const hasError = Boolean(cleanSrc && failedSrc === cleanSrc);
  const sizeClass = SIZE_CLASSES[size];

  if (!cleanSrc || hasError) {
    return (
      <div
        className={`${sizeClass} rounded-xl border border-slate-200 bg-slate-100 flex items-center justify-center text-slate-400 shrink-0 ${className}`}
        title={hasError ? 'Image failed to load' : 'No image selected'}
      >
        <TbPhoto className="w-4 h-4" />
      </div>
    );
  }

  if (isVideoUrl(cleanSrc)) {
    return (
      <a
        href={cleanSrc}
        target="_blank"
        rel="noopener noreferrer"
        className={`${sizeClass} rounded-xl border border-slate-200 bg-slate-900 text-white flex items-center justify-center shrink-0 hover:opacity-90 transition-opacity ${className}`}
        title="Open video in new tab"
      >
        <TbVideo className="w-4 h-4" />
      </a>
    );
  }

  return (
    <a
      href={cleanSrc}
      target="_blank"
      rel="noopener noreferrer"
      className={`${sizeClass} rounded-xl border border-slate-200 bg-slate-100 overflow-hidden shrink-0 block hover:ring-2 hover:ring-persici-crimson/40 transition-all ${className}`}
      title="Open full-resolution image in new tab"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={buildOptimizedThumbUrl(cleanSrc, size === 'lg' ? 256 : 128, 70)}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setFailedSrc(cleanSrc)}
        className="w-full h-full object-cover"
      />
    </a>
  );
}
