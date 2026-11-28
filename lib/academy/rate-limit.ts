// Small sliding-window limiter. State lives in memory of one server instance,
// so on Vercel it slows brute force per instance but is NOT a global limit.
// A shared store (database table or Redis) is needed for a hard guarantee.

export type RateLimiter = { check(key: string, now?: number): { allowed: boolean; retryAfterSeconds: number } }

export function createRateLimiter(maxAttempts: number, windowMs: number): RateLimiter {
  const hits = new Map<string, number[]>()
  return {
    check(key, now = Date.now()) {
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
      if (recent.length >= maxAttempts) {
        hits.set(key, recent)
        return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((windowMs - (now - recent[0])) / 1000)) }
      }
      recent.push(now)
      hits.set(key, recent)
      if (hits.size > 10000) {
        for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k)
      }
      return { allowed: true, retryAfterSeconds: 0 }
    },
  }
}
