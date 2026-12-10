// Simple in-memory sliding window rate limiter
// For production, can seamlessly connect to Upstash Redis (@upstash/ratelimit)

interface RateLimitRecord {
  timestamps: number[];
}

const memoryStore = new Map<string, RateLimitRecord>();

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

export function rateLimit(
  key: string,
  limit: number = 10,
  windowSeconds: number = 60
): RateLimitResult {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const cutoff = now - windowMs;

  const record = memoryStore.get(key) || { timestamps: [] };
  // Remove old timestamps outside the window
  const recentTimestamps = record.timestamps.filter((ts) => ts > cutoff);

  if (recentTimestamps.length >= limit) {
    const oldest = recentTimestamps[0];
    const reset = Math.ceil((oldest + windowMs - now) / 1000);
    return {
      success: false,
      limit,
      remaining: 0,
      reset,
    };
  }

  recentTimestamps.push(now);
  memoryStore.set(key, { timestamps: recentTimestamps });

  return {
    success: true,
    limit,
    remaining: limit - recentTimestamps.length,
    reset: windowSeconds,
  };
}
