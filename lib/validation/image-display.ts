import { z } from 'zod';

export const IMAGE_RENDER_MODES = ['image', 'background'] as const;
export type ImageRenderMode = (typeof IMAGE_RENDER_MODES)[number];

export const WIDTH_UNITS = ['default', 'px', 'rem', '%', 'vw', 'auto'] as const;
export type WidthUnit = (typeof WIDTH_UNITS)[number];

export const HEIGHT_UNITS = ['default', 'px', 'rem', '%', 'vh', 'auto'] as const;
export type HeightUnit = (typeof HEIGHT_UNITS)[number];

export const ASPECT_RATIO_PRESETS = [
  'default',
  'auto',
  '1/1',
  '4/3',
  '3/2',
  '16/10',
  '16/9',
  '21/9',
  '3/1',
  '4/5',
  '3/4',
  '2/3',
  '9/16',
  'custom',
] as const;
export type AspectRatioPreset = (typeof ASPECT_RATIO_PRESETS)[number];

export const OBJECT_FIT_OPTIONS = [
  'default',
  'cover',
  'contain',
  'fill',
  'none',
  'scale-down',
] as const;
export type ObjectFitOption = (typeof OBJECT_FIT_OPTIONS)[number];

export const BACKGROUND_SIZE_OPTIONS = [
  'default',
  'cover',
  'contain',
  '100% 100%',
  'auto',
  '100% auto',
  'auto 100%',
] as const;
export type BackgroundSizeOption = (typeof BACKGROUND_SIZE_OPTIONS)[number];

export const BACKGROUND_REPEAT_OPTIONS = [
  'default',
  'no-repeat',
  'repeat',
  'repeat-x',
  'repeat-y',
] as const;
export type BackgroundRepeatOption = (typeof BACKGROUND_REPEAT_OPTIONS)[number];

export const POSITION_PRESETS = [
  'default',
  'center',
  'top',
  'bottom',
  'left',
  'right',
  'top left',
  'top right',
  'bottom left',
  'bottom right',
  'custom',
] as const;
export type PositionPreset = (typeof POSITION_PRESETS)[number];

export const POSITION_UNITS = ['%', 'px', 'rem'] as const;
export type PositionUnit = (typeof POSITION_UNITS)[number];

export const CONTAINER_FIT_OPTIONS = [
  'default',
  'fit-image',
  'fill-section',
] as const;
export type ContainerFitOption = (typeof CONTAINER_FIT_OPTIONS)[number];

export const IMAGE_RESOLUTION_PRESETS = [
  'default',
  '384',
  '640',
  '828',
  '1080',
  '1440',
  '1920',
  '2560',
  'original',
] as const;
export type ImageResolutionPreset = (typeof IMAGE_RESOLUTION_PRESETS)[number];

export const SLOT_KEY_REGEX = /^[a-zA-Z0-9:._/-]{2,180}$/;

export interface ImageDimensionValue<U extends string = string> {
  value: number | null;
  unit: U;
}

export interface ImagePositionCoord {
  value: number;
  unit: PositionUnit;
}

export interface ImageDisplayConfig {
  slotKey: string;
  imageUrl?: string;
  renderMode: ImageRenderMode;
  width: ImageDimensionValue<WidthUnit>;
  height: ImageDimensionValue<HeightUnit>;
  aspectRatio: AspectRatioPreset;
  customRatioW: number | null;
  customRatioH: number | null;
  objectFit: ObjectFitOption;
  backgroundSize: BackgroundSizeOption;
  backgroundRepeat: BackgroundRepeatOption;
  position: PositionPreset;
  positionX: ImagePositionCoord;
  positionY: ImagePositionCoord;
  containerFit: ContainerFitOption;
  resolution: ImageResolutionPreset;
  updatedAt?: string;
}

export const DEFAULT_IMAGE_DISPLAY_VALUES: Omit<ImageDisplayConfig, 'slotKey'> = {
  renderMode: 'image',
  width: { value: null, unit: 'default' },
  height: { value: null, unit: 'default' },
  aspectRatio: 'default',
  customRatioW: null,
  customRatioH: null,
  objectFit: 'default',
  backgroundSize: 'default',
  backgroundRepeat: 'default',
  position: 'default',
  positionX: { value: 50, unit: '%' },
  positionY: { value: 50, unit: '%' },
  containerFit: 'default',
  resolution: 'default',
};

export function createDefaultImageDisplayConfig(
  slotKey: string,
  renderMode: ImageRenderMode = 'image',
  imageUrl?: string
): ImageDisplayConfig {
  return {
    slotKey,
    ...(imageUrl ? { imageUrl } : {}),
    ...DEFAULT_IMAGE_DISPLAY_VALUES,
    renderMode,
    width: { ...DEFAULT_IMAGE_DISPLAY_VALUES.width },
    height: { ...DEFAULT_IMAGE_DISPLAY_VALUES.height },
    positionX: { ...DEFAULT_IMAGE_DISPLAY_VALUES.positionX },
    positionY: { ...DEFAULT_IMAGE_DISPLAY_VALUES.positionY },
  };
}

const widthDimensionSchema = z
  .object({
    value: z.number().finite().min(0).max(10000).nullable(),
    unit: z.enum(WIDTH_UNITS),
  })
  .strict();

const heightDimensionSchema = z
  .object({
    value: z.number().finite().min(0).max(10000).nullable(),
    unit: z.enum(HEIGHT_UNITS),
  })
  .strict();

const positionCoordSchema = z
  .object({
    value: z.number().finite().min(-2000).max(2000),
    unit: z.enum(POSITION_UNITS),
  })
  .strict();

export const imageDisplayUpsertSchema = z
  .object({
    slotKey: z.string().trim().regex(SLOT_KEY_REGEX, 'Invalid image slot key'),
    imageUrl: z.string().trim().max(2000).optional(),
    renderMode: z.enum(IMAGE_RENDER_MODES),
    width: widthDimensionSchema,
    height: heightDimensionSchema,
    aspectRatio: z.enum(ASPECT_RATIO_PRESETS),
    customRatioW: z.number().finite().positive().max(1000).nullable(),
    customRatioH: z.number().finite().positive().max(1000).nullable(),
    objectFit: z.enum(OBJECT_FIT_OPTIONS),
    backgroundSize: z.enum(BACKGROUND_SIZE_OPTIONS),
    backgroundRepeat: z.enum(BACKGROUND_REPEAT_OPTIONS),
    position: z.enum(POSITION_PRESETS),
    positionX: positionCoordSchema,
    positionY: positionCoordSchema,
    containerFit: z.enum(CONTAINER_FIT_OPTIONS),
    resolution: z.enum(IMAGE_RESOLUTION_PRESETS).default('default'),
  })
  .strict();

export function sanitizeImageDisplayConfig(raw: unknown): ImageDisplayConfig | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }

  const candidate = raw as Record<string, unknown>;
  const slotKey = typeof candidate.slotKey === 'string' ? candidate.slotKey.trim() : '';
  if (!SLOT_KEY_REGEX.test(slotKey)) {
    return null;
  }

  const renderModeParsed = z.enum(IMAGE_RENDER_MODES).safeParse(candidate.renderMode);
  const renderMode: ImageRenderMode = renderModeParsed.success ? renderModeParsed.data : 'image';

  const wParsed = widthDimensionSchema.safeParse(candidate.width);
  const hParsed = heightDimensionSchema.safeParse(candidate.height);
  const aspectParsed = z.enum(ASPECT_RATIO_PRESETS).safeParse(candidate.aspectRatio);
  const customRatioWParsed = z.number().finite().positive().max(1000).nullable().safeParse(candidate.customRatioW);
  const customRatioHParsed = z.number().finite().positive().max(1000).nullable().safeParse(candidate.customRatioH);
  const objectFitParsed = z.enum(OBJECT_FIT_OPTIONS).safeParse(candidate.objectFit);
  const bgSizeParsed = z.enum(BACKGROUND_SIZE_OPTIONS).safeParse(candidate.backgroundSize);
  const bgRepeatParsed = z.enum(BACKGROUND_REPEAT_OPTIONS).safeParse(candidate.backgroundRepeat);
  const positionParsed = z.enum(POSITION_PRESETS).safeParse(candidate.position);
  const posXParsed = positionCoordSchema.safeParse(candidate.positionX);
  const posYParsed = positionCoordSchema.safeParse(candidate.positionY);
  const containerFitParsed = z.enum(CONTAINER_FIT_OPTIONS).safeParse(candidate.containerFit);
  const resolutionParsed = z.enum(IMAGE_RESOLUTION_PRESETS).safeParse(candidate.resolution);

  const imageUrl =
    typeof candidate.imageUrl === 'string' && candidate.imageUrl.trim().length <= 2000
      ? candidate.imageUrl.trim()
      : undefined;

  const updatedAt =
    candidate.updatedAt instanceof Date
      ? candidate.updatedAt.toISOString()
      : typeof candidate.updatedAt === 'string'
      ? candidate.updatedAt
      : undefined;

  return {
    slotKey,
    ...(imageUrl ? { imageUrl } : {}),
    renderMode,
    width: wParsed.success ? wParsed.data : { ...DEFAULT_IMAGE_DISPLAY_VALUES.width },
    height: hParsed.success ? hParsed.data : { ...DEFAULT_IMAGE_DISPLAY_VALUES.height },
    aspectRatio: aspectParsed.success ? aspectParsed.data : 'default',
    customRatioW: customRatioWParsed.success ? customRatioWParsed.data : null,
    customRatioH: customRatioHParsed.success ? customRatioHParsed.data : null,
    objectFit: objectFitParsed.success ? objectFitParsed.data : 'default',
    backgroundSize: bgSizeParsed.success ? bgSizeParsed.data : 'default',
    backgroundRepeat: bgRepeatParsed.success ? bgRepeatParsed.data : 'default',
    position: positionParsed.success ? positionParsed.data : 'default',
    positionX: posXParsed.success ? posXParsed.data : { ...DEFAULT_IMAGE_DISPLAY_VALUES.positionX },
    positionY: posYParsed.success ? posYParsed.data : { ...DEFAULT_IMAGE_DISPLAY_VALUES.positionY },
    containerFit: containerFitParsed.success ? containerFitParsed.data : 'default',
    resolution: resolutionParsed.success ? resolutionParsed.data : 'default',
    ...(updatedAt ? { updatedAt } : {}),
  };
}

export function isImageDisplayDefault(config: ImageDisplayConfig): boolean {
  const hasWidth =
    config.width.unit !== 'default' &&
    (config.width.unit === 'auto' || (typeof config.width.value === 'number' && config.width.value > 0));
  const hasHeight =
    config.height.unit !== 'default' &&
    (config.height.unit === 'auto' || (typeof config.height.value === 'number' && config.height.value > 0));
  const hasAspect =
    config.aspectRatio !== 'default' &&
    (config.aspectRatio !== 'custom' ||
      (typeof config.customRatioW === 'number' &&
        config.customRatioW > 0 &&
        typeof config.customRatioH === 'number' &&
        config.customRatioH > 0));

  return (
    !hasWidth &&
    !hasHeight &&
    !hasAspect &&
    config.objectFit === 'default' &&
    config.backgroundSize === 'default' &&
    config.backgroundRepeat === 'default' &&
    config.position === 'default' &&
    config.containerFit === 'default' &&
    config.resolution === 'default'
  );
}

export interface SelectOptionMeta<T extends string> {
  value: T;
  labelEn: string;
  labelAr: string;
}

export const ASPECT_RATIO_OPTIONS_META: SelectOptionMeta<AspectRatioPreset>[] = [
  { value: 'default', labelEn: 'Default (Theme)', labelAr: 'الافتراضي (القالب)' },
  { value: 'auto', labelEn: 'Original (Auto)', labelAr: 'الأصلي (تلقائي)' },
  { value: '1/1', labelEn: '1:1 Square', labelAr: '1:1 مربع' },
  { value: '4/3', labelEn: '4:3 Classic', labelAr: '4:3 كلاسيكي' },
  { value: '3/2', labelEn: '3:2 Standard Photo', labelAr: '3:2 قياسي' },
  { value: '16/10', labelEn: '16:10 Wide', labelAr: '16:10 عريض' },
  { value: '16/9', labelEn: '16:9 Widescreen', labelAr: '16:9 شاشة عريضة' },
  { value: '21/9', labelEn: '21:9 Cinema Ultra-Wide', labelAr: '21:9 سينمائي عريض' },
  { value: '3/1', labelEn: '3:1 Banner Strip', labelAr: '3:1 بانر رفيع' },
  { value: '4/5', labelEn: '4:5 Portrait Feed', labelAr: '4:5 عمودي (بوست)' },
  { value: '3/4', labelEn: '3:4 Vertical Card', labelAr: '3:4 عمودي (كارت)' },
  { value: '2/3', labelEn: '2:3 Portrait Photo', labelAr: '2:3 بورتريه' },
  { value: '9/16', labelEn: '9:16 Tall Story', labelAr: '9:16 طولي (ستوري)' },
  { value: 'custom', labelEn: 'Custom Ratio (W : H)', labelAr: 'نسبة مخصصة (عرض : ارتفاع)' },
];

export const OBJECT_FIT_OPTIONS_META: SelectOptionMeta<ObjectFitOption>[] = [
  { value: 'default', labelEn: 'Default', labelAr: 'الافتراضي' },
  { value: 'cover', labelEn: 'Cover (Fill & Crop)', labelAr: 'تغطية (Cover)' },
  { value: 'contain', labelEn: 'Contain (Show Full)', labelAr: 'احتواء كامل (Contain)' },
  { value: 'fill', labelEn: 'Fill / Stretch (Full)', labelAr: 'تمديد كامل (Fill)' },
  { value: 'none', labelEn: 'None (Original Size)', labelAr: 'بدون تغيير (None)' },
  { value: 'scale-down', labelEn: 'Scale Down', labelAr: 'تصغير عند الحاجة (Scale Down)' },
];

export const BACKGROUND_SIZE_OPTIONS_META: SelectOptionMeta<BackgroundSizeOption>[] = [
  { value: 'default', labelEn: 'Default', labelAr: 'الافتراضي' },
  { value: 'cover', labelEn: 'Cover (Fill Area)', labelAr: 'تغطية (Cover)' },
  { value: 'contain', labelEn: 'Contain (Show Full)', labelAr: 'احتواء كامل (Contain)' },
  { value: '100% 100%', labelEn: 'Full / Stretch (100% × 100%)', labelAr: 'تمديد كامل (100% × 100%)' },
  { value: 'auto', labelEn: 'Auto (Original Size)', labelAr: 'تلقائي (Auto)' },
  { value: '100% auto', labelEn: 'Fit Width (100% × Auto)', labelAr: 'ملاءمة العرض' },
  { value: 'auto 100%', labelEn: 'Fit Height (Auto × 100%)', labelAr: 'ملاءمة الارتفاع' },
];

export const BACKGROUND_REPEAT_OPTIONS_META: SelectOptionMeta<BackgroundRepeatOption>[] = [
  { value: 'default', labelEn: 'Default', labelAr: 'الافتراضي' },
  { value: 'no-repeat', labelEn: 'No Repeat', labelAr: 'بدون تكرار' },
  { value: 'repeat', labelEn: 'Repeat Both', labelAr: 'تكرار أفقي وعمودي' },
  { value: 'repeat-x', labelEn: 'Repeat Horizontally', labelAr: 'تكرار أفقي' },
  { value: 'repeat-y', labelEn: 'Repeat Vertically', labelAr: 'تكرار عمودي' },
];

export const POSITION_OPTIONS_META: SelectOptionMeta<PositionPreset>[] = [
  { value: 'default', labelEn: 'Default', labelAr: 'الافتراضي' },
  { value: 'center', labelEn: 'Center', labelAr: 'المنتصف' },
  { value: 'top', labelEn: 'Top Center', labelAr: 'أعلى الوسط' },
  { value: 'bottom', labelEn: 'Bottom Center', labelAr: 'أسفل الوسط' },
  { value: 'left', labelEn: 'Center Left', labelAr: 'وسط اليسار' },
  { value: 'right', labelEn: 'Center Right', labelAr: 'وسط اليمين' },
  { value: 'top left', labelEn: 'Top Left', labelAr: 'أعلى اليسار' },
  { value: 'top right', labelEn: 'Top Right', labelAr: 'أعلى اليمين' },
  { value: 'bottom left', labelEn: 'Bottom Left', labelAr: 'أسفل اليسار' },
  { value: 'bottom right', labelEn: 'Bottom Right', labelAr: 'أسفل اليمين' },
  { value: 'custom', labelEn: 'Custom (X / Y)', labelAr: 'مخصص (X / Y)' },
];

export const CONTAINER_FIT_OPTIONS_META: SelectOptionMeta<ContainerFitOption>[] = [
  { value: 'default', labelEn: 'Default Frame', labelAr: 'الإطار الافتراضي' },
  { value: 'fit-image', labelEn: 'Fit Container to Image', labelAr: 'الإطار على مقاس الصورة' },
  { value: 'fill-section', labelEn: 'Fill Section Width', labelAr: 'ملء عرض السكشن' },
];

export const RESOLUTION_OPTIONS_META: SelectOptionMeta<ImageResolutionPreset>[] = [
  { value: 'default', labelEn: 'Default (Auto)', labelAr: 'الافتراضي (تلقائي)' },
  { value: '384', labelEn: '384px — Compact Thumbnail (q75)', labelAr: '384px — مصغّرة خفيفة (q75)' },
  { value: '640', labelEn: '640px — Small Card (q80)', labelAr: '640px — كارت صغير (q80)' },
  { value: '828', labelEn: '828px — Medium Grid Card (q80)', labelAr: '828px — كارت متوسط (q80)' },
  { value: '1080', labelEn: '1080px — Standard HD (q85)', labelAr: '1080px — جودة عالية HD (q85)' },
  { value: '1440', labelEn: '1440px — High Detail 2K (q85)', labelAr: '1440px — دقة عالية 2K (q85)' },
  { value: '1920', labelEn: '1920px — Full HD Wide (q90)', labelAr: '1920px — شاشة كاملة Full HD (q90)' },
  { value: '2560', labelEn: '2560px — Ultra Sharp 2.5K (q90)', labelAr: '2560px — فائق الوضوح 2.5K (q90)' },
  { value: 'original', labelEn: 'Original — Full Raw Quality', labelAr: 'الأصلي — الجودة الكاملة بدون ضغط' },
];
