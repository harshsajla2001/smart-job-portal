/**
 * Lightweight in-memory sliding-window rate limiter for auth and upload endpoints.
 * Suitable for single-instance local and serverless protection; in multi-region
 * production deployments, swap the backing Map for Redis/Upstash.
 */
const store = globalThis.__rateLimitStore || new Map();
if (process.env.NODE_ENV !== "production") {
  globalThis.__rateLimitStore = store;
}

export function checkRateLimit({ key, limit = 10, windowMs = 60_000 }) {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || now > entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }

  if (entry.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
    };
  }

  entry.count += 1;
  return { allowed: true, remaining: limit - entry.count };
}

export function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "127.0.0.1";
}
