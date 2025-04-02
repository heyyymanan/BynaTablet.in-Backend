import mongoose from "mongoose";
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"

const userSchema = new mongoose.Schema(
    {
        avatar: {
            type: String, 
            default: "No_Avatar_Defined"
        },

        first_name: {
            type: String,
            trim: true,
            index: true,
            required: true,
        },

        last_name: {
            type: String,
            trim: true,
            index: true,
            required: true,
        },

        email: {
            type: String,
            unique: [true, "Please Enter Your Email."],
            lowercase: true,
            required: true,
        },

        password: {
            type: String,
            required: true,
        },

        phone_number: {
            type: Number,
            required: true,
        },

        refreshToken: {
            type: String
        }
    }, 
    { timestamps: true }
);


userSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();

    this.password = await bcrypt.hash(this.password, 10)
    next()
})

userSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password)
}

userSchema.methods.generateAccessToken = function () {

    // jwt.sign(payload(user-data), secretKey, options) -------> Generates a user-specific token

    return jwt.sign(
        {
            // Payload (From_What_User_Credentials_Token_Is_Made)

            _id: this._id,
            email: this.email,
            first_name: this.first_name,
            last_name: this.last_name
        },

        // Secret_key_to_encode_token

        process.env.ACCESS_TOKEN_SECRET,

        // Extra_options
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY
        }
    )
}
userSchema.methods.generateRefreshToken = function () {
    return jwt.sign(
        {
            _id: this._id,
            email: this.email,
            first_name: this.first_name,
            last_name: this.last_name

        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY
        }
    )
}

export const User = mongoose.model("User", userSchema)