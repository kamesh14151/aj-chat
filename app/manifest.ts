import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Mello - AI-powered Research Platform',
    short_name: 'Mello',
    description:
      'Mello is a free Agentic Research Platform that finds, analyzes, and cites information from the live web.',
    start_url: '/',
    display: 'standalone',
    categories: ['search', 'ai', 'productivity'],
    background_color: '#171717',
    icons: [
      {
        src: '/mello-logo.svg',
        sizes: '1024x1024',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/mello-logo.svg',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/mello-logo.svg',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
    screenshots: [
      {
        src: '/opengraph-image.png',
        type: 'image/png',
        sizes: '1200x630',
      },
    ],
  };
}
