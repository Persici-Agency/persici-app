import path from 'node:path';
import type {
  MediaItem,
  MediaType,
  MediaUrlSyncReport,
} from '@/app/[lang]/(dashboard)/_shared/components/media/types';

export interface MediaDbRecord {
  _id?: unknown;
  key?: string;
  url?: string;
  filename?: string;
  size?: number;
  lastModified?: Date | string;
  mediaType?: MediaType;
  format?: string;
  thumbnailUrl?: string | null;
  alt?: string;
  title?: string;
  caption?: string;
  folder?: string;
  uploadedBy?: string;
  width?: number;
  height?: number;
}

export function detectMediaType(keyOrFilename: string, mime?: string): MediaType {
  if (mime) {
    if (mime.startsWith('image/')) return 'image';
    if (mime.startsWith('video/')) return 'video';
    if (mime.startsWith('audio/')) return 'audio';
    if (
      mime.includes('pdf') ||
      mime.includes('word') ||
      mime.includes('officedocument') ||
      mime.includes('text') ||
      mime.includes('sheet') ||
      mime.includes('presentation') ||
      mime.includes('document')
    ) {
      return 'document';
    }
    if (
      mime.includes('zip') ||
      mime.includes('compressed') ||
      mime.includes('tar') ||
      mime.includes('archive')
    ) {
      return 'archive';
    }
  }

  const ext = path.extname(keyOrFilename).toLowerCase().replace(/^\./, '');
  if (['jpg', 'jpeg', 'png', 'webp', 'avif', 'svg', 'gif', 'bmp', 'ico', 'tif', 'tiff'].includes(ext)) {
    return 'image';
  }
  if (['mp4', 'webm', 'mov', 'avi', 'mkv', 'ogv', 'm4v', '3gp'].includes(ext)) {
    return 'video';
  }
  if (['mp3', 'wav', 'ogg', 'aac', 'm4a', 'flac', 'wma', 'aiff'].includes(ext)) {
    return 'audio';
  }
  if (['pdf', 'doc', 'docx', 'txt', 'csv', 'xls', 'xlsx', 'ppt', 'pptx', 'rtf', 'odt', 'ods', 'odp'].includes(ext)) {
    return 'document';
  }
  if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz'].includes(ext)) {
    return 'archive';
  }
  return 'other';
}

export function extractFolderFromKey(key: string): string {
  return key.includes('/') ? key.substring(0, key.lastIndexOf('/')) : '';
}

export function buildHydratedMediaItem(
  key: string,
  url: string,
  size: number,
  lastModified: Date | string | undefined,
  meta: MediaDbRecord = {}
): MediaItem {
  const detected = detectMediaType(key);
  const ext = path.extname(key).toLowerCase().replace(/^\./, '');
  const filename = path.basename(key);
  const physicalFolder = extractFolderFromKey(key);
  const effectiveFolder =
    typeof meta.folder === 'string' && meta.folder !== '' ? meta.folder : physicalFolder;

  return {
    key,
    url,
    filename: (meta.filename || filename) as string,
    size,
    lastModified,
    mediaType: meta.mediaType || detected,
    format: meta.format || ext || 'file',
    thumbnailUrl: meta.thumbnailUrl || (detected === 'image' ? url : null),
    alt: (meta.alt || '') as string,
    title: (meta.title || '') as string,
    caption: (meta.caption || '') as string,
    folder: effectiveFolder,
    physicalFolder,
    isVirtualFolder: Boolean(meta.folder && meta.folder !== physicalFolder),
    uploadedBy: (meta.uploadedBy || '') as string,
    width: meta.width || undefined,
    height: meta.height || undefined,
  };
}

export function mergeSyncReports(reports: MediaUrlSyncReport[]): {
  updatedDocumentsCount: number;
  totalReplacements: number;
  updatedCollections: Array<{ collection: string; count: number }>;
} {
  const colCounts = new Map<string, number>();
  let updatedDocumentsCount = 0;
  let totalReplacements = 0;

  for (const r of reports) {
    updatedDocumentsCount += r.updatedDocumentsCount;
    totalReplacements += r.totalReplacements;
    for (const c of r.updatedCollections) {
      colCounts.set(c.collection, (colCounts.get(c.collection) || 0) + c.count);
    }
  }

  return {
    updatedDocumentsCount,
    totalReplacements,
    updatedCollections: Array.from(colCounts.entries()).map(([collection, count]) => ({
      collection,
      count,
    })),
  };
}
