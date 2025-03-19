import { asyncHandler } from "../utils/asyncHandler.js"
import  ApiError  from "../utils/apiErrors.js"
import { User } from "../models/user.modle.js"
import {uploadOnCloudinary} from "../utils/cloudinary.js"
import ApiResponse from "../utils/apiResponse.js"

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


export { registerUser }