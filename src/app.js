import express from "express"
import cookieParser from "cookie-parser";
import cors from "cors"

const app = express(    );

const allowedOrigins = [
  'https://admins.bynatablet.in',
  'https://bynatablet.in',
  'https://localhost:3001'
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true // if using cookies
}));

app.use(cookieParser());

app.use(express.json({limit:"16kb"}));

app.use(express.urlencoded({ extended: true }));

app.use(express.static("public"));


// userRoutes
import userRouter from './routes/user.routes.js'

app.use("/api/v1/users", userRouter)


// adminRoutes
import adminRouter from './routes/admin.routes.js'
import { verifyadminJWT } from "./middlewares/adminauth.middleware.js";

app.use("/api/v1/admin", adminRouter,verifyadminJWT)













export  {app} ;