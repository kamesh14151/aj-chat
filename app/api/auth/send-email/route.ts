import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { sendWelcomeEmail, sendNewLoginEmail } from '@/lib/email';

// Helper function to parse user agent and extract browser info
function parseBrowser(userAgent: string): string {
  if (!userAgent || userAgent === 'Unknown browser') return 'Unknown Browser';
  
  // Chrome
  if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) {
    const match = userAgent.match(/Chrome\/(\d+\.\d+)/);
    return match ? `Chrome ${match[1]}` : 'Chrome';
  }
  // Edge
  if (userAgent.includes('Edg')) {
    const match = userAgent.match(/Edg\/(\d+\.\d+)/);
    return match ? `Microsoft Edge ${match[1]}` : 'Microsoft Edge';
  }
  // Firefox
  if (userAgent.includes('Firefox')) {
    const match = userAgent.match(/Firefox\/(\d+\.\d+)/);
    return match ? `Firefox ${match[1]}` : 'Firefox';
  }
  // Safari (but not Chrome)
  if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
    const match = userAgent.match(/Version\/(\d+\.\d+)/);
    return match ? `Safari ${match[1]}` : 'Safari';
  }
  // Opera
  if (userAgent.includes('OPR') || userAgent.includes('Opera')) {
    const match = userAgent.match(/(?:OPR|Opera)\/(\d+\.\d+)/);
    return match ? `Opera ${match[1]}` : 'Opera';
  }
  
  // Extract OS info
  let os = '';
  if (userAgent.includes('Windows')) os = 'on Windows';
  else if (userAgent.includes('Mac')) os = 'on macOS';
  else if (userAgent.includes('Linux')) os = 'on Linux';
  else if (userAgent.includes('Android')) os = 'on Android';
  else if (userAgent.includes('iOS') || userAgent.includes('iPhone')) os = 'on iOS';
  
  return `Unknown Browser ${os}`.trim();
}

// Helper function to get location from IP
async function getLocationFromIP(ip: string): Promise<string> {
  if (!ip || ip === 'Unknown IP' || ip.includes('::') || ip === '127.0.0.1') {
    return 'Unknown Location';
  }
  
  try {
    // Extract first IP if multiple (comma-separated)
    const cleanIP = ip.split(',')[0].trim();
    
    // Use ip-api.com free API (no key needed, 45 req/min limit)
    const response = await fetch(`http://ip-api.com/json/${cleanIP}?fields=city,regionName,country,countryCode`, {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(3000), // 3 second timeout
    });
    
    if (!response.ok) {
      console.warn('IP location API failed:', response.status);
      return 'Unknown Location';
    }
    
    const data = await response.json();
    
    if (data.city && data.country) {
      return `${data.city}, ${data.regionName}, ${data.countryCode}`;
    } else if (data.country) {
      return data.country;
    }
    
    return 'Unknown Location';
  } catch (error) {
    console.warn('Failed to fetch location from IP:', error);
    return 'Unknown Location';
  }
}

export async function POST(req: NextRequest) {
  try {
    // Try to get session, but don't fail if not available yet
    let session;
    try {
      session = await auth.api.getSession({
        headers: req.headers,
      });
    } catch (error) {
      console.log('⚠️ Session not available yet, will retry...');
    }

    if (!session?.user) {
      // Session not ready yet after OAuth redirect
      // Return success but log that email will be skipped
      console.log('⚠️ No session available, email notification skipped');
      return NextResponse.json({ 
        success: false, 
        error: 'Session not ready',
        message: 'Will retry later' 
      }, { status: 200 });
    }

    const body = await req.json();
    const { type, isNewUser } = body;

    const user = session.user;

    // Send welcome email for new users
    if (type === 'welcome' || isNewUser) {
      try {
        console.log('📧 Sending welcome email to:', user.email);
        await sendWelcomeEmail({
          to: user.email,
          userName: user.name,
        });
        console.log('✅ Welcome email sent successfully');
      } catch (error) {
        console.error('❌ Failed to send welcome email:', error);
      }
    }

    // Send login notification
    if (type === 'login' || !isNewUser) {
      try {
        const userAgent = req.headers.get('user-agent') || 'Unknown browser';
        const rawIP = req.headers.get('x-forwarded-for') || 
                      req.headers.get('x-real-ip') ||
                      req.headers.get('cf-connecting-ip') || // Cloudflare
                      'Unknown IP';
        
        // Parse browser info
        const browser = parseBrowser(userAgent);
        
        // Get location from IP (with fallback)
        const location = await getLocationFromIP(rawIP);
        
        // Format timestamp in readable format
        const now = new Date();
        const loginTime = now.toLocaleString('en-US', {
          weekday: 'short',
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          timeZoneName: 'short'
        });
        
        console.log('📧 Sending login notification to:', user.email);
        console.log('📍 Login details:', { 
          ip: rawIP, 
          location, 
          browser,
          time: loginTime 
        });
        
        const result = await sendNewLoginEmail({
          to: user.email,
          userName: user.name,
          loginTime: loginTime,
          ipAddress: rawIP.split(',')[0].trim(), // Clean IP
          location: location,
          browser: browser,
        });
        
        console.log('✅ Login notification sent successfully');
        console.log('Email result:', result);
      } catch (error) {
        console.error('❌ Failed to send login notification:', error);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Email notification error:', error);
    return NextResponse.json(
      { error: 'Failed to send email' },
      { status: 500 }
    );
  }
}
