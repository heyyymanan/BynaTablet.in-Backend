import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const adminSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },

        email: { type: String, required: true, unique: true, lowercase: true },

        password: { type: String, required: true },

        role: { type: String, enum: ["admin", "employee"], default: "employee" },

        refreshToken: { type: String }, // store current refresh token

    },
    { timestamps: true }
);

// Hash password before saving
adminSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
});

// Compare password
adminSchema.methods.comparePassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

// Generate Access Token
adminSchema.methods.generateAccessToken = function () {
    return jwt.sign(
        { id: this._id, role: this.role, email: this.email },
        process.env.ACCESS_TOKEN_SECRET,
        { expiresIn: process.env.ACCESS_TOKEN_EXPIRY }
    );
};

// Generate Refresh Token
adminSchema.methods.generateRefreshToken = function () {
    return jwt.sign(
        { id: this._id,role: this.role},
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRY }
    );
};

export const Admin = mongoose.model("Admin", adminSchema);
