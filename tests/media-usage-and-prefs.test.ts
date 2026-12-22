import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { COLLECTIONS } from '@/lib/mongodb-collections';
import { scanDocumentsForMediaUsages } from '@/lib/media/usage-helpers';
import {
  DEFAULT_MEDIA_PREFERENCES,
  mediaPreferencesPatchSchema,
  sanitizeMediaPreferences,
} from '@/lib/validation/media-preferences';

describe('Media usage batch scanner', () => {
  const HERO_URL = 'https://cdn.example.com/heroes/home-banner.webp';
  const PROJECT_URL = 'https://cdn.example.com/projects/case-study.webp';
  const THUMB_URL = 'https://cdn.example.com/videos/reel-poster.webp';
  const UNUSED_URL = 'https://cdn.example.com/general/unused-asset.webp';

  it('detects exact nested, array, HTML, and thumbnail references with metadata', () => {
    const docsByCollection: Record<string, Record<string, unknown>[]> = {
      [COLLECTIONS.PAGES]: [
        {
          _id: 'page-home',
          slug: 'home',
          title: { en: 'Home Page', ar: 'الرئيسية' },
          hero: {
            backgroundImage: HERO_URL,
          },
          sections: [
            {
              items: [{ image: HERO_URL }],
            },
          ],
        },
      ],
      [COLLECTIONS.PROJECTS]: [
        {
          _id: 'proj-1',
          title: 'Apex Campaign',
          coverImage: PROJECT_URL,
        },
      ],
      [COLLECTIONS.INSIGHTS]: [
        {
          _id: 'ins-1',
          title: { en: 'Growth Report', ar: 'تقرير النمو' },
          content: {
            en: `<p>See banner <img src="${HERO_URL}" alt="banner" /> and <img src="${PROJECT_URL}?v=2" /></p>`,
          },
        },
      ],
      [COLLECTIONS.NAVIGATION]: [
        {
          _id: 'nav-footer',
          key: 'footer',
          title: 'Main Footer',
          logoUrl: PROJECT_URL,
        },
      ],
    };

    const mediaThumbRecords = [
      {
        _id: 'media-self',
        filename: 'reel-poster.webp',
        url: THUMB_URL,
        thumbnailUrl: THUMB_URL,
      },
      {
        _id: 'media-video',
        filename: 'showreel.mp4',
        title: 'Agency Showreel',
        url: 'https://cdn.example.com/videos/showreel.mp4',
        thumbnailUrl: THUMB_URL,
      },
    ];

    const summaryMap = scanDocumentsForMediaUsages(
      docsByCollection,
      [HERO_URL, PROJECT_URL, THUMB_URL, UNUSED_URL],
      mediaThumbRecords
    );

    const hero = summaryMap.get(HERO_URL);
    assert.ok(hero);
    assert.equal(hero.totalUsages, 3);
    assert.equal(hero.usages.length, 2);

    const homeUsage = hero.usages.find((u) => u.collection === COLLECTIONS.PAGES);
    assert.ok(homeUsage);
    assert.equal(homeUsage.occurrences, 2);
    assert.equal(homeUsage.label, 'Home Page');
    assert.equal(homeUsage.collectionLabelEn, 'Website Page');
    assert.equal(homeUsage.collectionLabelAr, 'صفحة موقع');
    assert.equal(homeUsage.editHref, '/dashboard/pages/home');
    assert.ok(homeUsage.fieldPaths?.includes('Hero · Background Image'));
    assert.ok(homeUsage.fieldPaths?.includes('Sections #1 · Items #1 · Image'));

    const insightUsage = hero.usages.find((u) => u.collection === COLLECTIONS.INSIGHTS);
    assert.ok(insightUsage);
    assert.equal(insightUsage.editHref, '/dashboard/content/insights');
    assert.ok(insightUsage.fieldPaths?.includes('Content (EN)'));

    const project = summaryMap.get(PROJECT_URL);
    assert.ok(project);
    assert.equal(project.totalUsages, 3);
    const footerUsage = project.usages.find((u) => u.collection === COLLECTIONS.NAVIGATION);
    assert.ok(footerUsage);
    assert.equal(footerUsage.editHref, '/dashboard/navigation/footer');

    const thumb = summaryMap.get(THUMB_URL);
    assert.ok(thumb);
    // Must only count showreel.mp4 referencing THUMB_URL, never the asset pointing to itself
    assert.equal(thumb.totalUsages, 1);
    assert.equal(thumb.usages.length, 1);
    assert.equal(thumb.usages[0]?.collection, COLLECTIONS.MEDIA);
    assert.equal(thumb.usages[0]?.label, 'Agency Showreel');
    assert.equal(thumb.usages[0]?.editHref, '/dashboard/media');

    const unused = summaryMap.get(UNUSED_URL);
    assert.ok(unused);
    assert.equal(unused.totalUsages, 0);
    assert.deepEqual(unused.usages, []);
  });
});

describe('Media browser preferences validation', () => {
  it('accepts valid partial preference patches', () => {
    const parsed = mediaPreferencesPatchSchema.safeParse({
      pageSize: 48,
      gridCols: 5,
      viewMode: 'list',
      paginationMode: 'infinite',
      sort: 'name-asc',
      includeSubfolders: true,
      usageFilter: 'unused',
    });
    assert.equal(parsed.success, true);
  });

  it('rejects invalid preference values and unknown keys', () => {
    assert.equal(mediaPreferencesPatchSchema.safeParse({ pageSize: 46 }).success, false);
    assert.equal(mediaPreferencesPatchSchema.safeParse({ gridCols: 9 }).success, false);
    assert.equal(mediaPreferencesPatchSchema.safeParse({ viewMode: 'cards' }).success, false);
    assert.equal(mediaPreferencesPatchSchema.safeParse({ usageFilter: 'archived' }).success, false);
    assert.equal(mediaPreferencesPatchSchema.safeParse({ extraField: true }).success, false);
  });

  it('sanitizes missing or corrupted values back to safe defaults', () => {
    assert.deepEqual(sanitizeMediaPreferences(null), DEFAULT_MEDIA_PREFERENCES);
    assert.deepEqual(sanitizeMediaPreferences(undefined), DEFAULT_MEDIA_PREFERENCES);
    assert.deepEqual(
      sanitizeMediaPreferences({
        pageSize: 96,
        gridCols: 999,
        viewMode: 'list',
        sort: 'bad-sort',
        usageFilter: 'used',
        includeSubfolders: 'yes',
      }),
      {
        ...DEFAULT_MEDIA_PREFERENCES,
        pageSize: 96,
        viewMode: 'list',
        usageFilter: 'used',
      }
    );
  });
});
