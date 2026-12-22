import type { Db } from 'mongodb';
import { COLLECTIONS } from '@/lib/mongodb-collections';
import { DECLARED_INDEXES } from '@/db/indexes';
import { encryptSecret, isEncryptedSecret } from '@/lib/crypto/encryption';

export interface DbMigration {
  id: string;
  description: string;
  up(db: Db): Promise<{ summary: string }>;
}

function serializeKeySpec(keys: unknown): string {
  if (!keys || typeof keys !== 'object') return JSON.stringify(keys);
  return JSON.stringify(keys);
}

export const MIGRATIONS: DbMigration[] = [
  {
    id: '001-ensure-core-indexes',
    description: 'Create declared MongoDB indexes idempotently across core collections.',
    async up(db: Db) {
      let created = 0;
      let skipped = 0;

      for (const spec of DECLARED_INDEXES) {
        const col = db.collection(spec.collection);
        let existingIndexes: Array<{ name?: string; key?: Record<string, unknown> }> = [];
        try {
          existingIndexes = await col.indexes();
        } catch {
          existingIndexes = [];
        }

        const targetKeyJson = serializeKeySpec(spec.keys);
        const alreadyExists = existingIndexes.some(
          (idx) => idx.name === spec.options.name || serializeKeySpec(idx.key) === targetKeyJson
        );
        if (alreadyExists) {
          skipped += 1;
          continue;
        }

        await col.createIndex(spec.keys, spec.options);
        created += 1;
      }

      return {
        summary: `Ensured ${DECLARED_INDEXES.length} declared indexes (created: ${created}, skipped existing: ${skipped}).`,
      };
    },
  },
  {
    id: '002-encrypt-legacy-ai-keys',
    description: 'Encrypt any plaintext provider API keys stored in system_settings (ai_config) with AES-256-GCM.',
    async up(db: Db) {
      const settingsCol = db.collection(COLLECTIONS.SETTINGS);
      const doc = await settingsCol.findOne({ key: 'ai_config' });
      if (!doc || !doc.config || typeof doc.config !== 'object') {
        return { summary: 'No ai_config document found; nothing to encrypt.' };
      }

      const config = doc.config as { providers?: Record<string, { apiKey?: string }> };
      const providers = config.providers;
      if (!providers || typeof providers !== 'object') {
        return { summary: 'No providers map in ai_config; nothing to encrypt.' };
      }

      let encryptedCount = 0;
      const updates: Record<string, string> = {};
      for (const [providerId, providerCfg] of Object.entries(providers)) {
        const rawKey = typeof providerCfg?.apiKey === 'string' ? providerCfg.apiKey.trim() : '';
        if (rawKey && !isEncryptedSecret(rawKey)) {
          updates[`config.providers.${providerId}.apiKey`] = encryptSecret(rawKey);
          encryptedCount += 1;
        }
      }

      if (encryptedCount === 0) {
        return { summary: 'All stored AI provider API keys are already encrypted or empty.' };
      }

      await settingsCol.updateOne(
        { key: 'ai_config' },
        {
          $set: {
            ...updates,
            updatedAt: new Date(),
          },
        }
      );

      return { summary: `Encrypted ${encryptedCount} legacy plaintext AI provider key(s).` };
    },
  },
];
