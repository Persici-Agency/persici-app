#!/usr/bin/env node

/**
 * Persici — Read-Only MongoDB Backup Utility
 *
 * Exports all collections, documents, and index definitions as gzip-compressed
 * Extended JSON (EJSON) into `database-backup/YYYY-MM-DD_DayName_HH-MM-SS/`
 * alongside a SHA-256 verified `backup-manifest.json`.
 *
 * Usage:
 *   node scripts/backup-db.mjs
 *   node scripts/backup-db.mjs --dry-run
 */

import { MongoClient } from 'mongodb';
import { EJSON } from 'bson';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import dns from 'node:dns';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function formatBackupFolderName(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const dayName = DAY_NAMES[date.getDay()];
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day}_${dayName}_${hours}-${minutes}-${seconds}`;
}

function sha256Hex(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function applyPublicDnsFallback() {
  try {
    const currentServers = dns.getServers();
    if (!currentServers || currentServers.length === 0 || currentServers[0] === '127.0.0.1') {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }
  } catch {
    // Ignore in restricted environments
  }
}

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

async function connectReadOnlyClient(uri) {
  const clientOptions = {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
    readPreference: 'secondaryPreferred',
  };

  const client = new MongoClient(uri, clientOptions);
  try {
    await client.connect();
    return client;
  } catch (err) {
    const errMsg = String(err);
    if (errMsg.includes('querySrv') || errMsg.includes('ECONNREFUSED')) {
      console.warn('[BACKUP] Retrying connection with public DNS (8.8.8.8, 1.1.1.1)...');
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      const fallbackClient = new MongoClient(uri, clientOptions);
      await fallbackClient.connect();
      return fallbackClient;
    }
    throw err;
  }
}

async function runBackup() {
  const isDryRun = process.argv.includes('--dry-run');
  const now = new Date();
  const folderName = formatBackupFolderName(now);
  const backupRoot = path.join(rootDir, 'database-backup');
  const backupDir = path.join(backupRoot, folderName);

  loadEnv();
  const dbName = process.env.MONGODB_DB || 'persici_db';

  if (isDryRun) {
    console.log(`[BACKUP] Dry run OK. Target folder: database-backup/${folderName}/`);
    console.log(`[BACKUP] Expected archive: database-backup/${folderName}/${dbName}.ejson.gz`);
    console.log(`[BACKUP] Expected manifest: database-backup/${folderName}/backup-manifest.json`);
    return;
  }

  applyPublicDnsFallback();
  const uri = process.env.MONGODB_URI;
  if (!uri || uri.trim() === '') {
    console.error('[BACKUP] ERROR: MONGODB_URI is not set in .env.local or .env.');
    process.exit(1);
  }

  const collectionsDir = path.join(backupDir, 'collections');
  fs.mkdirSync(collectionsDir, { recursive: true });

  console.log(`[BACKUP] Starting read-only MongoDB backup for ${dbName} (${folderName})...`);
  const client = await connectReadOnlyClient(uri);

  try {
    const db = client.db(dbName);
    const collectionInfos = await db.listCollections().toArray();
    const sortedCollections = collectionInfos
      .filter((info) => info.name && !info.name.startsWith('system.'))
      .sort((a, b) => a.name.localeCompare(b.name));

    const manifestCollections = {};
    const fullCollectionsData = {};
    let totalDocuments = 0;

    for (const info of sortedCollections) {
      const colName = info.name;
      const collection = db.collection(colName);
      const documents = await collection.find({}).toArray();
      const indexes = info.type !== 'view' ? await collection.indexes() : [];

      const ejsonBuf = Buffer.from(`${EJSON.stringify(documents, null, 2)}\n`, 'utf8');
      const gzBuf = zlib.gzipSync(ejsonBuf);
      const relFile = `collections/${colName}.ejson.gz`;
      fs.writeFileSync(path.join(backupDir, relFile), gzBuf);

      manifestCollections[colName] = {
        type: info.type || 'collection',
        documentCount: documents.length,
        indexCount: indexes.length,
        compressedBytes: gzBuf.length,
        sha256: sha256Hex(gzBuf),
        file: relFile,
      };

      fullCollectionsData[colName] = {
        type: info.type || 'collection',
        documentCount: documents.length,
        indexes,
        documents,
      };

      totalDocuments += documents.length;
      console.log(`[BACKUP] ${colName}: ${documents.length} doc(s), ${indexes.length} index(es)`);
    }

    const fullSnapshot = {
      database: dbName,
      timestamp: now.toISOString(),
      folder: folderName,
      format: 'MongoDB Extended JSON (EJSON) gzip',
      readOnly: true,
      collectionCount: sortedCollections.length,
      totalDocuments,
      collections: fullCollectionsData,
    };

    const fullGzBuf = zlib.gzipSync(Buffer.from(`${EJSON.stringify(fullSnapshot)}\n`, 'utf8'));
    const fullArchiveName = `${dbName}.ejson.gz`;
    fs.writeFileSync(path.join(backupDir, fullArchiveName), fullGzBuf);

    const manifest = {
      trigger: process.env.BACKUP_TRIGGER || 'manual',
      timestamp: now.toISOString(),
      folder: folderName,
      database: dbName,
      format: 'MongoDB Extended JSON (EJSON) gzip',
      readOnly: true,
      collectionCount: sortedCollections.length,
      totalDocuments,
      archive: {
        file: fullArchiveName,
        compressedBytes: fullGzBuf.length,
        sha256: sha256Hex(fullGzBuf),
      },
      collections: manifestCollections,
    };

    fs.writeFileSync(
      path.join(backupDir, 'backup-manifest.json'),
      `${JSON.stringify(manifest, null, 2)}\n`,
      'utf8'
    );

    console.log(
      `[BACKUP] Complete: ${sortedCollections.length} collections, ${totalDocuments} docs -> database-backup/${folderName}/`
    );
  } finally {
    await client.close();
  }
}

runBackup().catch((err) => {
  console.error('[BACKUP] FAILED:', err);
  process.exit(1);
});
