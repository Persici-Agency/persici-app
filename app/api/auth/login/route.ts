import { NextRequest, NextResponse } from 'next/server';
import { getDb, COLLECTIONS } from '@/lib/mongodb';
import { verifyPassword } from '@/lib/auth/password';
import {
  signSessionToken,
  signGateToken,
  SESSION_COOKIE_NAME,
  GATE_COOKIE_NAME,
} from '@/lib/auth/jwt';
import type { UserRole } from '@/lib/auth/rbac';
import { checkRateLimit, resetRateLimit, getClientIp } from '@/lib/security/rate-limit';

export const runtime = 'nodejs';

const MAX_ATTEMPTS = 5;
const LOCKOUT_WINDOW = 15 * 60 * 1000; // 15 minutes

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rateCheck = checkRateLimit('auth-login', ip, {
      limit: MAX_ATTEMPTS,
      windowMs: LOCKOUT_WINDOW,
    });
    if (!rateCheck.allowed) {
      const waitMinutes = Math.max(1, Math.ceil(rateCheck.retryAfterSeconds / 60));
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Please try again in ${waitMinutes} minutes.`,
        },
        { status: 429, headers: { 'Retry-After': String(rateCheck.retryAfterSeconds) } }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || !body.email || !body.password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const email = String(body.email).trim().toLowerCase();
    const password = String(body.password);

    const db = await getDb();
    if (!db) {
      return NextResponse.json(
        { error: 'Database connection is temporarily unavailable. Please try again shortly.' },
        { status: 503 }
      );
    }

    const user = await db.collection(COLLECTIONS.USERS).findOne({ email });
    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    if (user.status === 'suspended') {
      return NextResponse.json(
        { error: 'This account has been deactivated. Please contact an administrator.' },
        { status: 403 }
      );
    }

    const isMatch = await verifyPassword(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    // Login successful — reset rate limiter
    resetRateLimit('auth-login', ip);

    // Update lastLogin in MongoDB
    await db.collection(COLLECTIONS.USERS).updateOne(
      { _id: user._id },
      { $set: { lastLogin: new Date() } }
    );

    const role = (user.role as UserRole) || 'editor';
    const token = await signSessionToken({
      userId: user._id.toString(),
      email: user.email,
      name: user.name || 'Team Member',
      role,
      avatar: user.avatar || '',
    });
    const gateToken = await signGateToken();

    const isProd = process.env.NODE_ENV === 'production';
    const response = NextResponse.json({
      success: true,
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role,
        avatar: user.avatar,
      },
    });

    // Set secure HTTP-only cookie
    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    // Sync ephemeral gate cookie alongside session cookie so dashboard links work across tabs/sessions
    response.cookies.set({
      name: GATE_COOKIE_NAME,
      value: gateToken,
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('[API /api/auth/login] Error:', error);
    return NextResponse.json(
      { error: 'Authentication failed due to an internal server error.' },
      { status: 500 }
    );
  }
}
