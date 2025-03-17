import mongoose, {Schema} from "mongoose";

const userSchema = new mongoose.Schema(
    {
        username: {
            Type: String,
            required: true,
            lowercase: true,
            unique: [true, "User Name Must Be Unique."]
        },

        fullName: {
            type: String,
            required: true,
            trim: true,
            index: true
        },

        email: {
            Type: String,
            required: true,
            lowercase: true,
            unique: [true, "Please Enter Your Email."]
        },

        password: {
            Type: String,
            required: true,
        },

        refreshToken: {
            type: String
        }
    }, { timestamps: true })

userSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();

    this.password = await bcrypt.hash(this.password, 10)
    next()
})

userSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password)
}

userSchema.methods.generateAccessToken = function () {
    return jwt.sign(
        {
            _id: this._id,
            email: this.email,
            username: this.username,
            fullName: this.fullName
        },
        process.env.ACCESS_TOKEN_SECRET,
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