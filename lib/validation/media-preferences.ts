import { z } from 'zod';
import type { MediaBrowserPreferences } from '@/app/[lang]/(dashboard)/_shared/components/media/types';

export const MEDIA_PAGE_SIZE_OPTIONS = [12, 24, 48, 96] as const;
export const MEDIA_GRID_COLS_OPTIONS = [2, 3, 4, 5, 6] as const;
export const MEDIA_VIEW_MODES = ['grid', 'list'] as const;
export const MEDIA_PAGINATION_MODES = ['paged', 'infinite'] as const;
export const MEDIA_USAGE_FILTERS = ['all', 'used', 'unused'] as const;
export const MEDIA_SORT_OPTIONS = [
  'newest',
  'oldest',
  'size-desc',
  'size-asc',
  'name-asc',
  'name-desc',
] as const;

export const DEFAULT_MEDIA_PREFERENCES: MediaBrowserPreferences = {
  viewMode: 'grid',
  gridCols: 4,
  pageSize: 24,
  paginationMode: 'paged',
  sort: 'newest',
  includeSubfolders: false,
  usageFilter: 'all',
};

const mediaPageSizeSchema = z.union([
  z.literal(12),
  z.literal(24),
  z.literal(48),
  z.literal(96),
]);

const mediaGridColsSchema = z.union([
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
]);

export const mediaPreferencesSchema = z
  .object({
    viewMode: z.enum(MEDIA_VIEW_MODES),
    gridCols: mediaGridColsSchema,
    pageSize: mediaPageSizeSchema,
    paginationMode: z.enum(MEDIA_PAGINATION_MODES),
    sort: z.enum(MEDIA_SORT_OPTIONS),
    includeSubfolders: z.boolean(),
    usageFilter: z.enum(MEDIA_USAGE_FILTERS),
  })
  .strict();

export const mediaPreferencesPatchSchema = mediaPreferencesSchema.partial().strict();

export function sanitizeMediaPreferences(raw: unknown): MediaBrowserPreferences {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_MEDIA_PREFERENCES };
  }

  const candidate = raw as Record<string, unknown>;

  const viewMode = z.enum(MEDIA_VIEW_MODES).safeParse(candidate.viewMode);
  const gridCols = mediaGridColsSchema.safeParse(candidate.gridCols);
  const pageSize = mediaPageSizeSchema.safeParse(candidate.pageSize);
  const paginationMode = z.enum(MEDIA_PAGINATION_MODES).safeParse(candidate.paginationMode);
  const sort = z.enum(MEDIA_SORT_OPTIONS).safeParse(candidate.sort);
  const includeSubfolders = z.boolean().safeParse(candidate.includeSubfolders);
  const usageFilter = z.enum(MEDIA_USAGE_FILTERS).safeParse(candidate.usageFilter);

  return {
    viewMode: viewMode.success ? viewMode.data : DEFAULT_MEDIA_PREFERENCES.viewMode,
    gridCols: gridCols.success ? gridCols.data : DEFAULT_MEDIA_PREFERENCES.gridCols,
    pageSize: pageSize.success ? pageSize.data : DEFAULT_MEDIA_PREFERENCES.pageSize,
    paginationMode: paginationMode.success
      ? paginationMode.data
      : DEFAULT_MEDIA_PREFERENCES.paginationMode,
    sort: sort.success ? sort.data : DEFAULT_MEDIA_PREFERENCES.sort,
    includeSubfolders: includeSubfolders.success
      ? includeSubfolders.data
      : DEFAULT_MEDIA_PREFERENCES.includeSubfolders,
    usageFilter: usageFilter.success
      ? usageFilter.data
      : DEFAULT_MEDIA_PREFERENCES.usageFilter,
  };
}
