import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { configDotenv } from "dotenv";

import { logger } from "./utils/logger.js";
import { getClientIp, getIpTag } from "./utils/gteIP.js";

import { globalLimiter } from "./limiters/globalLimiter.js";
import { ipLimiter } from "./limiters/ipLimiter.js";
import helmet from "helmet";

configDotenv({ quiet: true });

const app = express();

/* ───────────────────────────────────────────── */
app.set("trust proxy", true);

/* ───────────────────────────────────────────── */
/* CORS */
const allowedOrigins = [
  "https://admins.bynatablet.in",
  "https://bynatablet.in",
  "http://localhost:3000",
  "http://localhost:3001",
  "https://localhost:3001",
  "http://localhost",
  "https://localhost",
];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS: " + origin));
      }
    },
    credentials: true,
  })
);

/* ───────────────────────────────────────────── */
/* Parsers */
app.use(helmet());
app.use(cookieParser());
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

/* ───────────────────────────────────────────── */
/* LOGGER */
app.use((req, res, next) => {
  const start = Date.now();
  const ip = getClientIp(req);
  const ipTag = getIpTag(ip);
  const env = process.env.NODE_ENV || "sandbox";

  res.on("finish", () => {
    const duration = Date.now() - start;

    let level = "info";
    if (res.statusCode >= 500) level = "error";
    else if (res.statusCode >= 400) level = "warn";

    const message = `[${env.toUpperCase()}] ${req.method} ${
      req.originalUrl
    } → ${res.statusCode} | IP: ${ip} (${ipTag}) | ${duration}ms`;

    logger[level](message);
  });

  next();
});

/* ───────────────────────────────────────────── */
/*  GLOBAL LEAKY BUCKET (server safety) */
app.use(async (req, res, next) => {
  try {
    await globalLimiter.consume("GLOBAL");
    next();
  } catch {
    res.status(503).json({
      success: false,
      message: "Server busy. Please retry shortly.",
    });
  }
});

/* ───────────────────────────────────────────── */
/*  PER-IP LEAKY BUCKET (fair usage) */
app.use(async (req, res, next) => {
  const ip = getClientIp(req);

  try {
    await ipLimiter.consume(ip);
    next();
  } catch {
    res.status(429).json({
      success: false,
      message: "Too many requests. Slow down.",
    });
  }
});

/* ───────────────────────────────────────────── */
/* ROUTES */
import generalRouter from "./routes/general.routes.js";
import userRouter from "./routes/user.routes.js";
import adminRouter from "./routes/admin.routes.js";
import paymentsRouter from "./routes/payment.routes.js";
import { rateLimitMiddleware } from "./middlewares/userRateLimit.middleware.js";


const API_BASE = `/api/${process.env.MV_KEY}/v1`;

app.use(`${API_BASE}/general`, generalRouter);
app.use(`${API_BASE}/users`, rateLimitMiddleware ,userRouter);
app.use(`${API_BASE}/admin`, adminRouter);
app.use(`${API_BASE}/payment`, paymentsRouter);

/* ───────────────────────────────────────────── */
export { app };
