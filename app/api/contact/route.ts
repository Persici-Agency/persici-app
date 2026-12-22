import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { saveContactSubmission } from '@shared/services/db.service';
import { getDb, COLLECTIONS } from '@/lib/mongodb';
import { sendContactFormNotification } from '@/lib/email';
import { getSessionUser } from '@/lib/auth/jwt';
import { isRoleAllowed } from '@/lib/auth/rbac';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { contactLeadSchema } from '@/lib/validation/leads';
import type { ContactFormData, LeadAttributionInfo } from '@shared/types';

export const runtime = 'nodejs';

function sanitizeAttribution(raw: unknown): LeadAttributionInfo | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const clean: LeadAttributionInfo = {};
  const keys: (keyof LeadAttributionInfo)[] = [
    'utmSource',
    'utmMedium',
    'utmCampaign',
    'utmTerm',
    'utmContent',
    'gclid',
    'fbclid',
    'ttclid',
    'liFatId',
    'twclid',
    'sccid',
    'referrer',
    'landingPage',
  ];
  for (const k of keys) {
    if (typeof obj[k] === 'string' && obj[k].trim()) {
      clean[k] = obj[k].trim().slice(0, 250);
    }
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

/**
 * GET /api/contact
 * Retrieves contact submissions for the back-office dashboard.
 * PROTECTED: Requires 'admin' or 'media buying' role.
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || !isRoleAllowed(user.role, ['admin', 'media buying'])) {
      return NextResponse.json(
        { error: 'Unauthorized. An authenticated administrative session is required.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '100', 10), 500);

    const db = await getDb();
    if (!db) {
      return NextResponse.json({
        success: true,
        count: 0,
        submissions: [],
        note: 'MongoDB not connected.',
      });
    }

    const items = await db
      .collection(COLLECTIONS.CONTACT_SUBMISSIONS)
      .find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();

    return NextResponse.json({
      success: true,
      count: items.length,
      submissions: items.map((doc) => {
        const { _id, ...rest } = doc;
        return {
          ...rest,
          id: _id.toString(),
          name: String(rest.name || 'Prospect'),
          email: String(rest.email || ''),
          phone: String(rest.phone || ''),
          company: String(rest.company || ''),
          country: String(rest.country || ''),
          jobTitle: String(rest.jobTitle || ''),
          reason: String(rest.reason || rest.service || rest.subject || 'General Inquiry'),
          subject: String(rest.subject || rest.reason || 'General Inquiry'),
          message: String(rest.message || ''),
          status: String(rest.status || 'unread'),
          notes: String(rest.notes || rest.adminNotes || ''),
          attribution: rest.attribution || undefined,
        };
      }),
    });
  } catch (error) {
    console.error('[API /api/contact GET] Error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve contact submissions' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/contact
 * Handles contact form submissions with server-side validation, rate limiting, and UTM attribution.
 */
export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit('contact-submit', ip, { limit: 6, windowMs: 10 * 60 * 1000 });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a few minutes before submitting again.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = contactLeadSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Invalid contact inquiry payload.';
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }
    const body = parsed.data;

    // Fail-closed server-side reCAPTCHA verification when secret is configured
    const recaptchaSecret = process.env.RECAPTCHA_SECRET_KEY;
    if (recaptchaSecret) {
      const recaptchaToken = (body.recaptchaToken || '').trim();
      if (!recaptchaToken) {
        return NextResponse.json(
          { error: 'reCAPTCHA verification is required.' },
          { status: 400 }
        );
      }
      try {
        const verifyBody = new URLSearchParams({
          secret: recaptchaSecret,
          response: recaptchaToken,
        });
        const verifyRes = await fetch('https://www.google.com/recaptcha/api/siteverify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: verifyBody.toString(),
        });
        if (!verifyRes.ok) {
          return NextResponse.json(
            { error: 'Unable to verify reCAPTCHA right now. Please try again.' },
            { status: 503 }
          );
        }
        const verifyData = await verifyRes.json();
        if (!verifyData.success) {
          return NextResponse.json(
            { error: 'reCAPTCHA verification failed. Please try again.' },
            { status: 400 }
          );
        }
      } catch (recaptchaErr) {
        console.warn('[API /api/contact] reCAPTCHA verify warning:', recaptchaErr);
        return NextResponse.json(
          { error: 'Unable to verify reCAPTCHA right now. Please try again.' },
          { status: 503 }
        );
      }
    }

    const contactData: ContactFormData = {
      name: body.name,
      email: body.email.toLowerCase(),
      message: body.message,
      phone: body.phone,
      subject: body.subject || 'General Inquiry',
      company: body.company,
      country: body.country,
      jobTitle: body.jobTitle,
      reason: body.reason,
      attribution: sanitizeAttribution(body.attribution),
    };

    const result = await saveContactSubmission(contactData);

    try {
      await sendContactFormNotification(contactData);
    } catch (emailErr) {
      console.error('[API /api/contact POST] Email notification dispatch failed:', emailErr);
    }

    return NextResponse.json(
      {
        success: result.success,
        message: 'Thank you! Your inquiry has been received.',
        submissionId: result.id,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[API /api/contact POST] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error while processing your inquiry.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/contact
 * Updates status or internal media-buying notes on a contact submission.
 * PROTECTED: Requires 'admin' or 'media buying' role.
 */
export async function PUT(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || !isRoleAllowed(user.role, ['admin', 'media buying'])) {
      return NextResponse.json(
        { error: 'Unauthorized. Admin or Media Buying role is required.' },
        { status: 403 }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      id?: string;
      status?: string;
      notes?: string;
    } | null;

    if (!body || !body.id) {
      return NextResponse.json(
        { error: 'Submission ID is required.' },
        { status: 400 }
      );
    }

    const db = await getDb();
    if (!db) {
      return NextResponse.json(
        { error: 'Database not connected.' },
        { status: 503 }
      );
    }

    const updateFields: Record<string, unknown> = {
      updatedAt: new Date(),
    };
    if (typeof body.status === 'string') {
      updateFields.status = body.status.trim();
    }
    if (typeof body.notes === 'string') {
      updateFields.notes = body.notes.trim().slice(0, 5000);
    }

    const filter = ObjectId.isValid(body.id)
      ? { _id: new ObjectId(body.id) }
      : ({ _id: body.id } as unknown as Record<string, unknown>);

    await db
      .collection(COLLECTIONS.CONTACT_SUBMISSIONS)
      .updateOne(filter, { $set: updateFields });

    return NextResponse.json({
      success: true,
      id: body.id,
      ...updateFields,
    });
  } catch (error) {
    console.error('[API /api/contact PUT] Error:', error);
    return NextResponse.json(
      { error: 'Failed to update contact inquiry.' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/contact?id=<id>
 * Removes a contact submission by ID.
 * PROTECTED: Requires 'admin' or 'media buying' role.
 */
export async function DELETE(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || !isRoleAllowed(user.role, ['admin', 'media buying'])) {
      return NextResponse.json(
        { error: 'Unauthorized. Admin or Media Buying role is required.' },
        { status: 403 }
      );
    }

    const id = request.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json(
        { error: 'Submission ID (?id=...) is required.' },
        { status: 400 }
      );
    }

    const db = await getDb();
    if (!db) {
      return NextResponse.json(
        { error: 'Database not connected.' },
        { status: 503 }
      );
    }

    const filter = ObjectId.isValid(id)
      ? { _id: new ObjectId(id) }
      : ({ _id: id } as unknown as Record<string, unknown>);

    await db.collection(COLLECTIONS.CONTACT_SUBMISSIONS).deleteOne(filter);

    return NextResponse.json({
      success: true,
      deletedId: id,
    });
  } catch (error) {
    console.error('[API /api/contact DELETE] Error:', error);
    return NextResponse.json(
      { error: 'Failed to delete contact inquiry.' },
      { status: 500 }
    );
  }
}
