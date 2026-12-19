import Supermemory from 'supermemory';
import { CONNECTOR_CONFIGS, type ConnectorProvider } from './connector-configs';

export { CONNECTOR_CONFIGS, CONNECTOR_ICONS } from './connector-configs';
export type { ConnectorProvider, ConnectorConfig } from './connector-configs';

function getClient() {
  if (!process.env.SUPERMEMORY_API_KEY) {
    throw new Error('SUPERMEMORY_API_KEY is not configured');
  }
  return new Supermemory({ apiKey: process.env.SUPERMEMORY_API_KEY });
}

function getBaseUrl() {
  if (process.env.NODE_ENV === 'development') {
    return process.env.NGROK_URL || 'http://localhost:3000';
  }
  // Must match the domain users actually sign in on, otherwise the OAuth
  // callback lands on a domain without their session cookie.
  return process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://scira-jade-one.vercel.app';
}

export async function createConnection(provider: ConnectorProvider, userId: string) {
  console.log(`🔗 Creating connection for ${provider}, userId: ${userId}`);

  // OneDrive is coming soon, prevent connections
  if (provider === 'onedrive') {
    throw new Error('OneDrive connector is coming soon');
  }

  const client = getClient();
  const config = CONNECTOR_CONFIGS[provider];
  const baseUrl = getBaseUrl();

  console.log(`📡 Using base URL: ${baseUrl}`);
  console.log(`🏷️ Container tags: [${userId}, ${config.syncTag}]`);

  const connection = await client.connections.create(provider, {
    redirectUrl: `${baseUrl}/connectors/${provider}/callback`,
    containerTags: [userId, config.syncTag],
    documentLimit: config.documentLimit,
    metadata: {
      source: provider,
      userId,
    },
  });

  console.log(`✅ ${config.name} connection created successfully`);
  console.log(`⏰ Auth expires in:`, connection.expiresIn);
  console.log(`🔗 Auth link:`, connection.authLink);

  return connection.authLink;
}

// Legacy function for backward compatibility
export async function createGoogleDriveConnection(userId: string) {
  return createConnection('google-drive', userId);
}

// Get connection details for a specific provider
export async function getConnection(provider: ConnectorProvider, userId: string) {
  console.log(`🔍 Getting connection for ${provider}, userId: ${userId}`);
  try {
    const client = getClient();
    const config = CONNECTOR_CONFIGS[provider];
    console.log(`🏷️ Searching with container tags: [${userId}, ${config.syncTag}]`);

    const connection = await client.connections.getByTag(provider, {
      containerTags: [userId, config.syncTag],
    });

    if (!connection) {
      console.log(`❌ No connection found for ${provider}`);
      return null;
    }

    console.log(`✅ Found connection for ${provider}:`, {
      id: connection.id,
      email: connection.email,
      createdAt: connection.createdAt,
      expiresAt: connection.expiresAt,
    });
    return connection;
  } catch (error) {
    console.error(`❌ Error getting ${CONNECTOR_CONFIGS[provider].name} connection:`, error);
    return null;
  }
}

// List all connections for a user
export async function listUserConnections(userId: string) {
  try {
    console.log('listing user connections', userId);
    const client = getClient();

    // Get all providers and their sync tags
    const providers = Object.keys(CONNECTOR_CONFIGS) as ConnectorProvider[];

    // Search for connections for each provider separately
    const connectionPromises = providers.map(async (provider) => {
      try {
        const config = CONNECTOR_CONFIGS[provider];
        const connections = await client.connections.list({
          containerTags: [userId, config.syncTag],
        });
        return connections || [];
      } catch (error) {
        console.error(`Error fetching connections for ${provider}:`, error);
        return [];
      }
    });

    const allConnections = await Promise.all(connectionPromises);
    const flatConnections = allConnections.flat();

    console.log('connections list', flatConnections);
    if (!flatConnections || flatConnections.length === 0) {
      return [];
    }

    return flatConnections.map((conn) => ({
      ...conn,
      config: CONNECTOR_CONFIGS[conn.provider as ConnectorProvider] || {
        name: conn.provider,
        description: `Connected ${conn.provider} account`,
        icon: '🔗',
        documentLimit: conn.documentLimit,
        syncTag: `${conn.provider}-sync`,
      },
    }));
  } catch (error) {
    console.error('Error listing user connections:', error);
    return [];
  }
}

// Delete connection by ID
export async function deleteConnection(connectionId: string) {
  console.log(`🗑️ Deleting connection with ID: ${connectionId}`);
  try {
    const client = getClient();
    const result = await client.connections.deleteByID(connectionId);
    console.log(`✅ Successfully deleted connection:`, result.id);
    return result;
  } catch (error) {
    console.error(`❌ Error deleting connection ${connectionId}:`, error);
    return null;
  }
}

// Trigger manual sync for a specific provider
export async function manualSync(provider: ConnectorProvider, userId: string) {
  console.log(`🔄 Starting manual sync for ${provider}, userId: ${userId}`);
  try {
    const client = getClient();
    const config = CONNECTOR_CONFIGS[provider];
    console.log(`🏷️ Syncing with container tags: [${userId}, ${config.syncTag}]`);

    const result = await client.connections.import(provider, {
      containerTags: [userId],
    });

    console.log(`✅ Manual sync initiated successfully for ${config.name}`);
    console.log(`📊 Sync result:`, result);
    return result;
  } catch (error) {
    console.error(`❌ Error triggering manual sync for ${CONNECTOR_CONFIGS[provider].name}:`, error);
    return null;
  }
}

// Get sync status for a provider
export async function getSyncStatus(provider: ConnectorProvider, userId: string) {
  console.log(`📊 Getting sync status for ${provider}, userId: ${userId}`);
  try {
    const client = getClient();
    const config = CONNECTOR_CONFIGS[provider];
    console.log(`🏷️ Status check with container tags: [${userId}, ${config.syncTag}]`);

    // Get connection details using the direct API call
    const connection = await client.connections.getByTag(provider, {
      containerTags: [userId, config.syncTag],
    });

    if (!connection) {
      console.log(`❌ No connection found for ${provider} status check`);
      return null;
    }

    console.log('connection', connection);

    console.log(`✅ Connection found for ${provider}, extracting document count from metadata...`);

    let actualDocumentCount = 0;

    // Different providers use different methods for document count
    if (provider === 'google-drive') {
      // Google Drive uses pageToken in metadata to indicate synced documents
      const pageToken = connection.metadata?.pageToken;
      actualDocumentCount = typeof pageToken === 'number' ? pageToken : 0;
      console.log('Google Drive pageToken count:', actualDocumentCount);
    } else {
      // Other providers (Notion, OneDrive) use listDocuments API
      try {
        const documentCount = await client.connections.listDocuments(provider, {
          containerTags: [userId, config.syncTag],
        });

        console.log('documentCount for', provider, ':', documentCount);

        // Handle different response formats from listDocuments
        if (Array.isArray(documentCount)) {
          actualDocumentCount = documentCount.length;
        } else if (typeof documentCount === 'object' && documentCount !== null) {
          // If it's an object with a count property or similar
          actualDocumentCount = (documentCount as any).count || (documentCount as any).length || 0;
        } else if (typeof documentCount === 'number') {
          actualDocumentCount = documentCount;
        }
      } catch (error) {
        console.error(`Error getting document count for ${provider}:`, error);
        actualDocumentCount = 0;
      }
    }

    const status = {
      isConnected: true,
      documentCount: actualDocumentCount,
      lastSync: connection.createdAt,
      email: connection.email,
      status: 'active',
    };

    console.log(`📈 Sync status for ${provider}:`, status);
    return status;
  } catch (error) {
    console.error(`❌ Error getting sync status for ${CONNECTOR_CONFIGS[provider].name}:`, error);
    return null;
  }
}

// Legacy functions for backward compatibility
export async function getGoogleDriveConnection(userId: string) {
  return getConnection('google-drive', userId);
}

export async function listGoogleDriveConnections(userId: string) {
  const connections = await listUserConnections(userId);
  return connections.filter((conn) => conn.provider === 'google-drive');
}

export async function deleteGoogleDriveConnection(connectionId: string) {
  return deleteConnection(connectionId);
}

export async function manualSyncGoogleDrive(userId: string) {
  return manualSync('google-drive', userId);
}
