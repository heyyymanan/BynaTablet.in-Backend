import mongoose from "mongoose";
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

        addresses: [{
            firstName: { type: String, required: false, default: "" },
            lastName: { type: String, required: false, default: "" },
            email: {
                type: String,
                required: false,
                default: "",
                match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email format']
            },
            phone: {
                type: String,
                required: false,
                default: "",
            },
            fullAddress: { type: String, required: false, default: "" },
            landmark: { type: String, required: false, default: "" },
            city: { type: String, required: false, default: "" },
            state: { type: String, required: false, default: "" },
            pincode: {
                type: String,
                required: false,
                default: "",
                match: [/^\d{6}$/, 'Invalid Indian pincode']
            },
            country: { type: String, required: false, default: "India" },
            tag: { type: String, enum: ['Home', 'Work', 'Other'], default: 'Home' },
            isActive: { type: Boolean, default: true },
        }],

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


        // ✅ Login phone: always unique
        primaryPhone: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },

        // ✅ Extra phones: NOT unique globally
        phoneNumbers: {
            type: [String],
            default: [],
        },


        isGuest: {
            type: Boolean,
            default: false,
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

        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY
        }
    )
}

export const User = mongoose.model("User", userSchema)