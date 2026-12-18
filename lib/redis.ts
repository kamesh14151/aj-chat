import 'server-only';

import { Redis } from '@upstash/redis';
import { serverEnv } from '@/env/server';

// The Vercel Upstash integration was connected with an `AJ_` prefix, so the
// live credentials are AJ_REDIS_URL / AJ_KV_REST_API_*. Fall back to the
// legacy unprefixed names for local/other environments.
export const redisUrl = serverEnv.AJ_REDIS_URL || serverEnv.REDIS_URL;

const restUrl = serverEnv.AJ_KV_REST_API_URL || serverEnv.UPSTASH_REDIS_REST_URL;
const restToken = serverEnv.AJ_KV_REST_API_TOKEN || serverEnv.UPSTASH_REDIS_REST_TOKEN;

export const upstashRedis =
  restUrl && restToken ? new Redis({ url: restUrl, token: restToken }) : Redis.fromEnv();
