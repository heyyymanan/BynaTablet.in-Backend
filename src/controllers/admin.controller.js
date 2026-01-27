import { Admin } from "../models/admin.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiErrors.js";
import ApiResponse from "../utils/apiResponse.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { User } from "../models/user.modle.js";
import { Order } from "../models/order.model.js";
import { Product } from "../models/product.model.js";
import {  sendLastLines } from "../utils/tail.js";
import fs from "fs";
import path from "path";
import { streamNewLines } from "../utils/stream.js";

const env = process.env.NODE_ENV;


//GET LOGS
export const streamLogs = asyncHandler(async (req, res) => {

  const LOG_FILE = path.join(process.cwd(), "logs", "combined.log");

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  res.flushHeaders();

  // 1️⃣ Send last N lines on connect (optional but recommended)
  sendLastLines(LOG_FILE, 200, res);

  // 2️⃣ Watch file for changes (tail -f behavior)
  const watcher = fs.watch(LOG_FILE, { encoding: "utf-8" }, () => {
    streamNewLines(LOG_FILE, res);
  });

  req.on("close", () => {
    watcher.close();
  });

});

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

  const loggedInUser = await Admin.findById(user._id).select("name role -_id")

  const options = {
    httpOnly: true,
    secure: true,
    sameSite: "None",
    domain: env == "dev" ? "" : '.bynatablet.in',
  };

  res
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options);

  return ApiResponse.success(res, 200, "Login successful", { loggedInUser });
});

// Refresh Access Token



// Logout
export const logoutAdmin = asyncHandler(async (req, res) => {
  try {

    // await User.findByIdAndUpdate(
    //   req.user._id,
    //   {
    //     $unset: { refreshToken: 1 }
    //   },
    //   { new: true }
    // );


    res.clearCookie("accessToken", {
      httpOnly: true,
      secure: true,
      sameSite: "None",
      domain: ".bynatablet.in"
    });

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: true,
      sameSite: "None",
      domain: ".bynatablet.in"
    });

    return res.status(200).json(
      new ApiResponse(200, {}, "User logged out successfully")
    );
  } catch (error) {
    console.error("❌ Logout Error:", error.message);
    return res.status(500).json(
      new ApiResponse(500, {}, "Logout failed")
    );
  }
});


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

export const updateDb = asyncHandler(async (req, res) => {
  const { SelectedOrderID } = req.body;

  try {
    const updatedOrder = await Order.findOneAndUpdate(
      { orderId: SelectedOrderID },
      { $set: { status: 'In-Transit' } },
      { new: true, runValidators: true }
    );

    if (!updatedOrder) {
      return ApiResponse.error(res, 404, "Order not found");
    }

    return ApiResponse.success(res, 200, "Order Status Successfully Updated", updatedOrder);
  } catch (err) {
    return ApiResponse.error(res, 500, "Failed To Update Order Status", err);
  }
});

export const fetchAllSkusAdmin = asyncHandler(async (req, res) => {
  try {
    // ✅ Use projection, not filter
    const products = await Product.find({}, { 'variants.sku': 1, _id: 0 });

    // Flatten all variant SKUs into one array
    const allSkus = products.flatMap(product =>
      product.variants.map(variant => variant.sku)
    );

    res.json({ skus: allSkus });
  } catch (error) {
    console.error('Error fetching SKUs:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

export const getProductDetails = asyncHandler(async (req, res) => {
  const { sku } = req.params;

  try {
    // Find product containing the variant
    const product = await Product.findOne(
      { 'variants.sku': sku }
    );

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Extract the matching variant
    const variant = product.variants.find(v => v.sku === sku);

    if (!variant) {
      return res.status(404).json({ message: 'Variant not found' });
    }

    // Return product data but override variants with just the matched one
    const productObj = product.toObject();
    productObj.variants = [variant];

    res.status(200).json(productObj);

  } catch (error) {
    console.error('Error fetching product by SKU:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});



