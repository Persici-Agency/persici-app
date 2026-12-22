import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth/jwt';
import { isRoleAllowed, type UserRole } from '@/lib/auth/rbac';
import {
  SLOT_KEY_REGEX,
  imageDisplayUpsertSchema,
} from '@/lib/validation/image-display';
import {
  getAllImageDisplayConfigsFromDb,
  upsertImageDisplayConfigInDb,
  deleteImageDisplayConfigInDb,
} from '@/lib/image-display-server';

export const runtime = 'nodejs';

const READ_ROLES: UserRole[] = ['admin', 'editor', 'author', 'media buying', 'hr'];
const WRITE_ROLES: UserRole[] = ['admin', 'editor', 'author', 'hr'];
const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store' };

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }
    if (!isRoleAllowed(user.role, READ_ROLES)) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const configs = await getAllImageDisplayConfigsFromDb();
    return NextResponse.json(
      { success: true, configs },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error('[API /api/image-display GET] Error:', err);
    return NextResponse.json(
      { error: 'Failed to load image display settings' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }
    if (!isRoleAllowed(user.role, WRITE_ROLES)) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = imageDisplayUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid image display settings payload.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const result = await upsertImageDisplayConfigInDb(
      parsed.data,
      user.email || user.name || 'admin'
    );
    if (!result.success) {
      return NextResponse.json(
        { error: 'Database unavailable' },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        isDefault: result.isDefault,
        config: result.config,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error('[API /api/image-display PUT] Error:', err);
    return NextResponse.json(
      { error: 'Failed to save image display settings' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }
    if (!isRoleAllowed(user.role, WRITE_ROLES)) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const slotKey = (request.nextUrl.searchParams.get('slotKey') || '').trim();
    if (!SLOT_KEY_REGEX.test(slotKey)) {
      return NextResponse.json(
        { error: 'Invalid slotKey parameter' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const ok = await deleteImageDisplayConfigInDb(slotKey);
    if (!ok) {
      return NextResponse.json(
        { error: 'Database unavailable' },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json({ success: true }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    console.error('[API /api/image-display DELETE] Error:', err);
    return NextResponse.json(
      { error: 'Failed to reset image display settings' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
