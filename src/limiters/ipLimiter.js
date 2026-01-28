import { RateLimiterMemory } from "rate-limiter-flexible";

export const ipLimiter = new RateLimiterMemory({
  points: 60,    // per IP
  duration: 1,   // per second
});
