import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getDb, COLLECTIONS } from '@/lib/mongodb';
import { getSessionUser } from '@/lib/auth/jwt';
import { isRoleAllowed } from '@/lib/auth/rbac';
import { revalidatePageContent } from '@/lib/revalidate';
import {
  normalizeFooterNavConfig,
  normalizeHeaderNavConfig,
} from '@/lib/navigation-utils';

export const runtime = 'nodejs';

/**
 * GET /api/navigation
 * Returns normalized Header and Footer configurations from MongoDB or default fallbacks.
 */
export async function GET() {
  try {
    const db = await getDb();
    if (!db) {
      return NextResponse.json(
        {
          success: true,
          header: normalizeHeaderNavConfig(null),
          footer: normalizeFooterNavConfig(null),
        },
        {
          headers: { 'Cache-Control': 'no-store' },
        }
      );
    }

    const [headerDoc, footerDoc] = await Promise.all([
      db.collection(COLLECTIONS.NAVIGATION).findOne({ type: 'header' }),
      db.collection(COLLECTIONS.NAVIGATION).findOne({ type: 'footer' }),
    ]);

    return NextResponse.json(
      {
        success: true,
        header: normalizeHeaderNavConfig(headerDoc),
        footer: normalizeFooterNavConfig(footerDoc),
      },
      {
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  } catch (error) {
    console.error('[API /api/navigation GET] Error:', error);
    return NextResponse.json({ error: 'Failed to retrieve navigation configuration' }, { status: 500 });
  }
}

/**
 * PUT /api/navigation
 * Updates Header or Footer navigation menus.
 * PROTECTED: Requires 'admin' or 'editor' role.
 */
export async function PUT(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || !isRoleAllowed(user.role, ['admin', 'editor'])) {
      return NextResponse.json({ error: 'Unauthorized. Admins or Editors required.' }, { status: 403 });
    }

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body.type !== 'string' || !['header', 'footer'].includes(body.type)) {
      return NextResponse.json({ error: 'Invalid navigation payload. Type must be header or footer.' }, { status: 400 });
    }

    const db = await getDb();
    if (!db) return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });

    const { type, ...rawPayload } = body;
    const normalizedPayload =
      type === 'header'
        ? normalizeHeaderNavConfig(rawPayload)
        : normalizeFooterNavConfig(rawPayload);

    await db.collection(COLLECTIONS.NAVIGATION).updateOne(
      { type },
      {
        $set: {
          ...normalizedPayload,
          type,
          updatedBy: user.email,
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );

    // Revalidate all pages & layouts to refresh navigation immediately
    revalidatePageContent();
    try {
      revalidatePath('/', 'layout');
      revalidatePath('/en', 'layout');
      revalidatePath('/ar', 'layout');
    } catch {
      // Ignore outside Next request context
    }

    return NextResponse.json({
      success: true,
      message: `${type === 'header' ? 'Header' : 'Footer'} navigation updated successfully.`,
      ...(type === 'header'
        ? { header: normalizedPayload }
        : { footer: normalizedPayload }),
    });
  } catch (error) {
    console.error('[API /api/navigation PUT] Error:', error);
    return NextResponse.json({ error: 'Failed to update navigation' }, { status: 500 });
  }
}
