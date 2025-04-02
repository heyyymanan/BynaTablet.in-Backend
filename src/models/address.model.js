import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
    {
        user_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        first_name: {
            type: String,//to be used in the address label  
            required: true,
        },
        last_name: {
            type: String,//to be used in the address label  
            required: true,
        },
        address_line_full: {
            type: String,
            required: true,
        },
        landmark: {
            type: String,
            required: false,
        },
        country: {
            type: String,
            required: true,
        },
        state: {
            type: String,
            required: true,
        },
        postal_code: {
            type: String,
            required: true,
        },
        city: {
            type: String,
            required: true,
        },
        phone_number: {
            type: String,
            required: true,
        },
    },
    { timestamps: true }
);

export const Address = mongoose.model("Address", addressSchema);


