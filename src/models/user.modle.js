import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        username:{
            Type: String,
            required:true,
            lowercase:true,
            unique:[true,"User Name Must Be Unique."]
        },
        
        email:{
            Type: String,
            required:true,
            lowercase:true,
            unique:[true,"Please Enter Your Email."]
        },

        password:{
            Type: String,
            required:true,
        }
    }
    ,{timestamps:true})

export const User = mongoose.model("User",userSchema)