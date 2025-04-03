import mongoose from "mongoose";

const wishlistSchema = new mongoose.Schema(
    {
        user_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        products: [
            {
                product_id: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Product",
                    required: true
                }
            }
        ]
    },
    { timestamps: true }
)

export const Wishlist = mongoose.model("Wishlist", wishlistSchema);