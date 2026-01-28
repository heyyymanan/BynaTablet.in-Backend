import { RateLimiterMemory } from "rate-limiter-flexible";

export const globalLimiter = new RateLimiterMemory({
  points: 300,   // total requests
  duration: 1,   // per second
});
