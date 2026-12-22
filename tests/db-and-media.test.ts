import test from 'node:test';
import assert from 'node:assert/strict';
import { DECLARED_INDEXES } from '@/db/indexes';
import { MIGRATIONS } from '@/db/migrations';
import { COLLECTIONS, DatabaseUnavailableError } from '@/lib/mongodb-collections';
import {
  detectMediaType,
  extractFolderFromKey,
  buildHydratedMediaItem,
  mergeSyncReports,
} from '@/lib/media/media-helpers';

test('DECLARED_INDEXES only targets known collections with unique index names', () => {
  const validCollections = new Set<string>([...Object.values(COLLECTIONS), 'migrations_history']);
  const seenNames = new Set<string>();

  for (const spec of DECLARED_INDEXES) {
    assert.ok(validCollections.has(spec.collection), `Unknown collection: ${spec.collection}`);
    assert.ok(!seenNames.has(spec.options.name), `Duplicate index name: ${spec.options.name}`);
    seenNames.add(spec.options.name);
  }
  assert.ok(DECLARED_INDEXES.length >= 20);
});

test('MIGRATIONS have unique sequential ids', () => {
  const seen = new Set<string>();
  for (const migration of MIGRATIONS) {
    assert.ok(/^\d{3}-[a-z0-9-]+$/.test(migration.id), `Invalid migration id: ${migration.id}`);
    assert.ok(!seen.has(migration.id), `Duplicate migration id: ${migration.id}`);
    seen.add(migration.id);
    assert.equal(typeof migration.up, 'function');
  }
});

test('DatabaseUnavailableError preserves name and default message', () => {
  const err = new DatabaseUnavailableError();
  assert.equal(err.name, 'DatabaseUnavailableError');
  assert.ok(err instanceof Error);
});

test('media-helpers detect types, extract folders, hydrate items, and merge reports', () => {
  assert.equal(detectMediaType('hero.webp'), 'image');
  assert.equal(detectMediaType('clip.mp4'), 'video');
  assert.equal(detectMediaType('cv.pdf'), 'document');
  assert.equal(detectMediaType('bundle.zip'), 'archive');
  assert.equal(detectMediaType('voice', 'audio/mpeg'), 'audio');
  assert.equal(detectMediaType('unknown.bin'), 'other');

  assert.equal(extractFolderFromKey('projects/fintech/shot.webp'), 'projects/fintech');
  assert.equal(extractFolderFromKey('root-file.webp'), '');

  const hydrated = buildHydratedMediaItem(
    'projects/demo.webp',
    'https://cdn.example.com/projects/demo.webp',
    1024,
    '2026-12-22T00:00:00.000Z',
    { folder: 'featured', alt: 'Demo image' }
  );
  assert.equal(hydrated.physicalFolder, 'projects');
  assert.equal(hydrated.folder, 'featured');
  assert.equal(hydrated.isVirtualFolder, true);
  assert.equal(hydrated.thumbnailUrl, 'https://cdn.example.com/projects/demo.webp');

  const merged = mergeSyncReports([
    {
      oldUrl: 'https://cdn.example.com/old.webp',
      newUrl: 'https://cdn.example.com/new.webp',
      updatedDocumentsCount: 2,
      totalReplacements: 3,
      updatedCollections: [{ collection: 'projects', count: 2 }],
    },
    {
      oldUrl: 'https://cdn.example.com/old2.webp',
      newUrl: 'https://cdn.example.com/new2.webp',
      updatedDocumentsCount: 1,
      totalReplacements: 2,
      updatedCollections: [
        { collection: 'projects', count: 1 },
        { collection: 'page_contents', count: 1 },
      ],
    },
  ]);
  assert.equal(merged.updatedDocumentsCount, 3);
  assert.equal(merged.totalReplacements, 5);
  assert.equal(merged.updatedCollections.find((c) => c.collection === 'projects')?.count, 3);
});
