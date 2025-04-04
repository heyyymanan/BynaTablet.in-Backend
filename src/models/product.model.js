import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
    {
        p_id:{
            type:String,
            required:true,
            unique:true
        },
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
            type: mongoose.Schema.Types.ObjectId,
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
            type: Array,
            required: true 
        },

    }, {timestamps:true}
)

export const Product = mongoose.model("Product", productSchema);