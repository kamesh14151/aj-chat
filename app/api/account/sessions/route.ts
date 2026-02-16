import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';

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

    // Get all sessions for the user
    const sessions = await auth.api.listSessions({
      headers: requestHeaders,
    });

    // Fetch location data for each session (server-side to avoid CORS)
    const sessionsWithLocation = await Promise.all(
      (sessions || []).map(async (session: any) => {
        if (session.ipAddress) {
          try {
            const locationResponse = await fetch(
              `http://ip-api.com/json/${session.ipAddress}?fields=status,city,regionName,country,timezone`,
              { cache: 'force-cache' }
            );
            const locationData = await locationResponse.json();
            
            if (locationData.status === 'success') {
              return {
                ...session,
                location: {
                  city: locationData.city || 'Unknown',
                  region: locationData.regionName || 'Unknown',
                  country: locationData.country || 'Unknown',
                  timezone: locationData.timezone || 'Unknown',
                },
              };
            }
          } catch (error) {
            console.error('Error fetching location for IP:', session.ipAddress, error);
          }
        }
        
        return {
          ...session,
          location: {
            city: 'Unknown',
            region: 'Unknown',
            country: 'Unknown',
            timezone: 'Unknown',
          },
        };
      })
    );

    return NextResponse.json({
      success: true,
      sessions: sessionsWithLocation,
    });
  } catch (error: any) {
    console.error('Error fetching sessions:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch sessions' },
      { status: 500 }
    );
  }
}
