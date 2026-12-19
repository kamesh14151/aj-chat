import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { account } from '@/lib/db/schema';
import { and, eq } from 'drizzle-orm';
import { generateId } from 'ai';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const base = process.env.BETTER_AUTH_URL || req.nextUrl.origin;
  const fail = (msg: string) =>
    NextResponse.redirect(`${base}/settings?tab=connectors&connector_error=${encodeURIComponent(msg)}`);

  const code = req.nextUrl.searchParams.get('code');
  if (!code) return fail('Notion authorization was cancelled');
  if (!process.env.NOTION_CLIENT_ID || !process.env.NOTION_CLIENT_SECRET) {
    return fail('Notion connector is not configured on the server');
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) return NextResponse.redirect(`${base}/sign-in`);

  const tokenRes = await fetch('https://api.notion.com/v1/oauth/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${process.env.NOTION_CLIENT_ID}:${process.env.NOTION_CLIENT_SECRET}`).toString('base64')}`,
      'Content-Type': 'application/json',
      'Notion-Version': '2022-06-28',
    },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      code,
      redirect_uri: `${base}/api/connectors/notion/callback`,
    }),
  });
  if (!tokenRes.ok) return fail('Notion token exchange failed');
  const data = await tokenRes.json();
  if (!data.access_token) return fail('Notion did not return an access token');

  const existing = await db.query.account.findMany({
    where: and(eq(account.userId, session.user.id), eq(account.providerId, 'notion')),
  });
  if (existing[0]) {
    await db.update(account).set({
      accessToken: data.access_token,
      accountId: data.workspace_id || existing[0].accountId,
      scope: 'notion',
    }).where(eq(account.id, existing[0].id));
  } else {
    await db.insert(account).values({
      id: generateId(),
      accountId: data.workspace_id || session.user.id,
      providerId: 'notion',
      userId: session.user.id,
      accessToken: data.access_token,
      scope: 'notion',
    });
  }
  return NextResponse.redirect(`${base}/settings?tab=connectors`);
}
