import mongoose from "mongoose";

const product = new mongoose.Schema(
    {
        name:{
            type:String,
            required:true
        },
        description:{
            type:String,
            required:true,
        },
        summary:{
            type:String,
            required:false
        },
        image:{
            type:String,
            required:true
        },
        category:{
            type: mongoose.Schema.Types.ObjectId,
            ref:"Cateogory",
            required:true
        }

    }, {timestamps:true}
)

export const Product = mongoose.model("Product", product);