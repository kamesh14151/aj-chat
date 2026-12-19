import type { MetadataRoute } from 'next';

const BASE = 'https://www.melllo.tech';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pages: Array<{ path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }> = [
    { path: '/', priority: 1, changeFrequency: 'daily' },
    { path: '/about', priority: 0.9, changeFrequency: 'monthly' },
    { path: '/pricing', priority: 0.9, changeFrequency: 'weekly' },
    { path: '/lookout', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/xql', priority: 0.7, changeFrequency: 'weekly' },
    { path: '/voice', priority: 0.7, changeFrequency: 'weekly' },
    { path: '/api-platform', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/sign-in', priority: 0.6, changeFrequency: 'monthly' },
    { path: '/sign-up', priority: 0.6, changeFrequency: 'monthly' },
    { path: '/terms', priority: 0.4, changeFrequency: 'yearly' },
    { path: '/privacy-policy', priority: 0.4, changeFrequency: 'yearly' },
  ];
  return pages.map((p) => ({
    url: `${BASE}${p.path}`,
    lastModified: now,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));
}
