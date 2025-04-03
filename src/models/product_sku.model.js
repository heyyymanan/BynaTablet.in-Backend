import mongoose from "mongoose";

const productSkuSchema = new mongoose.Schema(
    {
        product_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true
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
        size_attribute_id: { 
            type: mongoose.Schema.Types.ObjectId,
            ref: 'ProductAttribute',
            required: true 
        },
        

    }, { timestamps: true }
)

export const ProductSku = mongoose.model("ProductSku", productSkuSchema);