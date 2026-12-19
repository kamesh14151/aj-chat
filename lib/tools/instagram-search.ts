import { tool, UIMessageStreamWriter } from 'ai';
import { z } from 'zod';
import Exa from 'exa-js';
import { serverEnv } from '@/env/server';
import { ChatMessage } from '@/lib/types';

const exa = new Exa(serverEnv.EXA_API_KEY);

export function instagramSearchTool(dataStream?: UIMessageStreamWriter<ChatMessage>) {
  return tool({
    description:
      'Search public Instagram profiles, posts and reels by username, name or topic using Exa (instagram.com only).',
    inputSchema: z.object({
      queries: z
        .array(z.string().max(200))
        .describe('Array of search queries: usernames, person names or topics. Minimum 1, recommended 3-5.')
        .min(1)
        .max(5),
      maxResults: z.array(z.number()).optional().describe('Maximum results per query. Default 10.'),
    }),
    execute: async ({ queries, maxResults }: { queries: string[]; maxResults?: number[] }) => {
      const searches = queries.map(async (query, index) => {
        dataStream?.write({
          type: 'data-query_completion',
          data: { query, index, total: queries.length, status: 'started', resultsCount: 0, imagesCount: 0 },
        });
        try {
          const clean = query.replace(/^@/, '').trim();
          const result = await exa.search(clean, {
            type: 'auto',
            numResults: Math.min(maxResults?.[index] || maxResults?.[0] || 10, 20),
            includeDomains: ['instagram.com'],
            contents: { text: { maxCharacters: 1500 } },
          } as Parameters<typeof exa.search>[1]);
          const results = (result.results || []).map((r) => {
            const match = r.url.match(/instagram\.com\/(?:p|reel|reels|stories)\/([^/?#]+)/);
            const profile = r.url.match(/instagram\.com\/([^/?#]+)\/?(?:\?.*)?$/);
            return {
              url: r.url,
              title: r.title || null,
              username: profile && !match ? profile[1] : null,
              type: match ? (r.url.includes('/reel') ? 'reel' : 'post') : 'profile',
              excerpt: (r as { text?: string }).text?.slice(0, 1200) || null,
              publishedDate: r.publishedDate || null,
              image: (r as { image?: string }).image || null,
            };
          });
          dataStream?.write({
            type: 'data-query_completion',
            data: { query, index, total: queries.length, status: 'completed', resultsCount: results.length, imagesCount: 0 },
          });
          return { query, results };
        } catch (error) {
          console.error('Instagram search error:', error);
          dataStream?.write({
            type: 'data-query_completion',
            data: { query, index, total: queries.length, status: 'error', resultsCount: 0, imagesCount: 0 },
          });
          return { query, results: [] };
        }
      });
      const all = await Promise.all(searches);
      return {
        searches: all,
        note: 'Only publicly indexed Instagram content is available. Private accounts, stories and exact follower counts are not accessible.',
      };
    },
  });
}
