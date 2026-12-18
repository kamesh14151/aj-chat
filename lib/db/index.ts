import { drizzle } from 'drizzle-orm/node-postgres';
import { withReplicas } from 'drizzle-orm/pg-core';
import { serverEnv } from '@/env/server';
import { redisUrl } from '@/lib/redis';
import { RedisDrizzleCache } from '@databuddy/cache';
import Redis from 'ioredis';
import * as schema from './schema';
import { Pool } from 'pg';

// Create Redis client.
// - An 'error' listener is required: without one, ioredis emits unhandled
//   error events (e.g. when the Upstash host no longer resolves) that spam
//   runtime logs on every request.
// - enableOfflineQueue: false makes cache commands fail fast instead of
//   queueing/hanging while Redis is unreachable, so DB queries still run.
// - retryStrategy caps reconnect attempts so a dead Redis host does not
//   keep retrying for the whole life of a serverless instance.
let redisErrorLogged = false;
const redis = new Redis(redisUrl ?? 'redis://127.0.0.1:6379', {
  enableOfflineQueue: false,
  maxRetriesPerRequest: 1,
  connectTimeout: 5_000,
  retryStrategy: (times) => (times > 10 ? null : Math.min(times * 200, 2_000)),
});
redis.on('error', (error) => {
  if (!redisErrorLogged) {
    redisErrorLogged = true;
    console.error('[redis] connection error (cache degraded, DB still works):', error.message);
  }
});

// Create shared cache instance
const cache = new RedisDrizzleCache({
  redis,
  defaultTtl: 20,
  strategy: 'explicit',
  namespace: 'aj:drizzle',
});

// `pg` warns that sslmode values like 'require'/'prefer' in the connection
// string will change meaning in pg v9. We pass explicit ssl options below,
// so strip ssl params from the URL to silence the warning and keep the
// behaviour pinned to the options object.
function poolConfig(connectionString: string | undefined) {
  let cleaned = connectionString;
  if (cleaned) {
    try {
      const url = new URL(cleaned);
      url.searchParams.delete('sslmode');
      url.searchParams.delete('uselibpqcompat');
      cleaned = url.toString();
    } catch {
      // Not a parseable URL; pass it through unchanged.
    }
  }
  return {
    connectionString: cleaned,
    ssl: { rejectUnauthorized: false },
  };
}

export const maindb = drizzle({
  client: new Pool(poolConfig(serverEnv.DATABASE_URL)),
  schema,
  cache,
});

const dbread1 = drizzle({
  client: new Pool(poolConfig(process.env.READ_DB_1)),
  schema,
  cache,
});

const dbread2 = drizzle({
  client: new Pool(poolConfig(process.env.READ_DB_2)),
  schema,
  cache,
});

const REPLICA_WEIGHTS = [4, 6];
let currentIndex = -1;
let currentWeight = 0;

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const MAX_WEIGHT = Math.max(...REPLICA_WEIGHTS);
const WEIGHT_GCD = REPLICA_WEIGHTS.reduce(gcd);

function selectReplica<T>(replicas: readonly T[]): T {
  if (!replicas.length) {
    throw new Error('No replicas configured');
  }

  const weights = REPLICA_WEIGHTS.slice(0, replicas.length);

  while (true) {
    currentIndex = (currentIndex + 1) % replicas.length;

    if (currentIndex === 0) {
      currentWeight -= WEIGHT_GCD;
      if (currentWeight <= 0) {
        currentWeight = MAX_WEIGHT;
      }
    }

    if (weights[currentIndex] >= currentWeight) {
      return replicas[currentIndex]!;
    }
  }
}

export const db = withReplicas(maindb, [dbread1, dbread2], (replicas) => selectReplica(replicas));

type ReplicaClient = (typeof db)['$replicas'][number];

export function getReadReplica(): ReplicaClient {
  return selectReplica(db.$replicas);
}

// Export all database instances for cache invalidation
export const allDatabases = [maindb, dbread1, dbread2] as const;
