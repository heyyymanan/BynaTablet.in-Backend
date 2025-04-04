import mongoose from "mongoose";

const productSkuSchema = new mongoose.Schema(
    {
        product_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true
        },
        
        

    }, { timestamps: true }
)

export const ProductSku = mongoose.model("ProductSku", productSkuSchema);