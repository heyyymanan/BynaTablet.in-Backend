import jwt from "jsonwebtoken";

import { ApiError } from "../utils/apiErrors.js";


// Verify access token

export const verifyadminJWT = (req, res, next) => {

  
  const token = req.cookies.accessToken || req.headers['authorization']?.split(' ')[1];
  
  if (!token) {
    
    console.log("Token Not Recieved - AdminAuthMidddleware")
    res.json({ debugCookies: req.cookies });
    return res.status(401).json({ message: "Access denied. No token." });
  }

  try {
    const decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET); //on decoding -> gets the same credentials from which token was made

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ message: "Invalid token", error: error.message });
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
