import { asyncHandler } from "../utils/asyncHandler.js";
import axios from "axios";
import jwt from "jsonwebtoken";
import { User } from "../models/user.modle.js";
import ApiResponse from "../utils/apiResponse.js";
import { nanoid } from "nanoid/non-secure";
import { Order } from "../models/order.model.js";
import { ApiError } from "../utils/apiErrors.js";

const env = process.env.NODE_ENV;

// Util: Generate Access Token
const generateAccessAndRefereshTokens = async (userId) => {
    try {
        const user = await User.findById(userId)
        const accessToken = user.generateAccessToken()
        const refreshToken = user.generateRefreshToken()

        user.refreshToken = refreshToken
        await user.save({ validateBeforeSave: false })

        return { accessToken, refreshToken }


    } catch (error) {
        throw new ApiError(500, "Something went wrong while generating referesh and access token")
    }
}

//---------------- User Login --------------------------------

const verifyOTP = asyncHandler(async (req, res) => {
    const { token, inituser } = req.body;



    if (!token) {
        res.status(400);
        throw new Error("Missing OTP token");
    }
    if(inituser)
    inituser.delivery.email = inituser.contact.email

    try {
        const response = await axios.post(
            "https://control.msg91.com/api/v5/widget/verifyAccessToken",
            {
                authkey: process.env.MSG91_AUTH_KEY,
                "access-token": token,
            },
            {
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
            }
        );

        const result = response.data;

        


        if (result && result.type === "success") {
            const mobile = result?.message || result?.data?.message;

            if (!mobile) {
                res.status(400);
                throw new Error("Mobile number not found in verification result");
            }

            let user = await User.findOne({ phone_number: mobile });

            // 👉 If user doesn't exist, create and redirect to onboarding
            if (!user) {
                const userid = nanoid();

                user = await User.create({
                    userId: userid,
                    phone_number: mobile,
                    first_name: inituser.delivery.firstName,
                    last_name: inituser.delivery.lastName,
                    addresses: [inituser.delivery],
                    email: inituser.contact.email,
                    orders: [],
                });

                const { accessToken, refreshToken } = await generateAccessAndRefereshTokens(user._id);

                const options = {
                    httpOnly: true,
                    secure: true,
                    sameSite: env=="dev"?"None":"strict",
                };

                res
                    .cookie("accessToken", accessToken, options)
                    .cookie("refreshToken", refreshToken, options);

                return ApiResponse.success(res, 200, "User created. Proceed to onboarding.", {
                    onboarding: true,
                });

            }

            // 👉 If user exists, login
            const { accessToken, refreshToken } = await generateAccessAndRefereshTokens(user._id);

            const options = {
                httpOnly: true,
                secure: true,
                sameSite: env=="dev"?"None":"strict",
            };

            res
                .cookie("accessToken", accessToken, options)
                .cookie("refreshToken", refreshToken, options);

            return ApiResponse.success(res, 200, "OTP verified & user logged in", {
                user: {
                    _id: user._id,
                },
                accessToken,
                refreshToken
            });
        } else {
            return ApiResponse.error(res, 401, "OTP verification failed", result);
        }

    } catch (error) {
        console.error("❌ OTP Verification Error:", error?.response?.data || error.message);
        return ApiResponse.error(res, 500, "Internal Server Error", error?.response?.data || error.message);
    }
});

const completeOnboard = asyncHandler(async (req, res) => {
    const { userId, first_name, last_name, email } = req.body;

    if (!userId || !first_name || !email) {
        return ApiResponse.error(res, 400, "Missing required fields");
    }

    try {
        const user = await User.findOneAndUpdate(
            { userId },
            {
                $set: {
                    first_name,
                    last_name,
                    email,
                },
            },
            { new: true }
        );

        if (!user) {
            return ApiResponse.error(res, 404, "User not found");
        }

        const { accessToken, refreshToken } = await generateAccessAndRefereshTokens(user._id);

        const options = {
            httpOnly: true,
            secure: true,
            sameSite: "strict",
        };

        res
            .cookie("accessToken", accessToken, options)
            .cookie("refreshToken", refreshToken, options);

        return ApiResponse.success(res, 200, "User updated successfully", {
            user: {
                _id: user._id,
                userId: user.userId,
                phone_number: user.phone_number,
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
                avatar: user.avatar,
            },
            accessToken,
            refreshToken
        });

    } catch (err) {
        console.error("❌ Update Error:", err.message);
        return ApiResponse.error(res, 500, "Server error", err.message);
    }
});

const refreshAccessTokenuser = asyncHandler(async (req, res) => {
    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken;

    if (!incomingRefreshToken) {
        throw new ApiError(401, "Refresh token not found");
    }

    try {


        const decodedToken = jwt.verify( //decodedToken=user
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET
        );

        const user = await User.findById(decodedToken?._id);


        if (!user || !user.refreshToken) {
            throw new ApiError(401, "User not found or logged out");
        }


        if (incomingRefreshToken !== user.refreshToken) {
            throw new ApiError(401, "Refresh token is invalid or reused");
        }


        const { accessToken, refreshToken: newRefreshToken } = await generateAccessAndRefereshTokens(user._id);

        user.refreshToken = newRefreshToken;
        await user.save();


        const options = {
            httpOnly: true,
            secure: true,
            sameSite: env=="dev"?"None":"strict",
        };

        res
            .cookie("accessToken", accessToken, options)
            .cookie("refreshToken", newRefreshToken, options);

        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    accessToken,
                    refreshToken: newRefreshToken,
                },
                "Access token refreshed successfully"
            )
        );

    } catch (error) {
        console.error("❌ Refresh Token Error:", error.message);
        throw new ApiError(401, "Invalid or expired refresh token");
    }
});

const logoutUser = asyncHandler(async (req, res) => {
    try {
        
        // await User.findByIdAndUpdate(
        //     req.user._id,
        //     {
        //         $unset: { refreshToken: 1 }
        //     },
        //     { new: true }
        // );

        
        res.clearCookie("accessToken", {
            httpOnly: true,
            secure: true,
            sameSite: env=="dev"?"None":"strict",
        });

        res.clearCookie("refreshToken", {
            httpOnly: true,
            secure: true,
            sameSite: env=="dev"?"None":"strict",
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

const getCurrentUser = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select("-refreshToken -password");

    if (!user) {
        res.status(404);
        throw new Error("User not found");
    }

    return res.status(200).json(
        new ApiResponse(200, user, "User fetched successfully")
    );
});


//---------------- Fetch User Details --------------------------------

//latest
export const getOrdersByPhone = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ message: "Phone number is required" });
    }

    // 1. Sanitize the phone number  (remove spaces/dashes)
    const cleanPhone = phone.replace(/\D/g, ''); 

    // 2. Query the Order collection directly
    // We check both customer_details phone and shippingInfo phone to be safe
    const orders = await Order.find({
      $or: [
        { "customer_details.customer_phone": cleanPhone },
        { "shippingInfo.phone": cleanPhone }
      ]
    })
    .populate("orderItems.productId", "name images") // Optional: populate product details if needed
    .sort({ createdAt: -1 }); // Sort by newest first

    return res.status(200).json(orders);

  } catch (error) {
    console.error("Error fetching orders by phone:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};


//Order Details via token
const getOrders = asyncHandler(async (req, res) => {
    const orders = await Order.find({ userId: req.user._id });
    res.json(orders);
});

//Profile Details
const getProfile = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select("-refreshToken -wishlist -orders");
    res.json(user);
});


//Wishlist Details
const getWishlist = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id)
        .select("-refreshToken")
        .populate("wishlist");
    res.json(user.wishlist);
});

const getReturningCustomer = asyncHandler(async (req, res) => {
  try {
    const { phone } = req.query;

    if (!phone || !/^\d{10}$/.test(String(phone))) {
      return res.status(400).json({
        success: false,
        found: false,
        message: "Phone must be exactly 10 digits",
      });
    }

    const phone10 = String(phone);

    // ✅ Find user by primaryPhone OR by phoneNumbers array
    const user = await User.findOne({
      $or: [{ primaryPhone: phone10 }, { phoneNumbers: phone10 }],
    }).lean();

    if (!user) {
      return res.json({ success: true, found: false });
    }

    // ✅ best address (active one if any)
    const activeAddress =
      user.addresses?.find((a) => a.isActive) || user.addresses?.[0] || null;

    return res.json({
      success: true,
      found: true,
      user: {
        _id: user._id,
        email: user.email || "",
        firstName: user.first_name || "",
        lastName: user.last_name || "",
        phone: user.primaryPhone || phone10,
        address: activeAddress
          ? {
              firstName: activeAddress.firstName || user.first_name || "",
              lastName: activeAddress.lastName || user.last_name || "",
              email: activeAddress.email || user.email || "",
              phone: activeAddress.phone || user.primaryPhone || phone10,

              fullAddress: activeAddress.fullAddress || "",
              landmark: activeAddress.landmark || "",
              city: activeAddress.city || "",
              state: activeAddress.state || "",
              pincode: activeAddress.pincode || "",
              country: activeAddress.country || "India",
              tag: activeAddress.tag || "Home",
            }
          : null,
      },
    });
  } catch (err) {
    console.error("getReturningCustomer error:", err);
    return res.status(500).json({
      success: false,
      found: false,
      message: "Server error",
    });
  }
});


export {
    verifyOTP,
    completeOnboard,
    logoutUser,
    getCurrentUser,
    refreshAccessTokenuser,
    getProfile,
    getOrders,
    getWishlist,
    getReturningCustomer
};
