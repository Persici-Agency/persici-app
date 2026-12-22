import { NextRequest, NextResponse } from 'next/server';
import { getDb, COLLECTIONS } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { getSessionUser } from '@/lib/auth/jwt';
import { isRoleAllowed } from '@/lib/auth/rbac';
import { sanitizeFilenameForHeader } from '@/lib/security/upload-validation';
import fs from 'node:fs/promises';
import path from 'node:path';

export const runtime = 'nodejs';

function isAllowedR2ResumeUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const configuredBase = process.env.CLOUDFLARE_R2_PUBLIC_URL?.trim();
    if (configuredBase) {
      const allowedHost = new URL(configuredBase).hostname.toLowerCase();
      if (parsed.hostname.toLowerCase() === allowedHost) return true;
    }
    return parsed.hostname.toLowerCase().endsWith('.r2.dev');
  } catch {
    return false;
  }
}

function resolveContainedPath(baseDir: string, relativeOrFile: string): string | null {
  const safeBase = path.basename(relativeOrFile);
  if (!safeBase || safeBase === '.' || safeBase === '..') return null;
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, safeBase);
  if (!resolvedTarget.startsWith(`${resolvedBase}${path.sep}`)) return null;
  return resolvedTarget;
}

function contentTypeFromFilename(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.docx') {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  if (ext === '.doc') return 'application/msword';
  return 'application/pdf';
}

/**
 * GET /api/careers/resumes/[id]
 * Securely streams candidate CV/Resume to authenticated HR or Admin.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user || !isRoleAllowed(user.role, ['admin', 'hr'])) {
      return NextResponse.json(
        { error: 'Unauthorized. An authenticated HR session is required.' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const db = await getDb();
    if (!db) return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });

    const filter = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { id };
    const application = await db.collection(COLLECTIONS.JOB_APPLICATIONS).findOne(filter);

    if (!application || !application.resumeUrl) {
      return NextResponse.json({ error: 'Resume document not found for this applicant.' }, { status: 404 });
    }

    const resumeUrl = String(application.resumeUrl);
    const safeDownloadName = sanitizeFilenameForHeader(String(application.resumeFileName || 'resume.pdf'));

    // Private non-public local fallback directory
    if (resumeUrl.startsWith('private://resumes/')) {
      const filePart = resumeUrl.slice('private://resumes/'.length);
      const filePath = resolveContainedPath(path.join(process.cwd(), 'private-uploads', 'resumes'), filePart);
      if (!filePath) {
        return NextResponse.json({ error: 'Invalid resume path' }, { status: 400 });
      }
      try {
        const fileBuffer = await fs.readFile(filePath);
        return new NextResponse(fileBuffer, {
          headers: {
            'Content-Type': contentTypeFromFilename(safeDownloadName),
            'Content-Disposition': `attachment; filename="${safeDownloadName}"`,
            'X-Content-Type-Options': 'nosniff',
          },
        });
      } catch {
        return NextResponse.json({ error: 'File not found on private storage.' }, { status: 404 });
      }
    }

    // Backwards-compatible read of legacy local files with strict directory containment
    if (resumeUrl.startsWith('/uploads/')) {
      const filePath = resolveContainedPath(path.join(process.cwd(), 'public', 'uploads', 'resumes'), resumeUrl);
      if (!filePath) {
        return NextResponse.json({ error: 'Invalid legacy resume path' }, { status: 400 });
      }
      try {
        const fileBuffer = await fs.readFile(filePath);
        return new NextResponse(fileBuffer, {
          headers: {
            'Content-Type': contentTypeFromFilename(safeDownloadName),
            'Content-Disposition': `attachment; filename="${safeDownloadName}"`,
            'X-Content-Type-Options': 'nosniff',
          },
        });
      } catch {
        return NextResponse.json({ error: 'File not found on local storage.' }, { status: 404 });
      }
    }

    // Remote R2 URL restricted strictly to configured R2 hosts (prevents SSRF)
    if (resumeUrl.startsWith('http')) {
      if (!isAllowedR2ResumeUrl(resumeUrl)) {
        return NextResponse.json({ error: 'Disallowed remote resume host.' }, { status: 403 });
      }
      try {
        const response = await fetch(resumeUrl);
        if (!response.ok) {
          return NextResponse.json({ error: 'Remote resume unavailable.' }, { status: 502 });
        }
        const buffer = await response.arrayBuffer();
        return new NextResponse(Buffer.from(buffer), {
          headers: {
            'Content-Type': response.headers.get('content-type') || contentTypeFromFilename(safeDownloadName),
            'Content-Disposition': `attachment; filename="${safeDownloadName}"`,
            'X-Content-Type-Options': 'nosniff',
          },
        });
      } catch {
        return NextResponse.json({ error: 'Failed to stream remote resume.' }, { status: 502 });
      }
    }

    return NextResponse.json({ error: 'Invalid resume storage format' }, { status: 400 });
  } catch (error) {
    console.error('[API /api/careers/resumes/[id]] Error:', error);
    return NextResponse.json({ error: 'Failed to retrieve resume' }, { status: 500 });
  }
}
