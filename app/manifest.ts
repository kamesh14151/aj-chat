import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Melllo - AI-powered Research Platform',
    short_name: 'Melllo',
    description:
      'Melllo is a free Agentic Research Platform that finds, analyzes, and cites information from the live web.',
    start_url: '/',
    display: 'standalone',
    categories: ['search', 'ai', 'productivity'],
    background_color: '#171717',
    icons: [
      {
        src: '/cropped_circle_image-3.png',
        sizes: '1024x1024',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/cropped_circle_image-3.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/cropped_circle_image-3.png',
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
