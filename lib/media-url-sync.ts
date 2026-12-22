import 'server-only';
import { revalidatePath } from 'next/cache';
import { COLLECTIONS, getDb } from '@/lib/mongodb';
import {
  CONTENT_USAGE_COLLECTIONS,
  scanDocumentsForMediaUsages,
  type MediaThumbnailRecord,
} from '@/lib/media/usage-helpers';
import type {
  MediaUrlSyncReport,
  MediaUrlUsageSummary,
} from '@/app/[lang]/(dashboard)/_shared/components/media/types';

const CONTENT_COLLECTIONS: readonly string[] = CONTENT_USAGE_COLLECTIONS;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Recursively replaces every literal occurrence of `oldUrl` with `newUrl`
 * inside strings (exact or inside HTML), arrays, and plain objects.
 */
export function replaceUrlInValue(
  value: unknown,
  oldUrl: string,
  newUrl: string
): { nextValue: unknown; count: number } {
  if (!oldUrl || oldUrl === newUrl) {
    return { nextValue: value, count: 0 };
  }

  if (typeof value === 'string') {
    if (!value.includes(oldUrl)) {
      return { nextValue: value, count: 0 };
    }
    const parts = value.split(oldUrl);
    return {
      nextValue: parts.join(newUrl),
      count: parts.length - 1,
    };
  }

  if (Array.isArray(value)) {
    let totalCount = 0;
    let mutated = false;
    const nextArr = value.map((item) => {
      const res = replaceUrlInValue(item, oldUrl, newUrl);
      if (res.count > 0) {
        totalCount += res.count;
        mutated = true;
      }
      return res.nextValue;
    });
    return { nextValue: mutated ? nextArr : value, count: totalCount };
  }

  if (isPlainObject(value)) {
    let totalCount = 0;
    let mutated = false;
    const nextObj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (k === '_id') {
        nextObj[k] = v;
        continue;
      }
      const res = replaceUrlInValue(v, oldUrl, newUrl);
      if (res.count > 0) {
        totalCount += res.count;
        mutated = true;
      }
      nextObj[k] = res.nextValue;
    }
    return { nextValue: mutated ? nextObj : value, count: totalCount };
  }

  return { nextValue: value, count: 0 };
}

/**
 * Synchronizes a changed CDN URL across all 14 MongoDB content collections
 * plus companion `media_items.thumbnailUrl` references, and revalidates Next.js cache.
 */
export async function syncMediaUrlAcrossDatabase(
  oldUrl: string,
  newUrl: string
): Promise<MediaUrlSyncReport> {
  const emptyReport: MediaUrlSyncReport = {
    oldUrl,
    newUrl,
    updatedCollections: [],
    updatedDocumentsCount: 0,
    totalReplacements: 0,
  };

  if (!oldUrl || !newUrl || oldUrl === newUrl) {
    return emptyReport;
  }

  const db = await getDb();
  if (!db) {
    return emptyReport;
  }

  const updatedCollections: Array<{ collection: string; count: number }> = [];
  let updatedDocumentsCount = 0;
  let totalReplacements = 0;

  for (const collectionName of CONTENT_COLLECTIONS) {
    try {
      const docs = await db.collection(collectionName).find({}).toArray();
      let collectionUpdatedCount = 0;

      for (const doc of docs) {
        const plainDoc = doc as Record<string, unknown>;
        const setFields: Record<string, unknown> = {};
        let docReplacements = 0;

        for (const [fieldKey, fieldValue] of Object.entries(plainDoc)) {
          if (fieldKey === '_id') continue;
          const res = replaceUrlInValue(fieldValue, oldUrl, newUrl);
          if (res.count > 0) {
            setFields[fieldKey] = res.nextValue;
            docReplacements += res.count;
          }
        }

        if (docReplacements > 0) {
          setFields.updatedAt = new Date();
          await db
            .collection(collectionName)
            .updateOne({ _id: doc._id }, { $set: setFields });

          collectionUpdatedCount += 1;
          updatedDocumentsCount += 1;
          totalReplacements += docReplacements;
        }
      }

      if (collectionUpdatedCount > 0) {
        updatedCollections.push({
          collection: collectionName,
          count: collectionUpdatedCount,
        });
      }
    } catch (err) {
      console.warn(`[media-url-sync] Skipping collection ${collectionName}:`, err);
    }
  }

  // Also sync companion thumbnailUrl pointers inside media_items if any reference oldUrl
  try {
    const thumbResult = await db.collection(COLLECTIONS.MEDIA).updateMany(
      { thumbnailUrl: oldUrl },
      { $set: { thumbnailUrl: newUrl, updatedAt: new Date() } }
    );
    if (thumbResult.modifiedCount > 0) {
      updatedCollections.push({
        collection: COLLECTIONS.MEDIA,
        count: thumbResult.modifiedCount,
      });
      updatedDocumentsCount += thumbResult.modifiedCount;
      totalReplacements += thumbResult.modifiedCount;
    }
  } catch (err) {
    console.warn('[media-url-sync] Thumbnail sync warning:', err);
  }

  if (totalReplacements > 0) {
    try {
      revalidatePath('/', 'layout');
    } catch (revalErr) {
      console.warn('[media-url-sync] Revalidate warning:', revalErr);
    }
  }

  return {
    oldUrl,
    newUrl,
    updatedCollections,
    updatedDocumentsCount,
    totalReplacements,
  };
}

/**
 * Scans all content collections (plus companion `media_items.thumbnailUrl` records)
 * in a single parallel pass to compute usage counts, field locations, and edit links
 * for a batch of media URLs.
 */
export async function computeBatchMediaUsages(
  targetUrls: string[]
): Promise<Map<string, MediaUrlUsageSummary>> {
  const uniqueUrls = Array.from(
    new Set(targetUrls.map((u) => (typeof u === 'string' ? u.trim() : '')).filter(Boolean))
  );
  const emptyMap = new Map<string, MediaUrlUsageSummary>();
  for (const url of uniqueUrls) {
    emptyMap.set(url, { url, totalUsages: 0, usages: [] });
  }

  if (uniqueUrls.length === 0) return emptyMap;

  const db = await getDb();
  if (!db) return emptyMap;

  const docsByCollection: Record<string, Record<string, unknown>[]> = {};

  await Promise.all([
    ...CONTENT_COLLECTIONS.map(async (collectionName) => {
      try {
        const docs = await db.collection(collectionName).find({}).toArray();
        docsByCollection[collectionName] = docs as Record<string, unknown>[];
      } catch (err) {
        console.warn(`[computeBatchMediaUsages] Skipping ${collectionName}:`, err);
        docsByCollection[collectionName] = [];
      }
    }),
    (async () => {
      try {
        const mediaDocs = await db
          .collection(COLLECTIONS.MEDIA)
          .find(
            { thumbnailUrl: { $exists: true, $ne: '' } },
            { projection: { key: 1, filename: 1, title: 1, url: 1, thumbnailUrl: 1 } }
          )
          .toArray();
        docsByCollection.__mediaThumbs__ = mediaDocs as Record<string, unknown>[];
      } catch (err) {
        console.warn('[computeBatchMediaUsages] Skipping media thumbnail scan:', err);
        docsByCollection.__mediaThumbs__ = [];
      }
    })(),
  ]);

  const mediaThumbDocs = (docsByCollection.__mediaThumbs__ || []) as MediaThumbnailRecord[];
  delete docsByCollection.__mediaThumbs__;

  return scanDocumentsForMediaUsages(docsByCollection, uniqueUrls, mediaThumbDocs);
}

/**
 * Finds all documents across content collections currently linking to `targetUrl`.
 */
export async function findMediaUrlUsages(
  targetUrl: string
): Promise<MediaUrlUsageSummary> {
  const cleanUrl = typeof targetUrl === 'string' ? targetUrl.trim() : '';
  const empty: MediaUrlUsageSummary = {
    url: cleanUrl,
    totalUsages: 0,
    usages: [],
  };

  if (!cleanUrl) return empty;
  const usageMap = await computeBatchMediaUsages([cleanUrl]);
  return usageMap.get(cleanUrl) || empty;
}
