'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import {
  TbAdjustmentsHorizontal,
  TbCheck,
  TbChevronDown,
  TbChevronUp,
  TbPhoto,
  TbRotateClockwise,
  TbArrowBackUp,
} from 'react-icons/tb';
import { UI_TOKENS } from '@/lib/styles/ui-tokens';
import {
  ASPECT_RATIO_OPTIONS_META,
  BACKGROUND_REPEAT_OPTIONS_META,
  BACKGROUND_SIZE_OPTIONS_META,
  CONTAINER_FIT_OPTIONS_META,
  HEIGHT_UNITS,
  OBJECT_FIT_OPTIONS_META,
  POSITION_OPTIONS_META,
  POSITION_UNITS,
  RESOLUTION_OPTIONS_META,
  WIDTH_UNITS,
  createDefaultImageDisplayConfig,
  isImageDisplayDefault,
  type AspectRatioPreset,
  type BackgroundRepeatOption,
  type BackgroundSizeOption,
  type ContainerFitOption,
  type HeightUnit,
  type ImageDisplayConfig,
  type ImageRenderMode,
  type ImageResolutionPreset,
  type ObjectFitOption,
  type PositionPreset,
  type PositionUnit,
  type WidthUnit,
} from '@/lib/validation/image-display';
import {
  buildOptimizedThumbUrl,
  formatAspectRatioCss,
  formatDimensionCss,
  formatPositionCss,
  resolvePreviewStyles,
} from '@/lib/media/image-display';
import { useImageDisplayAdmin } from './image-display-admin-context';

export interface ImageDisplayDefaultsHint {
  width?: string;
  height?: string;
  aspectRatio?: string;
  fit?: string;
  position?: string;
  resolution?: string;
}

export interface ImageDisplaySlotOption {
  slotKey: string;
  imageUrl: string;
  label?: string;
}

export interface ImageDisplayControlsProps {
  slotKey: string;
  imageUrl?: string;
  images?: ImageDisplaySlotOption[];
  renderMode?: ImageRenderMode;
  defaults?: ImageDisplayDefaultsHint;
  showContainerFit?: boolean;
  compact?: boolean;
  className?: string;
}

export function ImageDisplayControls({
  slotKey,
  imageUrl,
  images,
  renderMode = 'image',
  defaults,
  showContainerFit,
  compact = false,
  className = '',
}: ImageDisplayControlsProps) {
  const params = useParams();
  const isRtl = params?.lang === 'ar';
  const ctx = useImageDisplayAdmin();
  const [expanded, setExpanded] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [naturalDims, setNaturalDims] = useState<{
    url: string;
    w: number;
    h: number;
  } | null>(null);

  const validImages = Array.isArray(images)
    ? images.filter((img) => Boolean(img?.slotKey))
    : [];
  const isMultiImage = validImages.length > 1;
  const safeIndex = isMultiImage ? Math.min(selectedIndex, validImages.length - 1) : 0;
  const activeSlotKey = isMultiImage ? validImages[safeIndex].slotKey : slotKey;
  const activeImageUrl = isMultiImage
    ? validImages[safeIndex].imageUrl || ''
    : imageUrl || '';

  const allowContainerFit = showContainerFit ?? renderMode === 'image';
  const config: ImageDisplayConfig = ctx
    ? ctx.getConfig(activeSlotKey, renderMode, activeImageUrl)
    : createDefaultImageDisplayConfig(activeSlotKey, renderMode, activeImageUrl);
  const status = ctx ? ctx.getSlotStatus(activeSlotKey) : 'idle';
  const slotDirty = ctx ? ctx.isSlotDirty(activeSlotKey) : false;
  const groupDirtyCount = isMultiImage && ctx
    ? validImages.filter((img) => ctx.isSlotDirty(img.slotKey)).length
    : slotDirty
    ? 1
    : 0;
  const isDefault = isImageDisplayDefault(config);
  const hasAnyOverride =
    !isDefault ||
    config.width.unit !== 'default' ||
    config.height.unit !== 'default' ||
    config.aspectRatio !== 'default' ||
    Boolean(config.resolution && config.resolution !== 'default');

  const commit = (patch: Partial<ImageDisplayConfig>) => {
    if (!ctx) return;
    ctx.updateConfig({
      ...config,
      ...patch,
      slotKey: activeSlotKey,
      renderMode,
      imageUrl: activeImageUrl || config.imageUrl || '',
    });
  };

  const handleReset = () => {
    if (!ctx) return;
    ctx.resetConfig(activeSlotKey, renderMode);
  };

  const handleRevert = () => {
    if (!ctx) return;
    ctx.discardDraft(activeSlotKey);
  };

  const activeChips: string[] = [];
  const widthCss = formatDimensionCss(config.width);
  const heightCss = formatDimensionCss(config.height);
  const ratioCss = formatAspectRatioCss(config);
  const posCss = formatPositionCss(config);

  if (widthCss) activeChips.push(`W: ${widthCss}`);
  if (heightCss) activeChips.push(`H: ${heightCss}`);
  if (ratioCss) activeChips.push(`${isRtl ? 'نسبة' : 'Ratio'}: ${ratioCss.replace(/\s*\/\s*/, ':')}`);
  if (renderMode === 'background') {
    if (config.backgroundSize !== 'default') activeChips.push(`BG: ${config.backgroundSize}`);
    if (config.backgroundRepeat !== 'default') activeChips.push(config.backgroundRepeat);
  } else if (config.objectFit !== 'default') {
    activeChips.push(config.objectFit);
  }
  if (posCss) activeChips.push(posCss);
  if (config.containerFit === 'fit-image') {
    activeChips.push(isRtl ? 'حاوية على مقاس الصورة' : 'Fit container');
  } else if (config.containerFit === 'fill-section') {
    activeChips.push(isRtl ? 'ملء السكشن' : 'Fill section');
  }
  if (config.resolution && config.resolution !== 'default') {
    activeChips.push(
      config.resolution === 'original'
        ? isRtl
          ? 'الدقة: الأصلي'
          : 'Res: Original'
        : isRtl
        ? `الدقة: ${config.resolution}px`
        : `Res: ${config.resolution}px`
    );
  }

  const defaultSummaryParts = [
    defaults?.aspectRatio || null,
    defaults?.width ? `W:${defaults.width}` : null,
    defaults?.height ? `H:${defaults.height}` : null,
    defaults?.fit || 'cover',
    defaults?.position || 'center',
    defaults?.resolution || null,
  ].filter(Boolean);

  const cleanUrl = typeof activeImageUrl === 'string' ? activeImageUrl.trim() : '';
  const activeNaturalDims =
    cleanUrl && naturalDims?.url === cleanUrl ? naturalDims : null;
  const preview = resolvePreviewStyles(config, {
    defaultAspectRatio: defaults?.aspectRatio,
    defaultWidth: defaults?.width,
    defaultHeight: defaults?.height,
    naturalWidth: activeNaturalDims?.w ?? null,
    naturalHeight: activeNaturalDims?.h ?? null,
  });

  const handleImageNaturalLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const nw = e.currentTarget.naturalWidth;
    const nh = e.currentTarget.naturalHeight;
    if (cleanUrl && nw > 0 && nh > 0) {
      setNaturalDims((prev) =>
        prev && prev.url === cleanUrl && prev.w === nw && prev.h === nh
          ? prev
          : { url: cleanUrl, w: nw, h: nh }
      );
    }
  };

  const handlePreviewClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (config.position !== 'custom') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const xPct = Math.max(0, Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const yPct = Math.max(0, Math.min(100, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    commit({
      positionX: { value: xPct, unit: '%' },
      positionY: { value: yPct, unit: '%' },
    });
  };

  return (
    <div
      className={`@container w-full mt-2 rounded-xl border border-slate-200/80 bg-slate-50/80 overflow-hidden ${className}`}
    >
      {/* Compact Header / Toggle Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex flex-wrap items-center gap-1.5 text-start min-w-0 flex-1 cursor-pointer group"
        >
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 group-hover:text-persici-crimson transition-colors shrink-0">
            <TbAdjustmentsHorizontal className="w-3.5 h-3.5 text-persici-crimson" />
            <span>
              {isRtl
                ? renderMode === 'background'
                  ? 'إعدادات الخلفية والأبعاد'
                  : 'إعدادات عرض الصورة'
                : renderMode === 'background'
                ? 'Background Display'
                : 'Display Settings'}
            </span>
          </span>

          {isDefault ? (
            <span className={UI_TOKENS.imgControlChip}>
              {isRtl ? 'افتراضي:' : 'Default:'} {defaultSummaryParts.join(' · ')}
            </span>
          ) : (
            activeChips.slice(0, compact ? 3 : 6).map((chip) => (
              <span key={chip} className={UI_TOKENS.imgControlChipActive}>
                {chip}
              </span>
            ))
          )}
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {groupDirtyCount > 0 && status !== 'saving' && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200/80">
              {isRtl
                ? groupDirtyCount > 1
                  ? `غير محفوظ (${groupDirtyCount})`
                  : 'غير محفوظ'
                : groupDirtyCount > 1
                ? `Unsaved (${groupDirtyCount})`
                : 'Unsaved'}
            </span>
          )}
          {status === 'saving' && (
            <span className="text-[10px] font-semibold text-slate-500">
              {isRtl ? 'جارٍ الحفظ...' : 'Saving...'}
            </span>
          )}
          {status === 'saved' && groupDirtyCount === 0 && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700">
              <TbCheck className="w-3 h-3" />
              <span>{isRtl ? 'تم الحفظ' : 'Saved'}</span>
            </span>
          )}
          {status === 'error' && (
            <span className="text-[10px] font-bold text-red-600">
              {isRtl ? 'خطأ بالحفظ' : 'Save failed'}
            </span>
          )}

          {slotDirty && (
            <button
              type="button"
              onClick={handleRevert}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold text-amber-800 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors cursor-pointer"
              title={isRtl ? 'تراجع عن التعديلات غير المحفوظة' : 'Revert unsaved changes'}
            >
              <TbArrowBackUp className="w-3 h-3" />
              <span>{isRtl ? 'تراجع' : 'Revert'}</span>
            </button>
          )}

          {hasAnyOverride && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold text-slate-600 hover:text-persici-crimson hover:bg-white border border-transparent hover:border-slate-200 transition-colors cursor-pointer"
              title={isRtl ? 'إرجاع للافتراضي' : 'Reset to default'}
            >
              <TbRotateClockwise className="w-3 h-3" />
              <span>{isRtl ? 'إرجاع' : 'Reset'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer"
            aria-label={isRtl ? 'تبديل إعدادات العرض' : 'Toggle display settings'}
          >
            {expanded ? (
              <TbChevronUp className="w-3.5 h-3.5" />
            ) : (
              <TbChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Expanded Control Grid */}
      {expanded && (
        <div className="border-t border-slate-200/80 bg-white p-3 space-y-3">
          {/* Multi-Image Selector (ONLY shown when multiple images exist in this slot group) */}
          {isMultiImage && (
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
              <span className={UI_TOKENS.imgControlLabel}>
                {isRtl
                  ? `اختر الصورة للتعديل (${validImages.length})`
                  : `Select image to customize (${validImages.length})`}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {validImages.map((imgOpt, idx) => {
                  const isActive = idx === safeIndex;
                  const optDirty = ctx ? ctx.isSlotDirty(imgOpt.slotKey) : false;
                  const optCustom = ctx
                    ? ctx.hasSavedOverride(imgOpt.slotKey) ||
                      !isImageDisplayDefault(ctx.getConfig(imgOpt.slotKey, renderMode, imgOpt.imageUrl))
                    : false;
                  return (
                    <button
                      key={imgOpt.slotKey}
                      type="button"
                      onClick={() => setSelectedIndex(idx)}
                      className={`relative flex items-center gap-1.5 p-1 pe-2 rounded-xl border transition-all cursor-pointer ${
                        isActive
                          ? 'border-persici-crimson bg-persici-crimson/5 ring-2 ring-persici-crimson/20 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                      title={imgOpt.label || `#${idx + 1}`}
                    >
                      {imgOpt.imageUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={buildOptimizedThumbUrl(imgOpt.imageUrl, 128, 70)}
                          alt={imgOpt.label || `Image ${idx + 1}`}
                          loading="lazy"
                          decoding="async"
                          className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <span className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                          <TbPhoto className="w-4 h-4" />
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-bold ${
                          isActive ? 'text-persici-crimson' : 'text-slate-700'
                        }`}
                      >
                        {imgOpt.label || `#${idx + 1}`}
                      </span>
                      {(optDirty || optCustom) && (
                        <span
                          className={`w-2 h-2 rounded-full absolute -top-1 -end-1 ring-2 ring-white ${
                            optDirty ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          title={
                            optDirty
                              ? isRtl
                                ? 'تعديلات غير محفوظة'
                                : 'Unsaved changes'
                              : isRtl
                              ? 'إعدادات مخصصة محفوظة'
                              : 'Custom saved settings'
                          }
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 @[640px]:grid-cols-12 gap-3 items-start">
            {/* Interactive Live Mini-Preview */}
            <div className="@[640px]:col-span-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className={UI_TOKENS.imgControlLabel}>
                  {isRtl ? 'معاينة الإطار' : 'Live Frame Preview'}
                </span>
                <span className="text-[10px] font-mono font-semibold text-persici-crimson bg-persici-crimson/10 px-1.5 py-0.5 rounded-md mb-1">
                  {preview.ratioLabel}
                </span>
              </div>
              <div className="rounded-xl border border-dashed border-slate-300 bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#ffffff_0%_50%)_0_0/14px_14px] p-3 flex items-center justify-center min-h-[196px] overflow-hidden">
                {cleanUrl ? (
                  <div
                    onClick={handlePreviewClick}
                    className={`rounded-lg overflow-hidden border border-slate-300 shadow-xs bg-slate-100 relative transition-all duration-200 ${
                      preview.isShrinkWrap ? 'ring-1 ring-emerald-500/40' : ''
                    } ${config.position === 'custom' ? 'cursor-crosshair' : ''}`}
                    style={preview.wrapperStyle}
                    title={
                      config.position === 'custom'
                        ? isRtl
                          ? 'اضغط داخل الصورة لتحديد نقطة التركيز X/Y'
                          : 'Click inside frame to set custom X/Y focus point'
                        : preview.ratioLabel
                    }
                  >
                    {renderMode === 'background' ? (
                      <>
                        {/* Hidden probe image to capture natural dimensions for Original (Auto) ratio */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={cleanUrl}
                          alt=""
                          aria-hidden="true"
                          onLoad={handleImageNaturalLoad}
                          className="hidden"
                        />
                        <div
                          style={{
                            ...preview.mediaStyle,
                            backgroundImage: `url("${cleanUrl.replace(/"/g, '\\"')}")`,
                          }}
                        />
                      </>
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={cleanUrl}
                        alt="Frame preview"
                        loading="lazy"
                        decoding="async"
                        onLoad={handleImageNaturalLoad}
                        style={preview.mediaStyle}
                      />
                    )}
                    {config.position === 'custom' &&
                      config.positionX.unit === '%' &&
                      config.positionY.unit === '%' && (
                        <span
                          className="w-2.5 h-2.5 rounded-full bg-persici-crimson border-2 border-white shadow absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                          style={{
                            left: `${Math.max(0, Math.min(100, config.positionX.value))}%`,
                            top: `${Math.max(0, Math.min(100, config.positionY.value))}%`,
                          }}
                        />
                      )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1 text-slate-400 text-[10px]">
                    <TbPhoto className="w-5 h-5" />
                    <span>{isRtl ? 'اختر صورة أولاً' : 'Select an image first'}</span>
                  </div>
                )}
              </div>
              {config.position === 'custom' && (
                <p className="text-[10px] text-slate-500">
                  {isRtl
                    ? 'اضغط على الصورة بالمعاينة لتحديد نقطة التركيز مباشرة.'
                    : 'Tip: click the preview to pick the exact focal point.'}
                </p>
              )}
            </div>

            {/* Structured Controls Grid */}
            <div className="@[640px]:col-span-8 grid grid-cols-1 @[420px]:grid-cols-2 gap-2.5">
              {/* Aspect Ratio */}
              <div>
                <label className={UI_TOKENS.imgControlLabel}>
                  {isRtl ? 'النسبة الثابتة (Aspect Ratio)' : 'Aspect Ratio'}
                </label>
                <select
                  value={config.aspectRatio}
                  onChange={(e) => {
                    const nextRatio = e.target.value as AspectRatioPreset;
                    commit({
                      aspectRatio: nextRatio,
                      ...(nextRatio === 'custom'
                        ? {
                            customRatioW: config.customRatioW || 16,
                            customRatioH: config.customRatioH || 9,
                          }
                        : {}),
                    });
                  }}
                  className={UI_TOKENS.imgControlInput}
                >
                  {ASPECT_RATIO_OPTIONS_META.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {isRtl ? opt.labelAr : opt.labelEn}
                    </option>
                  ))}
                </select>
                {config.aspectRatio === 'custom' && (
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      step="any"
                      value={config.customRatioW ?? ''}
                      onChange={(e) =>
                        commit({
                          customRatioW: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      placeholder="16"
                      className={UI_TOKENS.imgControlInput}
                    />
                    <span className="text-xs font-bold text-slate-400">:</span>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      step="any"
                      value={config.customRatioH ?? ''}
                      onChange={(e) =>
                        commit({
                          customRatioH: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      placeholder="9"
                      className={UI_TOKENS.imgControlInput}
                    />
                  </div>
                )}
              </div>

              {/* Fit Mode (context-aware: object-fit vs background-size) */}
              <div>
                <label className={UI_TOKENS.imgControlLabel}>
                  {renderMode === 'background'
                    ? isRtl
                      ? 'مقاس الخلفية (Background Size)'
                      : 'Background Size'
                    : isRtl
                    ? 'احتواء الصورة (Object Fit)'
                    : 'Object Fit'}
                </label>
                {renderMode === 'background' ? (
                  <select
                    value={config.backgroundSize}
                    onChange={(e) =>
                      commit({ backgroundSize: e.target.value as BackgroundSizeOption })
                    }
                    className={UI_TOKENS.imgControlInput}
                  >
                    {BACKGROUND_SIZE_OPTIONS_META.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {isRtl ? opt.labelAr : opt.labelEn}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={config.objectFit}
                    onChange={(e) => commit({ objectFit: e.target.value as ObjectFitOption })}
                    className={UI_TOKENS.imgControlInput}
                  >
                    {OBJECT_FIT_OPTIONS_META.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {isRtl ? opt.labelAr : opt.labelEn}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Width */}
              <div>
                <label className={UI_TOKENS.imgControlLabel}>
                  {isRtl ? 'العرض (Width)' : 'Width'}
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    step="any"
                    disabled={config.width.unit === 'default' || config.width.unit === 'auto'}
                    value={
                      config.width.unit === 'default' || config.width.unit === 'auto'
                        ? ''
                        : config.width.value ?? ''
                    }
                    onChange={(e) =>
                      commit({
                        width: {
                          ...config.width,
                          value: e.target.value === '' ? null : Number(e.target.value),
                        },
                      })
                    }
                    placeholder={defaults?.width || (isRtl ? 'تلقائي' : 'Default')}
                    className={`${UI_TOKENS.imgControlInput} disabled:bg-slate-100 disabled:text-slate-400`}
                  />
                  <select
                    value={config.width.unit}
                    onChange={(e) => {
                      const nextUnit = e.target.value as WidthUnit;
                      commit({
                        width: {
                          unit: nextUnit,
                          value:
                            nextUnit === 'default' || nextUnit === 'auto'
                              ? null
                              : config.width.value,
                        },
                      });
                    }}
                    className="w-24 shrink-0 px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-persici-crimson"
                  >
                    {WIDTH_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u === 'default' ? (isRtl ? 'افتراضي' : 'Default') : u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Height */}
              <div>
                <label className={UI_TOKENS.imgControlLabel}>
                  {isRtl ? 'الارتفاع (Height)' : 'Height'}
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    step="any"
                    disabled={config.height.unit === 'default' || config.height.unit === 'auto'}
                    value={
                      config.height.unit === 'default' || config.height.unit === 'auto'
                        ? ''
                        : config.height.value ?? ''
                    }
                    onChange={(e) =>
                      commit({
                        height: {
                          ...config.height,
                          value: e.target.value === '' ? null : Number(e.target.value),
                        },
                      })
                    }
                    placeholder={defaults?.height || (isRtl ? 'تلقائي' : 'Default')}
                    className={`${UI_TOKENS.imgControlInput} disabled:bg-slate-100 disabled:text-slate-400`}
                  />
                  <select
                    value={config.height.unit}
                    onChange={(e) => {
                      const nextUnit = e.target.value as HeightUnit;
                      commit({
                        height: {
                          unit: nextUnit,
                          value:
                            nextUnit === 'default' || nextUnit === 'auto'
                              ? null
                              : config.height.value,
                        },
                      });
                    }}
                    className="w-24 shrink-0 px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-persici-crimson"
                  >
                    {HEIGHT_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u === 'default' ? (isRtl ? 'افتراضي' : 'Default') : u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Position */}
              <div>
                <label className={UI_TOKENS.imgControlLabel}>
                  {renderMode === 'background'
                    ? isRtl
                      ? 'موضع الخلفية (Background Position)'
                      : 'Background Position'
                    : isRtl
                    ? 'موضع الصورة (Object Position)'
                    : 'Object Position'}
                </label>
                <select
                  value={config.position}
                  onChange={(e) => commit({ position: e.target.value as PositionPreset })}
                  className={UI_TOKENS.imgControlInput}
                >
                  {POSITION_OPTIONS_META.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {isRtl ? opt.labelAr : opt.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              {/* Background Repeat OR Container Fit */}
              {renderMode === 'background' ? (
                <div>
                  <label className={UI_TOKENS.imgControlLabel}>
                    {isRtl ? 'تكرار الخلفية (Repeat)' : 'Background Repeat'}
                  </label>
                  <select
                    value={config.backgroundRepeat}
                    onChange={(e) =>
                      commit({ backgroundRepeat: e.target.value as BackgroundRepeatOption })
                    }
                    className={UI_TOKENS.imgControlInput}
                  >
                    {BACKGROUND_REPEAT_OPTIONS_META.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {isRtl ? opt.labelAr : opt.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
              ) : allowContainerFit ? (
                <div>
                  <label className={UI_TOKENS.imgControlLabel}>
                    {isRtl ? 'ملاءمة الإطار (Container Fit)' : 'Container Fit'}
                  </label>
                  <select
                    value={config.containerFit}
                    onChange={(e) =>
                      commit({ containerFit: e.target.value as ContainerFitOption })
                    }
                    className={UI_TOKENS.imgControlInput}
                  >
                    {CONTAINER_FIT_OPTIONS_META.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {isRtl ? opt.labelAr : opt.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {/* Image Resolution / Delivery Quality */}
              <div className="@[420px]:col-span-2">
                <label className={UI_TOKENS.imgControlLabel}>
                  {isRtl ? 'دقة الصورة (Resolution)' : 'Image Resolution'}
                </label>
                <select
                  value={config.resolution || 'default'}
                  onChange={(e) =>
                    commit({ resolution: e.target.value as ImageResolutionPreset })
                  }
                  className={UI_TOKENS.imgControlInput}
                >
                  <option value="default">
                    {defaults?.resolution
                      ? isRtl
                        ? `الافتراضي (${defaults.resolution})`
                        : `Default (${defaults.resolution})`
                      : isRtl
                      ? 'الافتراضي (تلقائي)'
                      : 'Default (Auto)'}
                  </option>
                  {RESOLUTION_OPTIONS_META.filter((opt) => opt.value !== 'default').map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {isRtl ? opt.labelAr : opt.labelEn}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-500 mt-1">
                  {isRtl
                    ? 'تحكم في الدقة الفعالة للموقع (ارفعها للوضوح أو خفّضها لتسريع التحميل). المعاينة الكاملة تعرض الأصل دائماً.'
                    : 'Override live delivery resolution (raise for sharpness or lower for speed). Full Preview always shows original.'}
                </p>
              </div>

              {/* Custom X / Y coordinates */}
              {config.position === 'custom' && (
                <div className="@[420px]:col-span-2 grid grid-cols-2 gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200/80">
                  <div>
                    <label className={UI_TOKENS.imgControlLabel}>
                      {isRtl ? 'الموضع الأفقي (X)' : 'Horizontal Position (X)'}
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={-2000}
                        max={2000}
                        step="any"
                        value={config.positionX.value}
                        onChange={(e) =>
                          commit({
                            positionX: {
                              ...config.positionX,
                              value: Number(e.target.value || 0),
                            },
                          })
                        }
                        className={UI_TOKENS.imgControlInput}
                      />
                      <select
                        value={config.positionX.unit}
                        onChange={(e) =>
                          commit({
                            positionX: {
                              ...config.positionX,
                              unit: e.target.value as PositionUnit,
                            },
                          })
                        }
                        className="w-16 shrink-0 px-1.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
                      >
                        {POSITION_UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className={UI_TOKENS.imgControlLabel}>
                      {isRtl ? 'الموضع العمودي (Y)' : 'Vertical Position (Y)'}
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={-2000}
                        max={2000}
                        step="any"
                        value={config.positionY.value}
                        onChange={(e) =>
                          commit({
                            positionY: {
                              ...config.positionY,
                              value: Number(e.target.value || 0),
                            },
                          })
                        }
                        className={UI_TOKENS.imgControlInput}
                      />
                      <select
                        value={config.positionY.unit}
                        onChange={(e) =>
                          commit({
                            positionY: {
                              ...config.positionY,
                              unit: e.target.value as PositionUnit,
                            },
                          })
                        }
                        className="w-16 shrink-0 px-1.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
                      >
                        {POSITION_UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Helper description for Container Fit */}
              {allowContainerFit && renderMode === 'image' && config.containerFit === 'fit-image' && (
                <p className="sm:col-span-2 text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200/70 rounded-lg px-2.5 py-1.5 leading-relaxed">
                  {isRtl
                    ? 'يتم ضبط مقاس الإطار الخارجي والحدود والظل ليلتصق بمقاس الصورة تماماً بدون فراغات جانبية.'
                    : 'Shrinks the outer container, border, and shadow tightly around the image with no empty letterbox gaps.'}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100">
            <span className="font-mono truncate" title={activeSlotKey}>
              {activeSlotKey}
            </span>
            <span>
              {isRtl
                ? 'يتم حفظ وتطبيق التعديلات فقط عند الضغط على "Save Section" أو "Save & Publish".'
                : 'Changes are saved only when you click "Save Section" or "Save & Publish".'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
