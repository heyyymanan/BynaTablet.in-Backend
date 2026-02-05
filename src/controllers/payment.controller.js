import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiErrors.js";
import { StandardCheckoutClient, Env } from "pg-sdk-node";
import dotenv from "dotenv";
import { Order } from "../models/order.model.js";
import { sendWhatsappMessage } from "../controllers/msg91.controller.js";
import { sendEmailToCustomer, sendEmailToOwner } from "./sendEmails.controller.js";

dotenv.config();

const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;
const clientVersion = 1;
const env = Env.PRODUCTION;

const client = StandardCheckoutClient.getInstance(clientId, clientSecret, clientVersion, env);

const verifyPayment = asyncHandler(async (req, res) => {
    const { merchantOrderId, raw } = req.query;

    if (!merchantOrderId) {
        throw new ApiError(400, "Missing merchantOrderId in query");
    }

    try {
        // Fetch status from PhonePe
        const response = await client.getOrderStatus(merchantOrderId);
        const paymentState = response?.state || "UNKNOWN";
        const transactionId = response?.transactionId || null;

        // Find the order in DB
        const order = await Order.findOne({ orderId: merchantOrderId });

        if (!order) {
            throw new ApiError(404, "Order not found in database");
        }

        // Update based on payment status
        if (paymentState === "COMPLETED") {
            order.isPaid = true;
            order.paidAt = new Date();
            await order.save();

            //MSG_91
            const authKey = process.env.MSG91_AUTH_KEY;
            const integrated_number = process.env.integrated_number;
            const phoneNumbers = ['91' + order.customer_details.customer_phone];
            // const result=sendWhatsappMessage(authKey, phoneNumbers, integrated_number,order.customer_details, order.orderNum);
            // console.log(result) //send confirmation msg

            if (raw === "true") {

                try {
                    sendEmailToOwner(merchantOrderId);
                    sendEmailToCustomer(merchantOrderId);
                } catch (e) {
                    console.log("⚠️ sendEmailToOwner / sendEmailToCustomer failed:", e?.message);
                }

                return res.status(200).json({ paymentStatus: "COMPLETED", orderId: merchantOrderId, transactionId });
            }



            return res.redirect(`https://bynatablet.in/order-success?orderId=${merchantOrderId}`);
        }

        else if (paymentState === "PENDING") {

            if (raw === "true") {
                return res.status(200).json({ paymentStatus: "PENDING", orderId: merchantOrderId });
            }

            return res.redirect(`https://bynatablet.in/payment-pending?orderId=${merchantOrderId}`);
        }

        else {

            await order.deleteOne();

            if (raw === "true") {
                return res.status(200).json({ paymentStatus: "FAILED", orderId: merchantOrderId });
            }

            return res.redirect(`https://bynatablet.in/payment-failed?orderId=${merchantOrderId}`);
        }

    } catch (error) {
        console.error("❌ Error verifying payment:", error?.message || error);

        if (raw === "true") {
            return res.status(500).json({ error: "Payment verification failed" });
        }

        throw new ApiError(500, "Payment verification failed");
    }
});

export { verifyPayment };
