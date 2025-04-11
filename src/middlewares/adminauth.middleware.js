import jwt from "jsonwebtoken";
import { Admin } from "../models/admin.model.js";
import { ApiError } from "../utils/apiErrors.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// Verify access token
export const verifyadminJWT = asyncHandler(async (req, res, next) => {
  
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new ApiError(401, "No token provided");
  }
  
  const token = authHeader.split(" ")[1];
  
  try {
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    // req.user = decoded; // Attach user data to request
    next();
  } catch (err) {
    throw new ApiError(401, "Invalid or expired token");
  }
});

// Role-based access control
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    const {user} = req.body
    
    if (!user || !allowedRoles.includes(user.role)) {
      throw new ApiError(403, "You do not have permission to access this resource");
    }
    next();
  };
};
