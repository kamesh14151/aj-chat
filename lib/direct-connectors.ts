import { db } from '@/lib/db';
import { account } from '@/lib/db/schema';
import { and, eq } from 'drizzle-orm';
import { serverEnv } from '@/env/server';
import type { ConnectorProvider } from './connector-configs';

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.readonly';

export interface DirectDocument {
  documentId: string;
  title: string;
  content: string;
  url: string;
  provider: ConnectorProvider;
  updatedAt?: string;
}

async function getAccountRow(userId: string, providerId: string) {
  const rows = await db.query.account.findMany({
    where: and(eq(account.userId, userId), eq(account.providerId, providerId)),
  });
  return rows[0] || null;
}

export async function getGoogleAccessToken(userId: string): Promise<string | null> {
  const row = await getAccountRow(userId, 'google');
  if (!row?.accessToken) return null;
  const expired = row.accessTokenExpiresAt && new Date(row.accessTokenExpiresAt).getTime() < Date.now() + 60_000;
  if (!expired) return row.accessToken;
  if (!row.refreshToken) return null;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: serverEnv.GOOGLE_CLIENT_ID,
      client_secret: serverEnv.GOOGLE_CLIENT_SECRET,
      refresh_token: row.refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (!data.access_token) return null;
  await db.update(account).set({
    accessToken: data.access_token,
    accessTokenExpiresAt: new Date(Date.now() + (data.expires_in || 3600) * 1000),
  }).where(eq(account.id, row.id));
  return data.access_token;
}

export async function isDriveConnected(userId: string) {
  const row = await getAccountRow(userId, 'google');
  return !!row && (row.scope || '').includes('drive');
}

export async function searchDrive(userId: string, query: string, limit = 10): Promise<DirectDocument[]> {
  const token = await getGoogleAccessToken(userId);
  if (!token || !(await isDriveConnected(userId))) return [];
  const q = query.replace(/'/g, "\\'");
  const params = new URLSearchParams({
    q: `(name contains '${q}' or fullText contains '${q}') and trashed = false`,
    pageSize: String(limit),
    fields: 'files(id,name,mimeType,modifiedTime,webViewLink,description)',
    orderBy: 'modifiedTime desc',
  });
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Drive search failed: ${res.status}`);
  const data = await res.json();
  const files = (data.files || []) as Array<Record<string, string>>;
  const docs: DirectDocument[] = [];
  for (const file of files.slice(0, 6)) {
    let content = file.description || '';
    try {
      if (file.mimeType === 'application/vnd.google-apps.document') {
        const exp = await fetch(`https://www.googleapis.com/drive/v3/files/${file.id}/export?mimeType=text/plain`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (exp.ok) content = (await exp.text()).slice(0, 8000);
      } else if (file.mimeType?.startsWith('text/')) {
        const dl = await fetch(`https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (dl.ok) content = (await dl.text()).slice(0, 8000);
      }
    } catch { /* keep description */ }
    docs.push({
      documentId: file.id,
      title: file.name,
      content,
      url: file.webViewLink || `https://drive.google.com/file/d/${file.id}/view`,
      provider: 'google-drive',
      updatedAt: file.modifiedTime,
    });
  }
  return docs;
}

export async function countDriveFiles(userId: string): Promise<number> {
  const token = await getGoogleAccessToken(userId);
  if (!token) return 0;
  const res = await fetch('https://www.googleapis.com/drive/v3/files?pageSize=100&fields=files(id)&q=trashed%20%3D%20false', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return 0;
  const data = await res.json();
  return (data.files || []).length;
}

function notionHeaders(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    'Notion-Version': '2022-06-28',
    'Content-Type': 'application/json',
  };
}

export async function isNotionConnected(userId: string) {
  const row = await getAccountRow(userId, 'notion');
  return !!row?.accessToken;
}

function notionTitle(page: Record<string, any>): string {
  const props = page.properties || {};
  for (const prop of Object.values<any>(props)) {
    if (prop?.type === 'title' && Array.isArray(prop.title) && prop.title.length) {
      return prop.title.map((t: any) => t.plain_text).join('');
    }
  }
  return page.child_page?.title || 'Untitled';
}

export async function searchNotion(userId: string, query: string, limit = 10): Promise<DirectDocument[]> {
  const row = await getAccountRow(userId, 'notion');
  if (!row?.accessToken) return [];
  const res = await fetch('https://api.notion.com/v1/search', {
    method: 'POST',
    headers: notionHeaders(row.accessToken),
    body: JSON.stringify({ query, page_size: limit }),
  });
  if (!res.ok) throw new Error(`Notion search failed: ${res.status}`);
  const data = await res.json();
  const docs: DirectDocument[] = [];
  for (const page of (data.results || []).slice(0, 6)) {
    let content = '';
    try {
      const blocksRes = await fetch(`https://api.notion.com/v1/blocks/${page.id}/children?page_size=50`, {
        headers: notionHeaders(row.accessToken),
      });
      if (blocksRes.ok) {
        const blocks = await blocksRes.json();
        content = (blocks.results || []).map((b: any) => {
          const rich = b[b.type]?.rich_text;
          return Array.isArray(rich) ? rich.map((t: any) => t.plain_text).join('') : '';
        }).filter(Boolean).join('\n').slice(0, 8000);
      }
    } catch { /* title only */ }
    docs.push({
      documentId: page.id,
      title: notionTitle(page),
      content,
      url: page.url || `https://notion.so/${String(page.id).replace(/-/g, '')}`,
      provider: 'notion',
      updatedAt: page.last_edited_time,
    });
  }
  return docs;
}

export async function getDirectConnectorStatus(userId: string, provider: ConnectorProvider) {
  if (provider === 'google-drive') {
    const connected = await isDriveConnected(userId);
    if (!connected) return null;
    return { isConnected: true, documentCount: await countDriveFiles(userId), email: undefined, lastSync: new Date().toISOString(), status: 'active' };
  }
  if (provider === 'notion') {
    const row = await getAccountRow(userId, 'notion');
    if (!row?.accessToken) return null;
    return { isConnected: true, documentCount: 0, email: undefined, lastSync: row.createdAt?.toISOString?.() || new Date().toISOString(), status: 'active' };
  }
  return null;
}

export async function listDirectConnections(userId: string) {
  const connections: Array<{ id: string; provider: string; createdAt: string | Date | null; metadata: Record<string, any>; email?: string }>  = [];
  if (await isDriveConnected(userId)) {
    connections.push({ id: 'google-drive', provider: 'google-drive', createdAt: new Date().toISOString(), metadata: {} });
  }
  const notion = await getAccountRow(userId, 'notion');
  if (notion?.accessToken) {
    connections.push({ id: notion.id, provider: 'notion', createdAt: notion.createdAt, metadata: {} });
  }
  return connections;
}

export async function disconnectDirect(userId: string, connectionId: string) {
  if (connectionId === 'google-drive') {
    const row = await getAccountRow(userId, 'google');
    if (row) {
      const scope = (row.scope || '').split(' ').filter((s) => !s.includes('drive')).join(' ');
      await db.update(account).set({ scope }).where(eq(account.id, row.id));
    }
    return true;
  }
  await db.delete(account).where(and(eq(account.id, connectionId), eq(account.userId, userId), eq(account.providerId, 'notion')));
  return true;
}
