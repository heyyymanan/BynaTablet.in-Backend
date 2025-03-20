import { asyncHandler } from "../utils/asyncHandler.js"
import  {ApiError}  from "../utils/apiErrors.js"
import { User } from "../models/user.modle.js"
import {uploadOnCloudinary} from "../utils/cloudinary.js"
import ApiResponse from "../utils/apiResponse.js"

//FUNCTION_FOR_GENERATING_TOKENS
const generateAccessAndRefereshTokens = async(userId) =>{
    try {
        const user = await User.findById(userId)
        const accessToken = user.generateAccessToken()
        const refreshToken = user.generateRefreshToken()

        user.refreshToken = refreshToken
        await user.save({ validateBeforeSave: false })

        return {accessToken, refreshToken}


    } catch (error) {
        throw new ApiError(500, "Something went wrong while generating referesh and access token")
    }
}

// USER_REGISTER
const registerUser = asyncHandler(async (req, res) => {
    const { fullName, email, username, password } = req.body
    
    

    if ([fullName, username, password, email].some((item) => item?.trim() === "")) {
        throw new ApiError(400, "All Fields Are Required")
    }
    const UserExited = await User.findOne({ $or: [{ username }, { email }] })

    if (UserExited) {
        throw new ApiError(409, "A User With This Username Or Email Already Exists.")
    }

    
    // console.log(req.files);
    let avatarImageLocalPath;
    if (req.files && Array.isArray(req.files.avatar) && req.files.avatar.length > 0) {
        avatarImageLocalPath = req.files.avatar[0].path
    }
    

    const avatar = await uploadOnCloudinary(avatarImageLocalPath);

    

    const user = await  User.create({
        fullName,
        avatar: avatar?.url || "No_Avatar",
        email,
        password,
        username: username.toLowerCase()
    })
    


    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken"
    )

    if (!createdUser) {
        throw new ApiError(500, "User Not Created On The Backend")
    }

    console.log("User Created Successfully !!")
    return res.status(201).json(
        new ApiResponse(201, createdUser, "User Created Successfully !")
    )

    

})


// USER_LOGIN
const loginUser = asyncHandler(async (req, res) =>{

    // req body -> data
    // username or email
    //find the user
    //password check
    //access and referesh token
    //send cookie

    const {email, username, password} = req.body
    // console.log(email);

    if (!username && !email) {
        throw new ApiError(400, "username or email is required")
    }

    const user = await User.findOne({
        $or: [{username}, {email}]
    })
    // console.log(user)

    if (!user) {
        throw new ApiError(404, "User does not exist")
    }

   const isPasswordValid = await user.isPasswordCorrect(password)

   if (!isPasswordValid) {
    throw new ApiError(401, "Invalid user credentials")
    }

   const {accessToken, refreshToken} = await generateAccessAndRefereshTokens(user._id)

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

    const options = {
        httpOnly: true,
        secure: true
    }

    return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
        new ApiResponse(
            200, 
            {
                user: loggedInUser, accessToken, refreshToken
            },
            "User logged In Successfully"
        )
    )

})

//USER_LOGOUT
const logoutUser = asyncHandler(async(req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: {
                refreshToken: 1 // this removes the field from document
            }
        },
        {
            new: true
        }
    )

    const options = {
        httpOnly: true,
        secure: true
    }

    return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new ApiResponse(200, {}, "User logged Out"))
})


export { registerUser,loginUser,logoutUser }