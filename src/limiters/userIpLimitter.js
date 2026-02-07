import { RateLimiterMemory } from "rate-limiter-flexible";

export const userIpLimiter = new RateLimiterMemory({
  points: 5,    // per IP
  duration: 1,   // per second
});
