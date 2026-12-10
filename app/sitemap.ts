import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site-url';

const locales = ['en', 'ar'];

const staticRoutes = [
  '',
  '/about',
  '/solutions',
  '/industries',
  '/how-we-do-it',
  '/client-stories',
  '/work',
  '/insights',
  '/careers',
  '/contact',
];

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of locales) {
    for (const route of staticRoutes) {
      entries.push({
        url: `${SITE_URL}/${locale}${route}`,
        changeFrequency: route === '' ? 'weekly' : 'monthly',
        priority: route === '' ? 1 : 0.8,
        alternates: {
          languages: {
            en: `${SITE_URL}/en${route}`,
            ar: `${SITE_URL}/ar${route}`,
          },
        },
      });
    }
  }

  return entries;
}
