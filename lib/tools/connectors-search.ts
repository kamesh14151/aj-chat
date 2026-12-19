import { tool } from 'ai';
import { z } from 'zod';
import { CONNECTOR_CONFIGS, type ConnectorProvider } from '@/lib/connector-configs';
import { searchDrive, searchNotion, type DirectDocument } from '@/lib/direct-connectors';

export function createConnectorsSearchTool(userId: string, selectedConnectors?: ConnectorProvider[]) {
  const availableProviders =
    selectedConnectors && selectedConnectors.length > 0
      ? [...selectedConnectors, 'all']
      : [...(Object.keys(CONNECTOR_CONFIGS) as ConnectorProvider[]), 'all'];

  return tool({
    description: "Search the user's connected Google Drive and Notion documents directly",
    inputSchema: z.object({
      query: z.string().describe('The search query to find relevant documents'),
      provider: z
        .enum(availableProviders as [ConnectorProvider | 'all', ...(ConnectorProvider | 'all')[]])
        .optional()
        .describe('Specific provider to search in, or "all" for all connected services'),
    }),
    execute: async ({ query, provider = 'all' }: { query: string; provider?: ConnectorProvider | 'all' }) => {
      try {
        const providers: ConnectorProvider[] =
          provider === 'all'
            ? (selectedConnectors?.length ? selectedConnectors : ['google-drive', 'notion'])
            : [provider];
        const settled = await Promise.allSettled(
          providers.map((p) =>
            p === 'google-drive' ? searchDrive(userId, query) : p === 'notion' ? searchNotion(userId, query) : Promise.resolve([] as DirectDocument[]),
          ),
        );
        const docs = settled.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
        const results = docs.map((doc) => ({
          documentId: doc.documentId,
          title: doc.title,
          content: doc.content || null,
          summary: doc.content ? doc.content.slice(0, 500) : null,
          chunks: doc.content ? [{ content: doc.content, score: 1, isRelevant: true }] : [],
          score: 1,
          metadata: null,
          provider: doc.provider,
          providerConfig: CONNECTOR_CONFIGS[doc.provider],
          url: doc.url,
          type: 'document',
          createdAt: doc.updatedAt || new Date().toISOString(),
          updatedAt: doc.updatedAt || new Date().toISOString(),
        }));
        return {
          success: true as const,
          results,
          count: results.length,
          query,
          provider: provider === 'all' ? 'all connected services' : CONNECTOR_CONFIGS[provider]?.name || provider,
        };
      } catch (error) {
        console.error('Connectors search error:', error);
        return {
          success: false as const,
          error: 'Failed to search your connected documents. Make sure Google Drive / Notion is connected in Settings.',
          provider: provider === 'all' ? 'all connected services' : provider,
        };
      }
    },
  });
}
