import express from "express"
import cookieParser from "cookie-parser";
import cors from "cors"
import { configDotenv } from "dotenv";
import { logger } from "./utils/logger.js";
import { getClientIp, getIpTag } from "./utils/gteIP.js";

configDotenv({ quite: true });

const app = express();

app.set("trust proxy", true);


const allowedOrigins = [
  'https://admins.bynatablet.in',
  'https://bynatablet.in',
  'http://localhost:3000',
  'https://localhost:3001',
  'http://localhost:3001',
  'http://localhost',
  'https://localhost',
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS: ' + origin));
    }
  },
  credentials: true
}));



// Parse cookies
app.use(cookieParser());



app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true }));

app.use(express.static("public"));


// LOGGER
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

    // ✅ FILE + CONSOLE
    logger[level](message);

    // ✅ LIVE STREAM TO ADMIN PANEL
    logStream.push({
      timestamp: new Date().toISOString(),
      level,
      env,
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      ip,
      ipTag,
      duration,
      message,
    });
  });

  next();
});


// genralRoutes
import generalRouter from './routes/general.routes.js'


app.use(`/api/${process.env.MV_KEY}/v1/general`, generalRouter)

// userRoutes
import userRouter from './routes/user.routes.js'

app.use(`/api/${process.env.MV_KEY}/v1/users`, userRouter)


// adminRoutes
import adminRouter from './routes/admin.routes.js'

app.use(`/api/${process.env.MV_KEY}/v1/admin`, adminRouter)


// paymentsRoutes
import paymentsRouter from './routes/payment.routes.js'
import { logStream } from "./utils/logStream.js";



app.use(`/api/${process.env.MV_KEY}/v1/payment`, paymentsRouter)




export { app };