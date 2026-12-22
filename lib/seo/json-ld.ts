import { SITE_URL } from '@/lib/site-url';
import type { Locale } from '@/app/[lang]/_lib/i18n';

/**
 * Serializes JSON-LD safely for inline <script type="application/ld+json"> tags,
 * escaping characters that could prematurely close the script element.
 */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

export function buildOrganizationJsonLd(locale: Locale): Record<string, unknown> {
  const isAr = locale === 'ar';
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: isAr ? 'بيرسيشي' : 'Persici',
    alternateName: isAr ? 'Persici' : 'بيرسيشي',
    url: SITE_URL,
    logo: `${SITE_URL}/icon.png`,
    description: isAr
      ? 'بيرسيشي هو استوديو بوتيك متخصص في الذكاء الاصطناعي والتحول الرقمي.'
      : 'Persici is a boutique studio specialized in AI and digital transformation.',
  };
}

export function buildWebSiteJsonLd(locale: Locale): Record<string, unknown> {
  const isAr = locale === 'ar';
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: isAr ? 'بيرسيشي' : 'Persici',
    url: `${SITE_URL}/${locale}`,
    inLanguage: locale,
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; url: string }>
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
