'use client';

import React from 'react';

interface SocialResult {
  url: string;
  title: string | null;
  excerpt: string | null;
  image: string | null;
}

interface SocialSearchOutput {
  searches?: Array<{
    query: string;
    platforms: Array<{ platform: string; results: SocialResult[] }>;
  }>;
}

const PLATFORM_LABELS: Record<string, string> = {
  instagram: 'Instagram',
  x: 'X',
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
  github: 'GitHub',
};

export function SocialSearchResults({ result }: { result: SocialSearchOutput | null }) {
  const [broken, setBroken] = React.useState<Set<string>>(new Set());
  if (!result?.searches?.length) return null;

  // Collect profile-like results first, dedupe by URL and image.
  const seenUrls = new Set<string>();
  const seenImages = new Set<string>();
  const cards: Array<SocialResult & { platform: string }> = [];
  for (const search of result.searches) {
    for (const { platform, results } of search.platforms) {
      for (const r of results) {
        if (seenUrls.has(r.url)) continue;
        seenUrls.add(r.url);
        cards.push({ ...r, platform });
      }
    }
  }
  const withImages = cards.filter((c) => {
    if (!c.image || seenImages.has(c.image)) return false;
    seenImages.add(c.image);
    return true;
  });
  const shown = [...withImages, ...cards.filter((c) => !withImages.includes(c))].slice(0, 12);
  if (!shown.length) return null;

  return (
    <div className="w-full my-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {shown.map((card) => (
          <a
            key={card.url}
            href={card.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group rounded-xl border border-border bg-card overflow-hidden hover:border-foreground/30 transition-colors"
          >
            {card.image && !broken.has(card.url) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={card.image}
                alt={card.title || PLATFORM_LABELS[card.platform] || card.platform}
                className="w-full aspect-square object-cover bg-muted"
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setBroken((prev) => new Set(prev).add(card.url))}
              />
            ) : (
              <div className="w-full aspect-square bg-muted flex items-center justify-center text-2xl font-light text-muted-foreground">
                {(card.title || '?').trim().charAt(0).toUpperCase()}
              </div>
            )}
            <div className="p-2.5">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                {PLATFORM_LABELS[card.platform] || card.platform}
              </div>
              <div className="text-xs font-medium leading-snug line-clamp-2 group-hover:underline">
                {card.title || card.url}
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
