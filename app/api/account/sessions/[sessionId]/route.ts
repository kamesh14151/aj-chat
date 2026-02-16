import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { db } from '@/lib/db';
import { session } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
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

    const { sessionId } = await params;

    // Don't allow deleting current session
    if (sessionId === currentSession.session.id) {
      return NextResponse.json(
        { error: 'Cannot delete current session' },
        { status: 400 }
      );
    }

    // Delete the session
    await db
      .delete(session)
      .where(eq(session.id, sessionId));

    return NextResponse.json({
      success: true,
      message: 'Session deleted successfully',
    });
  } catch (error: any) {
    console.error('Error deleting session:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete session' },
      { status: 500 }
    );
  }
}
