import express from "express"
import cookieParser from "cookie-parser";
import cors from "cors"

const app = express(    );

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

app.use((req, res, next) => {
  console.log("RAW COOKIE HEADER:", req.headers.cookie);
  // res.send({ cookie: req.headers.cookie }) // 🔎 raw cookies
  next();
});

app.use(cookieParser());

app.use((req, res, next) => {
  console.log("after parsing COOKIE HEADER:", req.headers.cookie);
  res.send({ cookie: req.cookies,req: req }) // 🔎 raw cookies
  next();
});

app.use(express.json({limit:"16kb"}));

app.use(express.urlencoded({ extended: true }));

app.use(express.static("public"));



// genralRoutes
import generalRouter from './routes/general.routes.js'


app.use("/api/v1/general", generalRouter)

// userRoutes
import userRouter from './routes/user.routes.js'

app.use("/api/v1/users", userRouter)


// adminRoutes
import adminRouter from './routes/admin.routes.js'

app.use("/api/v1/admin", adminRouter)


// paymentsRoutes
import paymentsRouter from './routes/payment.routes.js'

app.use("/api/v1/payment", paymentsRouter)
















export  {app} ;