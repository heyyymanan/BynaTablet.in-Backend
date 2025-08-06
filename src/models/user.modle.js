import mongoose from "mongoose";
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"

const userSchema = new mongoose.Schema(
    {
        userId: {
            type: String,
            default: "no uID"
        },
        avatar: {
            type: String,
            default: null
        },

        address: {
            firstname: { type: String, required: false, default: null },
            lastname: { type: String, required: false, default: null },
            email: { type: String, required: false, default: null },
            phone: { type: String, required: false, default: null },
            fulladdress: { type: String, required: false, default: null },
            landmark: { type: String },
            city: { type: String, required: false, default: null },
            state: { type: String, required: false, default: null },
            pincode: { type: String, required: false, default: null },
            country: { type: String, required: false, default: "India" }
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
            unique: true,
            lowercase: true,
            sparse: true // allows multiple docs to have no email
        },


        wishlist: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Product",
            }
        ],
        orders: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Order",
            }
        ],


        phone_number: {
            type: String,
            required: true,
            match: [/^[0-9]{12}$/, "Please provide a valid 12-digit phone number"],
        },


        refreshToken: {
            type: String
        }
    },
    { timestamps: true }
);


userSchema.methods.generateAccessToken = function () {

    // jwt.sign(payload(user-data), secretKey, options) -------> Generates a user-specific token

    return jwt.sign(
        {
            // Payload (From_What_User_Credentials_Token_Is_Made)

            _id: this._id,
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