import './globals.css';
import 'katex/dist/katex.min.css';
import 'leaflet/dist/leaflet.css';

import { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro, Baumans } from 'next/font/google';
import localFont from 'next/font/local';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { Toaster } from '@/components/ui/sonner';
import { ClientAnalytics } from '@/components/client-analytics';
import { SidebarProvider } from '@/components/ui/sidebar';
import { AuthErrorHandler } from '@/components/auth-error-handler';

import { Providers } from './providers';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.melllo.tech'),
  title: {
    default: 'Melllo - Research in speed of thought.',
    template: '%s | Melllo',
  },
  description:
    'Melllo is a free Agentic Research Platform that finds, analyzes, and cites information from the live web. Fast answers powered by AI.',
  icons: {
    icon: '/cropped_circle_image-3.png',
    shortcut: '/cropped_circle_image-3.png',
    apple: '/cropped_circle_image-3.png',
  },
  verification: {
    google: 'r4L7kP-lRjoVIqMxSby5Kk5j_473BzzI3Ok6sZLlRxY',
  },
  alternates: {
    canonical: 'https://www.melllo.tech',
  },
  openGraph: {
    type: 'website',
    url: 'https://www.melllo.tech',
    siteName: 'Melllo',
    title: 'Melllo - Research in speed of thought.',
    description:
      'Melllo is a free agentic research platform that finds, analyzes, and cites information from the live web. Fast answers powered by AI.',
    images: [{ url: '/cropped_circle_image-3.png', width: 976, height: 976, alt: 'Melllo' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Melllo - Research in speed of thought.',
    description:
      'Free agentic research platform that finds, analyzes, and cites information from the live web.',
    images: ['/cropped_circle_image-3.png'],
  },
  keywords: [
    'agentic research platform',
    'agentic research',
    'agentic search',
    'agentic search engine',
    'agentic search platform',
    'agentic search tool',
    'free ai search',
    'ai search',
    'ai research tool',
    'ai search tool',
    'perplexity ai alternative',
    'perplexity alternative',
    'chatgpt alternative',
    'ai search engine',
    'search engine',
    'Melllo',
    'Melllo.AI',
    'ai search engine',
    'Melllo',
    'Melllo AI',
    'Perplexity alternatives',
    'Perplexity AI alternatives',
    'open source ai search engine',
    'minimalistic ai search engine',
    'minimalistic ai search alternatives',
    'ai search',
    'minimal ai search',
    'minimal ai search alternatives',
    'AI Search Engine',
    'search engine',
    'AI',
    'perplexity',
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F9F9F9' },
    { media: '(prefers-color-scheme: dark)', color: '#111111' },
  ],
};

const sfPro = localFont({
  src: [
    {
      path: '../public/fonts/SF-Pro.ttf',
      weight: '100 900',
      style: 'normal',
    },
    {
      path: '../public/fonts/SF-Pro-Italic.ttf',
      weight: '100 900',
      style: 'italic',
    },
  ],
  variable: '--font-sans',
  preload: true,
  display: 'swap',
});

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin'],
  variable: '--font-be-vietnam-pro',
  preload: true,
  display: 'swap',
  weight: ['100', '200', '300', '400', '500', '600', '700', '800', '900'],
});

const baumans = Baumans({
  subsets: ['latin'],
  variable: '--font-baumans',
  preload: true,
  display: 'swap',
  weight: ['400'],
});

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${sfPro.variable} ${beVietnamPro.variable} ${baumans.variable} font-sans antialiased`}
        suppressHydrationWarning
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'WebSite',
                  name: 'Melllo',
                  url: 'https://www.melllo.tech',
                  description:
                    'Free agentic research platform that finds, analyzes, and cites information from the live web.',
                },
                {
                  '@type': 'Organization',
                  name: 'AJ STUDIOZ',
                  url: 'https://www.melllo.tech',
                  logo: 'https://www.melllo.tech/cropped_circle_image-3.png',
                  email: 'meow@melllo.ai',
                },
                {
                  '@type': 'SoftwareApplication',
                  name: 'Melllo',
                  applicationCategory: 'SearchApplication',
                  operatingSystem: 'Web',
                  url: 'https://www.melllo.tech',
                  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
                },
              ],
            }),
          }}
        />
        <NuqsAdapter>
          <Providers>
            <AuthErrorHandler />
            <SidebarProvider>
              <Toaster position="top-center" />
              {children}
            </SidebarProvider>
          </Providers>
        </NuqsAdapter>
        <ClientAnalytics />
      </body>
    </html>
  );
}
