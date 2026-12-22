import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import Negotiator from 'negotiator';
import { match } from '@formatjs/intl-localematcher';
import { jwtVerify, SignJWT } from 'jose';
import type { MaintenanceConfig } from '@/lib/maintenance-types';
import { getJwtSecret, getDashboardPasskey, constantTimeEqual } from '@/lib/security/env';

const locales = ['en', 'ar'];
const defaultLocale = 'en';

const SINGLE_SEGMENT_PUBLIC_ROUTES = new Set([
  '/',
  '/about',
  '/contact',
  '/privacy',
  '/privacy-policy',
  '/terms',
  '/terms-of-service',
  '/maintenance',
]);

const SECTION_WITH_SLUG_ROUTES = new Set([
  'solutions',
  'industries',
  'how-we-do-it',
  'client-stories',
  'insights',
  'careers',
  'work',
]);

function isValidPublicRoute(pathWithoutLocale: string): boolean {
  if (SINGLE_SEGMENT_PUBLIC_ROUTES.has(pathWithoutLocale)) {
    return true;
  }

  const segments = pathWithoutLocale.split('/').filter(Boolean);
  if (segments.length >= 1 && segments.length <= 2) {
    return SECTION_WITH_SLUG_ROUTES.has(segments[0]);
  }

  return false;
}

interface GlobalProxyMaintenanceState {
  __persiciMaintenanceCache?: {
    config: MaintenanceConfig | null;
    fetchedAt: number;
    failedAt?: number;
  };
}

declare const globalThis: GlobalProxyMaintenanceState & typeof global;

const PROXY_MAINT_TTL_MS = 5000;
const PROXY_MAINT_FAILURE_BACKOFF_MS = 15000;

async function getActiveMaintenanceConfig(
  request: NextRequest
): Promise<MaintenanceConfig | null> {
  const now = Date.now();
  const cached = globalThis.__persiciMaintenanceCache;
  if (cached && now - cached.fetchedAt < PROXY_MAINT_TTL_MS) {
    return cached.config;
  }
  if (cached?.failedAt && now - cached.failedAt < PROXY_MAINT_FAILURE_BACKOFF_MS) {
    return cached.config;
  }

  try {
    const apiUrl = new URL('/api/maintenance', request.nextUrl.origin);
    const res = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });

    if (res.ok) {
      const data = await res.json();
      if (data?.config) {
        globalThis.__persiciMaintenanceCache = {
          config: data.config as MaintenanceConfig,
          fetchedAt: Date.now(),
        };
        return data.config as MaintenanceConfig;
      }
    }
    globalThis.__persiciMaintenanceCache = {
      config: cached?.config ?? null,
      fetchedAt: cached?.fetchedAt ?? 0,
      failedAt: Date.now(),
    };
  } catch {
    globalThis.__persiciMaintenanceCache = {
      config: cached?.config ?? null,
      fetchedAt: cached?.fetchedAt ?? 0,
      failedAt: Date.now(),
    };
  }

  return cached?.config || null;
}

const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || 'persici_session';
const GATE_COOKIE_NAME = process.env.GATE_COOKIE_NAME || 'persici_dashboard_gate';

function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(getJwtSecret());
}

function getLocale(request: NextRequest): string {
  const negotiatorHeaders: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    negotiatorHeaders[key] = value;
  });

  const languages = new Negotiator({ headers: negotiatorHeaders }).languages(
    locales
  );

  return match(languages, locales, defaultLocale);
}

async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload;
  } catch {
    return null;
  }
}

async function signGateToken(): Promise<string> {
  return new SignJWT({ gate: 'granted' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('12h')
    .sign(getSecretKey());
}

async function verifyGateToken(token: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload.gate === 'granted';
  } catch {
    return false;
  }
}



export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Bypass static assets and videos
  if (
    pathname.startsWith('/Videos') ||
    pathname.startsWith('/videos') ||
    pathname.startsWith('/images') ||
    pathname.startsWith('/fonts') ||
    pathname.startsWith('/icons') ||
    pathname.match(/\.(png|jpg|jpeg|gif|svg|webp|ico|mp4|webm|ogg|css|js|woff|woff2|ttf)$/i)
  ) {
    return;
  }

  // 2. Protect internal dashboard API routes from unauthorized external scanners
  if (pathname.startsWith('/api/dashboard') || pathname.startsWith('/api/users')) {
    const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const sessionUser = sessionToken ? await verifyToken(sessionToken) : null;
    if (!sessionUser) {
      return new NextResponse(null, { status: 404 });
    }
  }

  // Extract locale from pathname if present
  const segments = pathname.split('/').filter(Boolean);
  const pathLocale = segments[0] && locales.includes(segments[0]) ? segments[0] : null;
  const pathWithoutLocale = pathLocale ? '/' + segments.slice(1).join('/') : pathname;

  // 3. Dashboard Stealth Fortress & Passkey Gatekeeper
  const isDashboardRoute = pathWithoutLocale === '/dashboard' || pathWithoutLocale.startsWith('/dashboard/');
  const isLoginPage = pathWithoutLocale === '/dashboard/login';

  if (isDashboardRoute) {
    const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const sessionUser = sessionToken ? await verifyToken(sessionToken) : null;

    const gateCookie = request.cookies.get(GATE_COOKIE_NAME)?.value;
    const isGateCookieValid = gateCookie ? await verifyGateToken(gateCookie) : false;

    // Check for passkey parameter in query string (?passkey=... or ?key=...)
    const passkeyParam = (
      request.nextUrl.searchParams.get('passkey') ||
      request.nextUrl.searchParams.get('key')
    )?.trim();
    let isPasskeyParamValid = false;
    if (passkeyParam) {
      try {
        const expectedPasskey = getDashboardPasskey();
        isPasskeyParamValid = await constantTimeEqual(passkeyParam, expectedPasskey);
      } catch {
        isPasskeyParamValid = false;
      }
    }

    const currentLocale = pathLocale || getLocale(request);
    const isProd = process.env.NODE_ENV === 'production';

    // Helper to attach ephemeral session-only cookie (no maxAge -> destroyed on tab/browser close)
    const attachSessionGateCookie = (res: NextResponse, token: string) => {
      res.cookies.set({
        name: GATE_COOKIE_NAME,
        value: token,
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
        path: '/',
      });
    };

    // =========================================================================
    // CASE 1: Valid passkey provided in URL — exchange for httpOnly gate cookie
    // and immediately strip ?passkey= / ?key= from the browser address bar.
    // =========================================================================
    if (isPasskeyParamValid) {
      const gateToken = await signGateToken();
      const targetUrl = request.nextUrl.clone();
      targetUrl.searchParams.delete('passkey');
      targetUrl.searchParams.delete('key');

      if (sessionUser) {
        targetUrl.pathname = isLoginPage
          ? `/${currentLocale}/dashboard`
          : `/${currentLocale}${pathWithoutLocale}`;
      } else {
        targetUrl.pathname = `/${currentLocale}/dashboard/login`;
        if (!isLoginPage && pathWithoutLocale !== '/dashboard') {
          targetUrl.searchParams.set('from', `/${currentLocale}${pathWithoutLocale}`);
        }
      }

      const response = NextResponse.redirect(targetUrl);
      attachSessionGateCookie(response, gateToken);
      return response;
    }

    // =========================================================================
    // CASE 2: No passkey in the query parameter
    // =========================================================================
    if (sessionUser) {
      const gateToken = isGateCookieValid ? null : await signGateToken();

      if (isLoginPage) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = `/${currentLocale}/dashboard`;
        redirectUrl.searchParams.delete('passkey');
        redirectUrl.searchParams.delete('key');
        const response = NextResponse.redirect(redirectUrl);
        if (gateToken) attachSessionGateCookie(response, gateToken);
        return response;
      }

      if (!pathLocale) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = `/${currentLocale}${pathWithoutLocale}`;
        redirectUrl.searchParams.delete('passkey');
        redirectUrl.searchParams.delete('key');
        const response = NextResponse.redirect(redirectUrl);
        if (gateToken) attachSessionGateCookie(response, gateToken);
        return response;
      }

      const response = NextResponse.next();
      if (gateToken) attachSessionGateCookie(response, gateToken);
      return response;
    }

    if (isGateCookieValid) {
      if (isLoginPage) {
        if (!pathLocale) {
          const loginUrl = request.nextUrl.clone();
          loginUrl.pathname = `/${currentLocale}/dashboard/login`;
          loginUrl.searchParams.delete('passkey');
          loginUrl.searchParams.delete('key');
          return NextResponse.redirect(loginUrl);
        }
        return NextResponse.next();
      }

      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = `/${currentLocale}/dashboard/login`;
      loginUrl.searchParams.delete('passkey');
      loginUrl.searchParams.delete('key');
      if (pathWithoutLocale !== '/dashboard') {
        loginUrl.searchParams.set('from', `/${currentLocale}${pathWithoutLocale}`);
      }
      return NextResponse.redirect(loginUrl);
    }

    // External or direct visit without valid passkey or gate cookie stays hidden.
    // Rewrite to /${currentLocale}/404 with status 404
    const notFoundUrl = request.nextUrl.clone();
    notFoundUrl.pathname = `/${currentLocale}/404`;
    return NextResponse.rewrite(notFoundUrl, { status: 404 });
  }

  // 4. Bypass API routes from locale redirection
  if (pathname.startsWith('/api')) {
    return;
  }

  // 4.5. Site Maintenance Mode & Global Domain Redirect Interceptor
  const maintConfig = await getActiveMaintenanceConfig(request);
  if (maintConfig && maintConfig.enabled) {
    const currentLocale = pathLocale || getLocale(request);

    // MODE B: Direct URL / Domain Redirect
    if (maintConfig.mode === 'redirect' && maintConfig.redirectUrl) {
      try {
        const targetBase = new URL(maintConfig.redirectUrl);
        let destinationUrl = targetBase;

        if (maintConfig.preservePath) {
          const basePath = targetBase.pathname.replace(/\/$/, '');
          const incomingPath = request.nextUrl.pathname.startsWith('/')
            ? request.nextUrl.pathname
            : `/${request.nextUrl.pathname}`;
          destinationUrl = new URL(
            `${basePath}${incomingPath}${request.nextUrl.search}`,
            targetBase.origin
          );
        }

        // Guard against self-redirect loop if target points to the exact same origin + path
        const isSelfRedirect =
          destinationUrl.origin === request.nextUrl.origin &&
          destinationUrl.pathname === request.nextUrl.pathname;

        if (!isSelfRedirect) {
          const statusCode = maintConfig.redirectStatusCode === 308 ? 308 : 307;
          return NextResponse.redirect(destinationUrl, { status: statusCode });
        }
      } catch {
        // If redirect URL is malformed, fall back gracefully to the Maintenance Page
      }
    }

    // MODE A: Default Maintenance Mode Page (renders on any route across the site)
    if (pathname === `/${currentLocale}/maintenance`) {
      return NextResponse.next();
    }

    const maintUrl = request.nextUrl.clone();
    maintUrl.pathname = `/${currentLocale}/maintenance`;
    return NextResponse.rewrite(maintUrl);
  }

  // 4.75. Enforce true HTTP 404 status for /404, /[lang]/404, and unknown public routes
  if (
    pathWithoutLocale === '/404' ||
    pathWithoutLocale.startsWith('/404/') ||
    !isValidPublicRoute(pathWithoutLocale)
  ) {
    const currentLocale = pathLocale || getLocale(request);
    const notFoundUrl = request.nextUrl.clone();
    notFoundUrl.pathname = `/${currentLocale}/404`;
    return NextResponse.rewrite(notFoundUrl, { status: 404 });
  }

  // 5. Internationalization locale redirect
  const pathnameHasLocale = locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  if (pathnameHasLocale) return;

  // Redirect to localized path
  const locale = getLocale(request);
  request.nextUrl.pathname = `/${locale}${pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|favicon-16x16.png|favicon-32x32.png|persici-.*|sitemap.xml|robots.txt|images/.*|Videos/.*|videos/.*|.*\\.(?:mp4|webm|ogg)).*)',
  ],
};
