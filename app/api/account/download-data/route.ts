import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { db } from '@/lib/db';
import { user, chat, message, session, account } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const requestHeaders = await headers();
    const currentSession = await auth.api.getSession({
      headers: requestHeaders,
    });

    if (!currentSession?.user?.id) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const userId = currentSession.user.id;

    // Fetch all user data
    const [userData] = await db.select().from(user).where(eq(user.id, userId));
    const userChats = await db.select().from(chat).where(eq(chat.userId, userId));
    const userSessions = await db.select().from(session).where(eq(session.userId, userId));
    const userAccounts = await db.select().from(account).where(eq(account.userId, userId));

    // Get messages for user's chats
    const chatIds = userChats.map((c) => c.id);
    const userMessages = chatIds.length > 0
      ? await db.select().from(message).where(
          eq(message.chatId, chatIds[0])
        )
      : [];

    // Remove sensitive data
    const sanitizedAccounts = userAccounts.map((acc) => ({
      id: acc.id,
      providerId: acc.providerId,
      accountId: acc.accountId,
      createdAt: acc.createdAt,
    }));

    const sanitizedSessions = userSessions.map((sess) => ({
      id: sess.id,
      ipAddress: sess.ipAddress,
      userAgent: sess.userAgent,
      createdAt: sess.createdAt,
      expiresAt: sess.expiresAt,
    }));

    const exportData = {
      user: {
        id: userData.id,
        name: userData.name,
        email: userData.email,
        emailVerified: userData.emailVerified,
        role: userData.role,
        createdAt: userData.createdAt,
        updatedAt: userData.updatedAt,
      },
      accounts: sanitizedAccounts,
      sessions: sanitizedSessions,
      chats: userChats,
      messages: userMessages,
      exportedAt: new Date().toISOString(),
    };

    return new NextResponse(JSON.stringify(exportData, null, 2), {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="account-data-${new Date().toISOString().split('T')[0]}.json"`,
      },
    });
  } catch (error: any) {
    console.error('Error downloading data:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to download data' },
      { status: 500 }
    );
  }
}
