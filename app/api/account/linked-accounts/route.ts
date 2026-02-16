import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { db } from '@/lib/db';
import { account } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Get all linked accounts for the user
    const accounts = await db.query.account.findMany({
      where: eq(account.userId, session.user.id),
      columns: {
        id: true,
        accountId: true,
        providerId: true,
        userId: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      accounts: accounts || [],
    });
  } catch (error: any) {
    console.error('Error fetching linked accounts:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch linked accounts' },
      { status: 500 }
    );
  }
}
