import { Admin } from "../models/admin.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiErrors.js";
import ApiResponse from "../utils/apiResponse.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";


// Register

export const registerAdmin = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  if ([name, password, email].some(item => !item || item.trim() === "")) {
    throw new ApiError(400, "All Fields Are Required");
  }

  if (!["admin", "employee"].includes(role)) {
    throw new ApiError(400, "Invalid role. Allowed roles: admin, employee");
  }

  const existingUser = await Admin.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, "User with this email already exists");
  }

  const user = await Admin.create({
    name,
    email,
    password,
    role,
  });

  return ApiResponse.success(res, 201, "Admin registered successfully", {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  });
});


// Login
export const loginAdmin = asyncHandler(async (req, res) => {


  const { email, password } = req.body;



  const user = await Admin.findOne({ email });

  if (!user) {
    throw new ApiError(404, "User does not exist")
  }



  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid password")
  }

  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();

  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  const loggedInUser = await Admin.findById(user._id).select("-password -refreshToken")

  const isInDevelopment = process.env.NODE_ENV === "development";
  

  // send cookies
  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    sameSite: isInDevelopment ? false : "none",
    secure: isInDevelopment ? false : true,
    // domain: process.env.NODE_ENV === 'development' ? 'localhost' : 'admins.bynatablet.in',
    domain: "admins.bynatablet.in",
    maxAge: 24 * 60 * 60 * 1000 // 1d
  }
  )
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    sameSite: isInDevelopment ? false : "none",
    secure: isInDevelopment ? false : true,
    domain: ".bynatablet.in",
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7d
  }
  )

  // send success with adminUser data
  ApiResponse.success(res, 200, "Login successful", {
    // "accessToken":accessToken,
    "user": loggedInUser,
  });
});

// Refresh Access Token
export const refreshAccessTokenadmin = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) throw new ApiError(401, "No refresh token provided");

  const user = await Admin.findOne({ refreshToken: token });
  if (!user) throw new ApiError(403, "Invalid refresh token");

  try {
    const decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);

    // Check if token belongs to this user
    if (user._id.toString() !== decoded.id) {
      throw new ApiError(403, "Token user mismatch");
    }

    const newAccessToken = user.generateAccessToken();
    return ApiResponse.success(res, 200, "Token refreshed", { accessToken: newAccessToken });
  } catch (err) {
    throw new ApiError(403, "Refresh token expired or invalid");
  }
});


// Logout
export const logoutAdmin = asyncHandler(async (req, res) => {
  const refToken = req.cookies.refreshToken;

  // If no token is present, nothing to do
  if (!refToken) {
    return res.status(204).json({ message: "No content" });
  }

  // Find user by refresh token
  const user = await Admin.findOne({ refreshToken: refToken });

  if (user) {
    user.refreshToken = null;
    await user.save({ validateBeforeSave: false });
  }

  // Clear cookie properly
  res.clearCookie("accessToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "none",
  });

  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "none",
  });


  return ApiResponse.success(res, 200, "Logged out successfully");
});
