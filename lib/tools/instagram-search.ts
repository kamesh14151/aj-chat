import { tool, UIMessageStreamWriter } from 'ai';
import { z } from 'zod';
import Exa from 'exa-js';
import { serverEnv } from '@/env/server';
import { ChatMessage } from '@/lib/types';

const exa = new Exa(serverEnv.EXA_API_KEY);

const PLATFORMS = [
  { name: 'instagram', domains: ['instagram.com'] },
  { name: 'x', domains: ['x.com', 'twitter.com'] },
  { name: 'linkedin', domains: ['linkedin.com'] },
  { name: 'youtube', domains: ['youtube.com'] },
  { name: 'github', domains: ['github.com'] },
] as const;


const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Exa allows 10 requests/second; cap concurrency and retry once on 429.
let activeRequests = 0;
const waiters: Array<() => void> = [];
async function withExaSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (activeRequests >= 5) {
    await new Promise<void>((resolve) => waiters.push(resolve));
  }
  activeRequests++;
  try {
    try {
      return await fn();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!/rate limit|429/i.test(message)) throw error;
      await sleep(1200);
      return await fn();
    }
  } finally {
    activeRequests--;
    waiters.shift()?.();
  }
}

export function instagramSearchTool(dataStream?: UIMessageStreamWriter<ChatMessage>) {
  return tool({
    description:
      'Cross-search a person across public Instagram, X, LinkedIn, YouTube and GitHub profiles/posts using Exa, to build a combined profile summary.',
    inputSchema: z.object({
      queries: z
        .array(z.string().max(200))
        .describe('Array of search queries. If user gave context (college/company/city), include it in every query, e.g. "Sarvesh P Sona College LinkedIn". Minimum 1, recommended 3-5.')
        .min(1)
        .max(5),
      maxResults: z.array(z.number()).optional().describe('Maximum results per query per platform. Default 6.'),
    }),
    execute: async ({ queries, maxResults }: { queries: string[]; maxResults?: number[] }) => {
      const searches = queries.map(async (query, index) => {
        dataStream?.write({
          type: 'data-query_completion',
          data: { query, index, total: queries.length, status: 'started', resultsCount: 0, imagesCount: 0 },
        });
        const clean = query.replace(/^@/, '').trim();
        const perPlatform = await Promise.all(
          PLATFORMS.map(async (platform) => {
            try {
              const result = await withExaSlot(() => exa.search(clean, {
                type: 'auto',
                numResults: Math.min(maxResults?.[index] || maxResults?.[0] || 6, 10),
                includeDomains: [...platform.domains],
                contents: { text: { maxCharacters: 1200 } },
              } as Parameters<typeof exa.search>[1]));
              return {
                platform: platform.name,
                results: (result.results || []).map((r) => ({
                  url: r.url,
                  title: r.title || null,
                  excerpt: (r as { text?: string }).text?.slice(0, 1000) || null,
                  publishedDate: r.publishedDate || null,
                  image: (r as { image?: string }).image || null,
                })),
              };
            } catch (error) {
              console.error(`Social search error (${platform.name}):`, error);
              return { platform: platform.name, results: [] };
            }
          }),
        );
        const total = perPlatform.reduce((sum, p) => sum + p.results.length, 0);
        dataStream?.write({
          type: 'data-query_completion',
          data: { query, index, total: queries.length, status: 'completed', resultsCount: total, imagesCount: 0 },
        });
        return { query, platforms: perPlatform };
      });
      const all = await Promise.all(searches);
      return {
        searches: all,
        note: 'Only publicly indexed content is available. Private accounts, stories, DMs and exact follower counts are not accessible.',
      };
    },
  });
}
