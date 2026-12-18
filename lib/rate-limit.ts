import { Ratelimit } from '@upstash/ratelimit';
import { upstashRedis } from '@/lib/redis';

// Create a new ratelimiter that allows 3 requests per day for unauthenticated users
export const unauthenticatedRateLimit = new Ratelimit({
  redis: upstashRedis,
  limiter: Ratelimit.slidingWindow(3, '7 d'), // 3 requests per 1 day
  analytics: true,
  prefix: '@upstash/ratelimit:unauth',
  // Fail open instead of erroring/hanging unauthenticated search when
  // Redis is unreachable.
  timeout: 2_000,
});

// Helper function to get IP address from request
export function getClientIdentifier(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  const realIp = req.headers.get('x-real-ip');
  const ip = forwarded?.split(',')[0] ?? realIp ?? 'unknown';
  return `ip:${ip}`;
}
