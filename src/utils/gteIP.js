export function getClientIp(req) {
  return (
    req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req.socket?.remoteAddress ||
    req.ip ||
    "unknown"
  );
}

export function getIpTag(ip) {
  if (ip === "::1" || ip === "127.0.0.1") return "LOCAL";
  return "CUSTOMER";
}
