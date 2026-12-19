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

const PROFILE_PATTERNS: Record<string, RegExp> = {
  instagram: /instagram\.com\/([^/?#]+)\/?$/,
  x: /(?:x|twitter)\.com\/([^/?#]+)\/?$/,
  linkedin: /linkedin\.com\/in\/([^/?#]+)\/?$/,
  youtube: /youtube\.com\/(@[^/?#]+|channel\/[^/?#]+|c\/[^/?#]+)\/?$/,
  github: /github\.com\/([^/?#]+)\/?$/,
};

function profileUsername(platform: string, url: string): string | null {
  const match = url.match(PROFILE_PATTERNS[platform] || /$^/);
  if (!match) return null;
  const name = match[1].replace(/^@/, '');
  if (['p', 'reel', 'reels', 'stories', 'explore', 'posts', 'feed', 'search'].includes(name)) return null;
  return name;
}

function avatarUrl(platform: string, username: string): string | null {
  if (platform === 'github') return `https://github.com/${username}.png?size=400`;
  if (platform === 'instagram') return `https://unavatar.io/instagram/${username}`;
  if (platform === 'x') return `https://unavatar.io/x/${username}`;
  if (platform === 'youtube') return `https://unavatar.io/youtube/${username}`;
  return null;
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function SocialSearchResults({ result }: { result: SocialSearchOutput | null }) {
  const [broken, setBroken] = React.useState<Set<string>>(new Set());
  if (!result?.searches?.length) return null;

  const queryTerms = result.searches.map((s) => normalize(s.query.replace(/^@/, ''))).filter((q) => q.length >= 3);
  // Distinctive context words from queries (college/company/city) boost matching cards.
  const contextWords = Array.from(
    new Set(
      result.searches
        .flatMap((s) => s.query.toLowerCase().split(/[^a-z0-9]+/))
        .filter((w) => w.length >= 4 && !['instagram', 'linkedin', 'youtube', 'github', 'profile', 'reels', 'college', 'university', 'student'].includes(w)),
    ),
  );
  const seen = new Set<string>();
  const scored: Array<{ card: SocialResult & { platform: string; username: string | null }; score: number }> = [];

  for (const search of result.searches) {
    for (const { platform, results } of search.platforms) {
      for (const r of results) {
        if (seen.has(r.url)) continue;
        seen.add(r.url);
        const username = profileUsername(platform, r.url);
        const urlNorm = normalize(r.url);
        const titleNorm = normalize(r.title || '');
        let score = 0;
        for (const term of queryTerms) {
          if (username && normalize(username) === term) score += 100;
          else if (username && normalize(username).includes(term)) score += 60;
          else if (urlNorm.includes(term)) score += 40;
          if (titleNorm.includes(term)) score += 20;
        }
        if (username) score += 15;
        const haystack = `${r.title || ''} ${r.excerpt || ''}`.toLowerCase();
        for (const word of contextWords) {
          if (haystack.includes(word)) score += 25;
        }
        // Only show cards that actually match the searched person.
        if (score >= 40) scored.push({ card: { ...r, platform, username }, score });
      }
    }
  }

  const shown = scored.sort((a, b) => b.score - a.score).slice(0, 8).map((s) => s.card);
  if (!shown.length) return null;

  return (
    <div className="w-full my-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {shown.map((card) => {
          const avatar = card.username ? avatarUrl(card.platform, card.username) : null;
          const image = avatar && !broken.has(`${card.url}:avatar`) ? avatar : card.image;
          return (
            <a
              key={card.url}
              href={card.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-xl border border-border bg-card overflow-hidden hover:border-foreground/30 transition-colors"
            >
              {image && !broken.has(card.url) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={image}
                  alt={card.title || PLATFORM_LABELS[card.platform] || card.platform}
                  className="w-full aspect-square object-cover bg-muted"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBroken((prev) => {
                      const next = new Set(prev);
                      next.add(avatar && image === avatar ? `${card.url}:avatar` : card.url);
                      return next;
                    })
                  }
                />
              ) : (
                <div className="w-full aspect-square bg-muted flex items-center justify-center text-2xl font-light text-muted-foreground">
                  {(card.title || '?').trim().charAt(0).toUpperCase()}
                </div>
              )}
              <div className="p-2.5">
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  {PLATFORM_LABELS[card.platform] || card.platform}
                  {card.username ? ` · @${card.username}` : ''}
                </div>
                <div className="text-xs font-medium leading-snug line-clamp-2 group-hover:underline">
                  {card.title || card.url}
                </div>
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}
