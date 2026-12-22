#!/usr/bin/env node

import { MongoClient } from 'mongodb';
import fs from 'node:fs';
import path from 'node:path';
import dns from 'node:dns';
import { fileURLToPath } from 'node:url';
import { DECLARED_INDEXES } from '@/db/indexes';
import { MIGRATIONS } from '@/db/migrations';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function loadEnv() {
  for (const file of ['.env.local', '.env']) {
    const envPath = path.join(rootDir, file);
    if (!fs.existsSync(envPath)) continue;
    const content = fs.readFileSync(envPath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      if (key && !process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

async function connectClient(uri: string): Promise<MongoClient> {
  const options = { maxPoolSize: 5, serverSelectionTimeoutMS: 10000 };
  const client = new MongoClient(uri, options);
  try {
    await client.connect();
    return client;
  } catch (err) {
    const msg = String(err);
    if (msg.includes('querySrv') || msg.includes('ECONNREFUSED')) {
      console.warn('[MIGRATE] Retrying connection with public DNS (8.8.8.8, 1.1.1.1)...');
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      const fallback = new MongoClient(uri, options);
      await fallback.connect();
      return fallback;
    }
    throw err;
  }
}

async function main() {
  loadEnv();
  const isDryRun = process.argv.includes('--dry-run');
  const isVerify = process.argv.includes('--verify');

  if (isDryRun) {
    console.log(`[MIGRATE] Dry run: ${MIGRATIONS.length} migration(s), ${DECLARED_INDEXES.length} declared index(es).`);
    for (const m of MIGRATIONS) {
      console.log(`  - ${m.id}: ${m.description}`);
    }
    return;
  }

  const uri = process.env.MONGODB_URI?.trim();
  const dbName = process.env.MONGODB_DB?.trim() || 'persici_db';
  if (!uri) {
    console.error('[MIGRATE] ERROR: MONGODB_URI is not set.');
    process.exit(1);
  }

  const client = await connectClient(uri);
  try {
    const db = client.db(dbName);
    const historyCol = db.collection('migrations_history');
    const appliedDocs = await historyCol.find({}).toArray();
    const appliedIds = new Set(appliedDocs.map((d) => String(d.id)));

    if (isVerify) {
      const pending = MIGRATIONS.filter((m) => !appliedIds.has(m.id));
      const missingIndexes: string[] = [];

      for (const spec of DECLARED_INDEXES) {
        let existing: Array<{ name?: string; key?: Record<string, unknown> }> = [];
        try {
          existing = await db.collection(spec.collection).indexes();
        } catch {
          existing = [];
        }
        const keyJson = JSON.stringify(spec.keys);
        const found = existing.some(
          (idx) => idx.name === spec.options.name || JSON.stringify(idx.key) === keyJson
        );
        if (!found) {
          missingIndexes.push(`${spec.collection}.${spec.options.name}`);
        }
      }

      if (pending.length === 0 && missingIndexes.length === 0) {
        console.log(`[VERIFY] OK: All ${MIGRATIONS.length} migrations applied and ${DECLARED_INDEXES.length} indexes verified.`);
        return;
      }

      if (pending.length > 0) {
        console.error(`[VERIFY] DRIFT: Pending migrations: ${pending.map((p) => p.id).join(', ')}`);
      }
      if (missingIndexes.length > 0) {
        console.error(`[VERIFY] DRIFT: Missing indexes: ${missingIndexes.join(', ')}`);
      }
      process.exitCode = 1;
      return;
    }

    let appliedNow = 0;
    for (const migration of MIGRATIONS) {
      if (appliedIds.has(migration.id)) {
        console.log(`[MIGRATE] SKIP ${migration.id} (already applied)`);
        continue;
      }
      console.log(`[MIGRATE] APPLY ${migration.id} — ${migration.description}`);
      const result = await migration.up(db);
      await historyCol.updateOne(
        { id: migration.id },
        {
          $setOnInsert: {
            id: migration.id,
            description: migration.description,
            summary: result.summary,
            appliedAt: new Date(),
          },
        },
        { upsert: true }
      );
      console.log(`[MIGRATE] DONE ${migration.id}: ${result.summary}`);
      appliedNow += 1;
    }

    console.log(`[MIGRATE] Completed. Applied ${appliedNow} migration(s).`);
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error('[MIGRATE] FAILED:', err);
  process.exit(1);
});
