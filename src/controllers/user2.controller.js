// import { asyncHandler } from "../utils/asyncHandler.js"
// import { ApiError } from "../utils/apiErrors.js"
// import { User } from "../models/user.modle.js"
// import { uploadOnCloudinary } from "../utils/cloudinary.js"
// import ApiResponse from "../utils/apiResponse.js"
// import jwt from "jsonwebtoken"


// //FUNCTION_FOR_GENERATING_TOKENS
// const generateAccessAndRefereshTokens = async (userId) => {
//     try {
//         const user = await User.findById(userId)
//         const accessToken = user.generateAccessToken()
//         const refreshToken = user.generateRefreshToken()

//         user.refreshToken = refreshToken
//         await user.save({ validateBeforeSave: false })

//         return { accessToken, refreshToken }


//     } catch (error) {
//         throw new ApiError(500, "Something went wrong while generating referesh and access token")
//     }
// }

// // USER_REGISTER //EMAIL
// const registerUser = asyncHandler(async (req, res) => {
//     const { first_name, last_name, email, password, phone_number } = req.body



//     if ([first_name, last_name, password, email, phone_number].some(item => !item || item.trim() === "")) {
//         throw new ApiError(400, "All Fields Are Required");
//     }
//     const UserExited = await User.findOne({ email, phone_number })

//     if (UserExited) {
//         throw new ApiError(409, "A User With This Email Or Phone Number Already Exists.")
//     }


//     // console.log(req.files);
//     let avatarImageLocalPath;
//     if (req.files && Array.isArray(req.files.avatar) && req.files.avatar.length > 0) {
//         avatarImageLocalPath = req.files.avatar[0].path
//     }


//     const avatar = await uploadOnCloudinary(avatarImageLocalPath);



//     const user = await User.create({
//         first_name,
//         last_name,
//         avatar: avatar?.url || "",
//         email,
//         password,
//         phone_number

//     })



//     const createdUser = await User.findById(user._id).select(
//         "-password -refreshToken"
//     )

//     if (!createdUser) {
//         throw new ApiError(500, "User Not Created On The Backend")
//     }

//     console.log("User Created Successfully !!")
//     return res.status(201).json(
//         new ApiResponse(201, createdUser, "User Created Successfully !")
//     )



// })


// // USER_LOGIN //EMAIL
// const loginUser = asyncHandler(async (req, res) => {

//     // req body -> data
//     // phone number or email
//     //find the user
//     //password check
//     //access and referesh token
//     //send cookie

//     const { email, password, phone_number } = req.body
//     // console.log(email);

//     if (!phone_number && !email) {
//         throw new ApiResponse(200, "phone number or email is required")
//     }

//     const user = await User.findOne({
//         $or: [{ phone_number }, { email }]
//     })
//     // console.log(user)

//     if (!user) {
//         throw new ApiError(404, "User does not exist")
//     }

//     const isPasswordValid = await user.isPasswordCorrect(password)

//     if (!isPasswordValid) {
//         throw new ApiError(401, "Invalid user credentials")
//     }

//     const { accessToken, refreshToken } = await generateAccessAndRefereshTokens(user._id)

//     const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

//     const options = {
//         httpOnly: true,
//         secure: true
//     }

//     res
//         .cookie("accessToken", accessToken, options)
//         .cookie("refreshToken", refreshToken, options);

//     return ApiResponse.success(res, 200, "Login successful", {
//         user: loggedInUser,
//         accessToken,
//         refreshToken,
//     });


// })

// //USER_LOGOUT
// const logoutUser2 = asyncHandler(async (req, res) => {
//     await User.findByIdAndUpdate(
//         req.user._id,
//         {
//             $unset: {
//                 refreshToken: 1 // this removes the field from document
//             }
//         },
//         {
//             new: true
//         }
//     )

//     const options = {
//         httpOnly: true,
//         secure: true
//     }

//     return res
//         .status(200)
//         .clearCookie("accessToken", options)
//         .clearCookie("refreshToken", options)
//         .json(new ApiResponse(200, {}, "User logged Out"))
// })

// const refreshAccessTokenuser = asyncHandler(async (req, res) => {

//     const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken

//     if (!incomingRefreshToken) {
//         throw new ApiError(401, "incoming refresh-token not found")
//     }

//     try {

//         // incoming-refresh-token = is ENCODED eg:eccsjdfhewfgywiedbcwuiebc
//         // decoded-token = real data with user-specific payload(data) and etc.

//         const decodedToken = jwt.verify(
//             incomingRefreshToken,
//             process.env.REFRESH_TOKEN_SECRET
//         )

//         const user = await User.findById(decodedToken?._id)

//         if (!user) {
//             throw new ApiError(401, "Invalid refresh token")
//         }

//         if (incomingRefreshToken !== user?.refreshToken) {
//             throw new ApiError(401, "Refresh token is expired or used")

//         }

//         const options = {
//             httpOnly: true,
//             secure: true
//         }

//         const { accessToken, newRefreshToken } = await generateAccessAndRefereshTokens(user._id)

//         return res
//             .status(200)
//             .cookie("accessToken", accessToken, options)
//             .cookie("refreshToken", newRefreshToken, options)
//             .json(
//                 new ApiResponse(
//                     200,
//                     { accessToken, refreshToken: newRefreshToken },
//                     "Access token refreshed"
//                 )
//             )
//     } catch (error) {
//         throw new ApiError(401, error?.message || "Invalid refresh token")
//     }

// })

// const changeCurrentPassword = asyncHandler(async (req, res) => {
//     const { oldPassword, newPassword } = req.body



//     const user = await User.findById(req.user?._id)
//     const isPasswordCorrect = await user.isPasswordCorrect(oldPassword)

//     if (!isPasswordCorrect) {
//         throw new ApiError(400, "Invalid old password")
//     }

//     user.password = newPassword
//     await user.save({ validateBeforeSave: false })

//     return res
//         .status(200)
//         .json(new ApiResponse(200, {}, "Password changed successfully"))
// })


// const getCurrentUser = asyncHandler(async (req, res) => {
//     return res
//         .status(200)
//         .json(new ApiResponse(
//             200,
//             req.user,
//             "User fetched successfully"
//         ))
// })

// const updateAccountDetails = asyncHandler(async (req, res) => {
//     const { first_name, last_name, email } = req.body

//     if (!first_name || !last_name || !email) {
//         throw new ApiError(400, "All fields are required")
//     }

//     const user = await User.findByIdAndUpdate(
//         req.user?._id,
//         {
//             $set: {
//                 first_name,
//                 last_name,
//                 email: email
//             }
//         },
//         { new: true }

//     ).select("-password")

//     return res
//         .status(200)
//         .json(new ApiResponse(200, user, "Account details updated successfully"))
// });

// const updateUserAvatar = asyncHandler(async (req, res) => {
//     const avatarLocalPath = req.file?.path

//     if (!avatarLocalPath) {
//         throw new ApiError(400, "Avatar file is missing")
//     }

//     //TODO: delete old image - assignment

//     const avatar = await uploadOnCloudinary(avatarLocalPath)

//     if (!avatar.url) {
//         throw new ApiError(400, "Error while uploading on avatar")

//     }

//     const user = await User.findByIdAndUpdate(
//         req.user?._id,
//         {
//             $set: {
//                 avatar: avatar.url
//             }
//         },
//         { new: true }
//     ).select("-password")

//     return res
//         .status(200)
//         .json(
//             new ApiResponse(200, user, "Avatar image updated successfully")
//         )
// })


// export { registerUser, loginUser, logoutUser2, refreshAccessTokenuser, changeCurrentPassword, getCurrentUser, updateAccountDetails, updateUserAvatar }