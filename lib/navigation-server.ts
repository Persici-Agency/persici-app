import 'server-only';
import { getDb, COLLECTIONS } from '@/lib/mongodb';
import {
  normalizeFooterNavConfig,
  normalizeHeaderNavConfig,
  type FooterNavConfig,
  type HeaderNavConfig,
} from '@/lib/navigation-utils';

export type HeaderNavData = HeaderNavConfig;

export type FooterNavData = FooterNavConfig;

export async function getHeaderNavigationFromDb(): Promise<HeaderNavData | null> {
  try {
    const db = await getDb();
    if (!db) return null;

    const doc = await db.collection(COLLECTIONS.NAVIGATION).findOne({ type: 'header' });
    if (!doc) return null;

    return normalizeHeaderNavConfig(doc);
  } catch {
    return null;
  }
}

export async function getFooterNavigationFromDb(): Promise<FooterNavData | null> {
  try {
    const db = await getDb();
    if (!db) return null;

    const doc = await db.collection(COLLECTIONS.NAVIGATION).findOne({ type: 'footer' });
    if (!doc) return null;

    return normalizeFooterNavConfig(doc);
  } catch {
    return null;
  }
}
