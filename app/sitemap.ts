import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site-url';
import {
  solutionsOfferingsList,
  industriesOfferingsList,
  howWeDoItOfferingsList,
} from '@/app/[lang]/(site)/_shared/data';
import { getAllProjectsFromDb } from '@/lib/projects-server';
import { getAllInsightsFromDb } from '@/lib/insights-server';
import { getAllCareersFromDb } from '@/lib/careers-server';

const locales = ['en', 'ar'] as const;

const STATIC_ROUTES: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
  priority: number;
}> = [
  { path: '', changeFrequency: 'weekly', priority: 1 },
  { path: '/about', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/solutions', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/industries', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/how-we-do-it', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/client-stories', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/work', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/insights', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/careers', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/contact', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/terms', changeFrequency: 'yearly', priority: 0.3 },
];

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const routeMap = new Map<
    string,
    {
      path: string;
      changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
      priority: number;
      lastModified: Date;
    }
  >();

  const registerRoute = (
    routePath: string,
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'],
    priority: number,
    lastModified?: Date
  ) => {
    const cleanPath = routePath.startsWith('/') || routePath === '' ? routePath : `/${routePath}`;
    if (!routeMap.has(cleanPath)) {
      routeMap.set(cleanPath, {
        path: cleanPath,
        changeFrequency,
        priority,
        lastModified: lastModified && !Number.isNaN(lastModified.getTime()) ? lastModified : now,
      });
    }
  };

  for (const r of STATIC_ROUTES) {
    registerRoute(r.path, r.changeFrequency, r.priority, now);
  }

  for (const item of solutionsOfferingsList) {
    if (item?.slug) registerRoute(`/solutions/${item.slug}`, 'monthly', 0.8, now);
  }
  for (const item of industriesOfferingsList) {
    if (item?.slug) registerRoute(`/industries/${item.slug}`, 'monthly', 0.8, now);
  }
  for (const item of howWeDoItOfferingsList) {
    if (item?.slug) registerRoute(`/how-we-do-it/${item.slug}`, 'monthly', 0.7, now);
  }

  const [projectsRes, insightsRes, careersRes] = await Promise.allSettled([
    getAllProjectsFromDb(true),
    getAllInsightsFromDb(true),
    getAllCareersFromDb(true),
  ]);

  if (projectsRes.status === 'fulfilled') {
    for (const story of projectsRes.value) {
      if (!story?.slug) continue;
      registerRoute(`/client-stories/${story.slug}`, 'monthly', 0.8, now);
      registerRoute(`/work/${story.slug}`, 'monthly', 0.7, now);
    }
  }

  if (insightsRes.status === 'fulfilled') {
    for (const article of insightsRes.value) {
      if (!article?.slug) continue;
      const published = article.date ? new Date(article.date) : now;
      registerRoute(`/insights/${article.slug}`, 'monthly', 0.8, published);
    }
  }

  if (careersRes.status === 'fulfilled') {
    for (const role of careersRes.value) {
      if (!role?.slug) continue;
      registerRoute(`/careers/${role.slug}`, 'weekly', 0.6, now);
    }
  }

  const entries: MetadataRoute.Sitemap = [];
  for (const route of routeMap.values()) {
    for (const locale of locales) {
      entries.push({
        url: `${SITE_URL}/${locale}${route.path}`,
        lastModified: route.lastModified,
        changeFrequency: route.changeFrequency,
        priority: route.priority,
        alternates: {
          languages: {
            en: `${SITE_URL}/en${route.path}`,
            ar: `${SITE_URL}/ar${route.path}`,
            'x-default': `${SITE_URL}/en${route.path}`,
          },
        },
      });
    }
  }

  return entries;
}
