import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
    {
        
        name:{
            type:String,
            required:true
        },
        description:{
            type:String,
            required:true,
        },
        image:{
            type:String,
            required:true
        },
        category:{
            type: String,
            ref:"Cateogory",
            required:true
        },
        sku: {
            type: String,
            required: false,
            unique: true
        },
        price: {
            type: Number,
            required: true
        },
        stock: {
            type: Number,
            required: false
        },
        sizes: { 
            type: [String],
            required: true 
        },

    }, {timestamps:true}
)

export const Product = mongoose.model("Product", productSchema);