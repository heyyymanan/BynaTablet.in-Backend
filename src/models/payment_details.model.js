import mongoose from "mongoose";

const paymentDetailsSchema = new mongoose.Schema(
    {
        order_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
            required: true
        },
        amount_paid: {
            type: Number,
            required: true
        },
        transaction_id: {
            type: String,
            required: false
        },
        paymentMethod: {
            type: String,
            enum: ["COD", "Credit Card", "Debit Card", "UPI", "Net Banking"],
            required: true
          },
        paymentStatus: {
        type: String,
        enum: ["Pending", "Paid", "Failed"],
        default: "Pending"
        },
        paymentMadeAt: {
            type: Date,
            default: Date.now
        },

    },
    { timestamps: true }
)

export const PaymentDetails = mongoose.model("PaymentDetails", paymentDetailsSchema);