import { COLLECTIONS } from '@/lib/mongodb-collections';
import type {
  MediaUrlUsageItem,
  MediaUrlUsageSummary,
} from '@/app/[lang]/(dashboard)/_shared/components/media/types';

export const CONTENT_USAGE_COLLECTIONS: readonly string[] = [
  COLLECTIONS.PAGES,
  COLLECTIONS.PROJECTS,
  COLLECTIONS.TEAM_MEMBERS,
  COLLECTIONS.INSIGHTS,
  COLLECTIONS.REVIEWS,
  COLLECTIONS.TESTIMONIALS,
  COLLECTIONS.CLIENT_LOGOS,
  COLLECTIONS.SERVICES,
  COLLECTIONS.SOLUTIONS,
  COLLECTIONS.INDUSTRIES,
  COLLECTIONS.CAREERS,
  COLLECTIONS.USERS,
  COLLECTIONS.NAVIGATION,
  COLLECTIONS.SETTINGS,
];

const SKIP_FIELDS = new Set(['_id', 'passwordHash', 'createdAt', 'updatedAt']);
const URL_REGEX = /https?:\/\/[^\s"'<>)\]]+/gi;
const MAX_FIELD_PATHS_PER_DOC = 12;

export interface MediaThumbnailRecord {
  _id?: unknown;
  key?: unknown;
  filename?: unknown;
  title?: unknown;
  url?: unknown;
  thumbnailUrl?: unknown;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function getCollectionDisplayInfo(collectionName: string): {
  en: string;
  ar: string;
} {
  switch (collectionName) {
    case COLLECTIONS.PAGES:
      return { en: 'Website Page', ar: 'صفحة موقع' };
    case COLLECTIONS.PROJECTS:
      return { en: 'Project', ar: 'مشروع' };
    case COLLECTIONS.TEAM_MEMBERS:
      return { en: 'Team Member', ar: 'عضو فريق' };
    case COLLECTIONS.INSIGHTS:
      return { en: 'Insight Article', ar: 'مقال / رؤية' };
    case COLLECTIONS.REVIEWS:
      return { en: 'Review', ar: 'مراجعة عميل' };
    case COLLECTIONS.TESTIMONIALS:
      return { en: 'Testimonial', ar: 'شهادة عميل' };
    case COLLECTIONS.CLIENT_LOGOS:
      return { en: 'Client Logo', ar: 'شعار عميل' };
    case COLLECTIONS.SERVICES:
      return { en: 'Service', ar: 'خدمة' };
    case COLLECTIONS.SOLUTIONS:
      return { en: 'Solution', ar: 'حل' };
    case COLLECTIONS.INDUSTRIES:
      return { en: 'Industry', ar: 'قطاع' };
    case COLLECTIONS.CAREERS:
      return { en: 'Job Opening', ar: 'وظيفة' };
    case COLLECTIONS.USERS:
      return { en: 'User Account', ar: 'حساب مستخدم' };
    case COLLECTIONS.NAVIGATION:
      return { en: 'Navigation Menu', ar: 'قائمة التنقل' };
    case COLLECTIONS.SETTINGS:
      return { en: 'System Settings', ar: 'إعدادات النظام' };
    case COLLECTIONS.MEDIA:
      return { en: 'Video/Media Thumbnail', ar: 'صورة مصغرة لملف ميديا' };
    default:
      return { en: collectionName, ar: collectionName };
  }
}

export function resolveDashboardEditHref(
  collectionName: string,
  doc: Record<string, unknown>
): string | undefined {
  switch (collectionName) {
    case COLLECTIONS.PAGES: {
      const slug =
        typeof doc.slug === 'string' && doc.slug.trim()
          ? doc.slug.trim()
          : typeof doc.pageSlug === 'string' && doc.pageSlug.trim()
          ? doc.pageSlug.trim()
          : '';
      return slug
        ? `/dashboard/pages/${encodeURIComponent(slug)}`
        : '/dashboard/content';
    }
    case COLLECTIONS.PROJECTS:
      return '/dashboard/content/projects';
    case COLLECTIONS.TEAM_MEMBERS:
      return '/dashboard/team';
    case COLLECTIONS.INSIGHTS:
      return '/dashboard/content/insights';
    case COLLECTIONS.REVIEWS:
    case COLLECTIONS.TESTIMONIALS:
      return '/dashboard/content/reviews';
    case COLLECTIONS.CLIENT_LOGOS:
    case COLLECTIONS.SOLUTIONS:
    case COLLECTIONS.INDUSTRIES:
      return '/dashboard/content';
    case COLLECTIONS.SERVICES:
      return '/dashboard/services';
    case COLLECTIONS.CAREERS:
      return '/dashboard/careers/openings';
    case COLLECTIONS.USERS:
      return '/dashboard/users';
    case COLLECTIONS.NAVIGATION: {
      const hint = String(doc.key || doc.type || doc.slug || '').toLowerCase();
      return hint.includes('footer')
        ? '/dashboard/navigation/footer'
        : '/dashboard/navigation/header';
    }
    case COLLECTIONS.SETTINGS:
      return '/dashboard/settings';
    case COLLECTIONS.MEDIA:
      return '/dashboard/media';
    default:
      return undefined;
  }
}

export function extractDocumentLabel(
  doc: Record<string, unknown>,
  collectionName: string
): string {
  const tryLocalized = (field: unknown): string => {
    if (typeof field === 'string' && field.trim()) return field.trim();
    if (isPlainObject(field)) {
      const en = typeof field.en === 'string' ? field.en.trim() : '';
      const ar = typeof field.ar === 'string' ? field.ar.trim() : '';
      return en || ar;
    }
    return '';
  };

  if (doc.firstName || doc.lastName) {
    const fn = tryLocalized(doc.firstName);
    const ln = tryLocalized(doc.lastName);
    const combined = `${fn} ${ln}`.trim();
    if (combined) return combined;
  }

  const candidates = [
    doc.title,
    doc.name,
    doc.companyName,
    doc.clientName,
    doc.filename,
    doc.slug,
    doc.pageSlug,
    doc.key,
    doc.email,
  ];

  for (const candidate of candidates) {
    const text = tryLocalized(candidate);
    if (text) return text;
  }

  return `${collectionName} (${String(doc._id || 'doc')})`;
}

function humanizeSegment(segment: string): string {
  return segment
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function formatFieldPathLabel(segments: string[]): string {
  const parts: string[] = [];
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    if (!seg) continue;

    if (/^\d+$/.test(seg)) {
      const indexLabel = `#${Number(seg) + 1}`;
      if (parts.length > 0) {
        parts[parts.length - 1] = `${parts[parts.length - 1]} ${indexLabel}`;
      } else {
        parts.push(`Item ${indexLabel}`);
      }
      continue;
    }

    if (seg === 'en' || seg === 'ar') {
      const langTag = seg === 'ar' ? '(AR)' : '(EN)';
      if (parts.length > 0) {
        parts[parts.length - 1] = `${parts[parts.length - 1]} ${langTag}`;
      } else {
        parts.push(langTag);
      }
      continue;
    }

    parts.push(humanizeSegment(seg));
  }

  return parts.length > 0 ? parts.join(' · ') : 'Content';
}

function normalizeUrlForMatch(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const queryOrHashIdx = trimmed.search(/[?#]/);
  return queryOrHashIdx >= 0 ? trimmed.slice(0, queryOrHashIdx) : trimmed;
}

function stripTrailingUrlPunctuation(url: string): string {
  return url.replace(/[.,;:!?]+$/, '');
}

interface MatchAccumulator {
  collection: string;
  documentId: string;
  label: string;
  occurrences: number;
  fieldPaths: Set<string>;
  collectionLabelEn: string;
  collectionLabelAr: string;
  editHref?: string;
}

/**
 * Single-pass batch scanner across loaded documents from content collections
 * and optional companion media thumbnail records.
 * Returns a Map keyed by each canonical target URL.
 */
export function scanDocumentsForMediaUsages(
  docsByCollection: Record<string, Record<string, unknown>[]>,
  targetUrls: string[],
  mediaThumbnailRecords: MediaThumbnailRecord[] = []
): Map<string, MediaUrlUsageSummary> {
  const result = new Map<string, MediaUrlUsageSummary>();
  const uniqueTargets: string[] = [];
  const canonicalMap = new Map<string, string>();

  for (const rawUrl of targetUrls) {
    const clean = typeof rawUrl === 'string' ? rawUrl.trim() : '';
    if (!clean || result.has(clean)) continue;
    uniqueTargets.push(clean);
    result.set(clean, { url: clean, totalUsages: 0, usages: [] });
    canonicalMap.set(clean, clean);
    const stripped = normalizeUrlForMatch(clean);
    if (stripped && !canonicalMap.has(stripped)) {
      canonicalMap.set(stripped, clean);
    }
  }

  if (uniqueTargets.length === 0) {
    return result;
  }

  // targetUrl -> `${collection}::${documentId}` -> MatchAccumulator
  const accumulators = new Map<string, Map<string, MatchAccumulator>>();

  const recordHit = (
    canonicalUrl: string,
    collectionName: string,
    doc: Record<string, unknown>,
    pathSegments: string[],
    count = 1
  ) => {
    const docId = String(doc._id || '');
    const accKey = `${collectionName}::${docId}`;
    let docMap = accumulators.get(canonicalUrl);
    if (!docMap) {
      docMap = new Map<string, MatchAccumulator>();
      accumulators.set(canonicalUrl, docMap);
    }
    let entry = docMap.get(accKey);
    if (!entry) {
      const display = getCollectionDisplayInfo(collectionName);
      entry = {
        collection: collectionName,
        documentId: docId,
        label: extractDocumentLabel(doc, collectionName),
        occurrences: 0,
        fieldPaths: new Set<string>(),
        collectionLabelEn: display.en,
        collectionLabelAr: display.ar,
        editHref: resolveDashboardEditHref(collectionName, doc),
      };
      docMap.set(accKey, entry);
    }
    entry.occurrences += count;
    if (entry.fieldPaths.size < MAX_FIELD_PATHS_PER_DOC) {
      entry.fieldPaths.add(formatFieldPathLabel(pathSegments));
    }
  };

  const inspectString = (
    value: string,
    collectionName: string,
    doc: Record<string, unknown>,
    pathSegments: string[]
  ) => {
    const trimmed = value.trim();
    if (!trimmed) return;

    const exact = canonicalMap.get(trimmed) || canonicalMap.get(normalizeUrlForMatch(trimmed));
    if (exact && !trimmed.includes(' ') && !trimmed.includes('\n')) {
      recordHit(exact, collectionName, doc, pathSegments, 1);
      return;
    }

    if (!trimmed.includes('http://') && !trimmed.includes('https://')) {
      return;
    }

    URL_REGEX.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = URL_REGEX.exec(trimmed)) !== null) {
      const candidate = stripTrailingUrlPunctuation(match[0]);
      const matchedCanonical =
        canonicalMap.get(candidate) || canonicalMap.get(normalizeUrlForMatch(candidate));
      if (matchedCanonical) {
        recordHit(matchedCanonical, collectionName, doc, pathSegments, 1);
      }
    }
  };

  const walkValue = (
    value: unknown,
    collectionName: string,
    doc: Record<string, unknown>,
    pathSegments: string[]
  ) => {
    if (typeof value === 'string') {
      inspectString(value, collectionName, doc, pathSegments);
      return;
    }

    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i += 1) {
        walkValue(value[i], collectionName, doc, [...pathSegments, String(i)]);
      }
      return;
    }

    if (isPlainObject(value)) {
      for (const [k, v] of Object.entries(value)) {
        if (SKIP_FIELDS.has(k)) continue;
        walkValue(v, collectionName, doc, [...pathSegments, k]);
      }
    }
  };

  for (const [collectionName, docs] of Object.entries(docsByCollection)) {
    if (!Array.isArray(docs)) continue;
    for (const doc of docs) {
      if (!doc || typeof doc !== 'object') continue;
      for (const [fieldKey, fieldVal] of Object.entries(doc)) {
        if (SKIP_FIELDS.has(fieldKey)) continue;
        walkValue(fieldVal, collectionName, doc, [fieldKey]);
      }
    }
  }

  for (const rec of mediaThumbnailRecords) {
    const thumb = typeof rec.thumbnailUrl === 'string' ? rec.thumbnailUrl.trim() : '';
    if (!thumb) continue;
    const matchedCanonical =
      canonicalMap.get(thumb) || canonicalMap.get(normalizeUrlForMatch(thumb));
    if (!matchedCanonical) continue;

    const ownUrl = typeof rec.url === 'string' ? rec.url.trim() : '';
    if (ownUrl && (ownUrl === matchedCanonical || normalizeUrlForMatch(ownUrl) === normalizeUrlForMatch(matchedCanonical))) {
      continue;
    }

    recordHit(
      matchedCanonical,
      COLLECTIONS.MEDIA,
      rec as unknown as Record<string, unknown>,
      ['thumbnailUrl'],
      1
    );
  }

  for (const targetUrl of uniqueTargets) {
    const docMap = accumulators.get(targetUrl);
    if (!docMap) continue;
    const usages: MediaUrlUsageItem[] = [];
    let totalUsages = 0;
    for (const acc of docMap.values()) {
      totalUsages += acc.occurrences;
      usages.push({
        collection: acc.collection,
        documentId: acc.documentId,
        label: acc.label,
        occurrences: acc.occurrences,
        collectionLabelEn: acc.collectionLabelEn,
        collectionLabelAr: acc.collectionLabelAr,
        fieldPaths: Array.from(acc.fieldPaths),
        editHref: acc.editHref,
      });
    }
    result.set(targetUrl, {
      url: targetUrl,
      totalUsages,
      usages,
    });
  }

  return result;
}
