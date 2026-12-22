import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getSessionUser } from '@/lib/auth/jwt';
import { isRoleAllowed, type UserRole } from '@/lib/auth/rbac';
import { getDb, COLLECTIONS } from '@/lib/mongodb';
import {
  mediaPreferencesPatchSchema,
  sanitizeMediaPreferences,
} from '@/lib/validation/media-preferences';

export const runtime = 'nodejs';

const ALLOWED_ROLES: UserRole[] = ['admin', 'editor', 'author', 'media buying', 'hr'];
const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };

function resolveUserFilter(user: { id: string; email: string }) {
  return ObjectId.isValid(user.id)
    ? { _id: new ObjectId(user.id) }
    : { email: user.email };
}

/**
 * GET /api/media/preferences
 * Returns persisted Media Browser preferences for the authenticated dashboard account.
 */
export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    if (!isRoleAllowed(user.role, ALLOWED_ROLES)) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const db = await getDb();
    if (!db) {
      return NextResponse.json(
        { error: 'Database unavailable' },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    const record = await db
      .collection(COLLECTIONS.USERS)
      .findOne(resolveUserFilter(user), { projection: { preferences: 1 } });

    const stored =
      record && typeof record.preferences === 'object' && record.preferences !== null
        ? (record.preferences as Record<string, unknown>).mediaBrowser
        : undefined;

    return NextResponse.json(
      {
        success: true,
        userId: user.id,
        preferences: sanitizeMediaPreferences(stored),
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('[API /api/media/preferences GET] Error:', error);
    return NextResponse.json(
      { error: 'Failed to load media preferences' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

/**
 * PUT /api/media/preferences
 * Validates and persists Media Browser preferences onto the authenticated user's account.
 */
export async function PUT(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    if (!isRoleAllowed(user.role, ALLOWED_ROLES)) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = mediaPreferencesPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid media preferences payload.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const db = await getDb();
    if (!db) {
      return NextResponse.json(
        { error: 'Database unavailable' },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    const filter = resolveUserFilter(user);
    const existingRecord = await db
      .collection(COLLECTIONS.USERS)
      .findOne(filter, { projection: { preferences: 1 } });

    if (!existingRecord) {
      return NextResponse.json(
        { error: 'User account not found' },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const existingMediaPrefs =
      typeof existingRecord.preferences === 'object' && existingRecord.preferences !== null
        ? (existingRecord.preferences as Record<string, unknown>).mediaBrowser
        : undefined;

    const current = sanitizeMediaPreferences(existingMediaPrefs);
    const merged = sanitizeMediaPreferences({
      ...current,
      ...parsed.data,
    });

    await db.collection(COLLECTIONS.USERS).updateOne(filter, {
      $set: {
        'preferences.mediaBrowser': merged,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json(
      {
        success: true,
        userId: user.id,
        preferences: merged,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('[API /api/media/preferences PUT] Error:', error);
    return NextResponse.json(
      { error: 'Failed to save media preferences' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
