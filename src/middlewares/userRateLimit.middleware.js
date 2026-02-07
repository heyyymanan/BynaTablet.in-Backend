import { userIpLimiter } from "../limiters/userIpLimitter.js";
import { getClientIp } from "../utils/gteIP.js";

export const rateLimitMiddleware = async (req, res, next) => {
  const ip = getClientIp(req); 

  try {
    await userIpLimiter.consume(ip); 
    next();
  } catch {
    res.status(429).json({
      success: false,
      message: "Too many requests. Slow down.",
    });
  }
};