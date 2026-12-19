import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/admin/', '/settings/', '/search/', '/searches/', '/connectors/', '/auth-success'],
      },
    ],
    sitemap: 'https://www.melllo.tech/sitemap.xml',
    host: 'https://www.melllo.tech',
  };
}
