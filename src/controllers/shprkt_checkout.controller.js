import crypto from "crypto";
import { asyncHandler } from "../utils/asyncHandler.js";
import axios from "axios";
import { nanoid } from "nanoid";



export const generateAccessToken = asyncHandler(async (req, res) => {
    try {
        const cartItems = req.body.cart_data?.items || [];

        if (!cartItems.length) {
            return res.status(400).json({ message: "Cart items missing" });
        }

        const oId = nanoid() // not used anywhere just to redirect

        // console.log("🛒 Cart Data:", cartItems);

        // ✅ Prepare the payload with all items dynamically
        const messageObject = {
            cart_data: {
                items: cartItems.map(item => ({
                    variant_id: `${item.variant_id}`,
                    quantity: item.quantity,
                }))
            },
            redirect_url: `https://bynatablet.in/order-success?orderId=${oId}`,
            timestamp: new Date().toISOString(),
        };

        const message = JSON.stringify(messageObject);

        // console.log(message)

        // ✅ Generate HMAC-SHA256 signature
        const signature = crypto
            .createHmac("sha256", process.env.SHIPROCKET_SECRET_KEY)
            .update(message)
            .digest("base64");

        // console.log("🔐 HMAC-SHA256 Signature:", signature);

        // ✅ Send request to Shiprocket API
        const config = {
            method: "post",
            maxBodyLength: Infinity,
            url: "https://checkout-api.shiprocket.com/api/v1/access-token/checkout",
            headers: {
                "X-Api-Key": process.env.SHIPROCKET_API_KEY,
                "X-Api-HMAC-SHA256": signature,
            },
            data: messageObject,
        };

        const response = await axios(config);

        // console.log("✅ Shiprocket Response:", response.data);

        if(response.data?.ok){

            return res.status(200).json({
                success: true,
                data: {
                    token: response.data.result.token,   // from Shiprocket
                }
            });
        }
            
    } catch (error) {
        console.error("❌ Error generating token:", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to generate access token",
            error: error.response?.data || error.message,
        });
    }
});
