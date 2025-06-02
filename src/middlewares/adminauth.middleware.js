import jwt from "jsonwebtoken";
import { Admin } from "../models/admin.model.js";
import { ApiError } from "../utils/apiErrors.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { json } from "express";

// Verify access token

export const verifyadminJWT = (req, res, next) => {

  const authHeader = req.headers.authorization || req.headers.Authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Unauthorized: No token provided');
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

    // Attach user to req object for downstream middlewares
    req.user = decoded;
    next();
  } catch (error) {
    res.status(403).json({ message: "Invalid Token, Maybe Login Again."});
    throw new ApiError(403, 'Invalid or expired token');
  }
};


// Role-based access control
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    const user = req.user; // ✅ comes from JWT middleware



    if (!user || !allowedRoles.includes(user.role)) {
      throw new ApiError(403, "You do not have permission to access this resource");
    }

    next();
  };
};
