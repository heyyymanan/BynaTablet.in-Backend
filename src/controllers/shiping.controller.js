import axios from "axios";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Order } from "../models/order.modle.js";
import moment from 'moment';

let shipRcktToken;

// Properly await the token generation
const generateShpRcktToken = async () => {
    try {
        const response = await axios({
            method: 'post',
            maxBodyLength: Infinity,
            url: 'https://apiv2.shiprocket.in/v1/external/auth/login',
            headers: {
                'Content-Type': 'application/json'
            },
            data: JSON.stringify({
                email: process.env.SHIPRKT_EMAIL,
                password: process.env.SHIPRKT_PWD
            })
        });

        shipRcktToken = response.data.token;
    } catch (error) {
        console.error("Failed to generate Shiprocket token:", error.message);
        throw new Error("Authentication with Shiprocket failed");
    }
};

const listAvailableCouriers = asyncHandler(async (req, res) => {
    // Destructure from req.body
    // console.log(req.body)
    const { pickup_postcode, delivery_postcode, cod, weight } = req.body;

    if (!pickup_postcode || !delivery_postcode || !weight) {
        return res.status(400).json({ message: "Missing required fields" });
    }

    // Ensure token is generated before request
    await generateShpRcktToken();

    try {
        const response = await axios({
            method: 'get',
            url: `https://apiv2.shiprocket.in/v1/external/courier/serviceability/?pickup_postcode=${pickup_postcode}&delivery_postcode=${delivery_postcode}&weight=${weight}&cod=${cod}`,

            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + shipRcktToken
            },
        });
        // console.log(response.data)
        res.json(response.data);
    } catch (error) {
        console.error("Failed to fetch courier list:", error.message);
        res.status(500).json({ message: "Failed to fetch courier list", error: error.message });
    }
});

const createShipment = asyncHandler(async (req, res) => {

    const { selectedOrderId, selectedCourier } = req.body;

    if (!selectedOrderId || !selectedCourier) {
        return res.status(400).json({ message: "Missing required fields" });
    }

    const order_placer = await Order.findOne({ orderId: selectedOrderId });

    if (!order_placer) {
        return res.status(404).json({ success: false, message: "Order not found" });
    }

    const transformedOrderItems = order_placer.orderItems.map(item => ({
        name: item.name,
        sku: item.variantSku,              
        units: item.quantity,              
        selling_price: item.price.toString(), 
        discount: "",                      
        tax: "",                           
        hsn: ""                        
    }));


    const data = JSON.stringify({
        "order_id": order_placer.orderId,
        "order_date": moment(order_placer.createdAt).format("YYYY-MM-DD HH:mm"),
        "pickup_location": "Primary", // hard coded for UDAIPUR
        "channel_id": "7137935",
        "billing_customer_name": order_placer.customer_details.firstname,
        "billing_last_name": order_placer.customer_details.lastname,
        "billing_address": order_placer.shippingInfo.fulladdress,
        "billing_address_2": order_placer.shippingInfo.landmark || "",
        "billing_city": order_placer.shippingInfo.city,
        "billing_pincode": order_placer.shippingInfo.pincode,
        "billing_state": order_placer.shippingInfo.state,
        "billing_country": order_placer.shippingInfo.country,
        "billing_email": order_placer.customer_details.customer_email,
        "billing_phone": order_placer.customer_details.customer_phone,
        "shipping_is_billing": true,
        "order_items": transformedOrderItems,                         
        "payment_method": order_placer.paymentMethod,
        "sub_total": order_placer.order_amount,

        "length": 10,                                                 // FIX THESE !
        "breadth": 15,                                                //
        "height": 20,                                                 //
        "weight": 2.5                                                 //
    });

    // console.log(data)

    // Ensure token is generated before request
    await generateShpRcktToken();


    try {
        const res = await axios({
            method: 'post',
            maxBodyLength: Infinity,
            url: 'https://apiv2.shiprocket.in/v1/external/orders/create/adhoc',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + shipRcktToken
            },
            data: data
        })

        // console.log(res.data);
        // console.log(res.data.data.data);

    } catch (error) {
        console.error("Failed to Create Order", error.message);
        res.status(500).json({ message: "Failed to Create Order", error: error.message });
    }


});

export { generateShpRcktToken, listAvailableCouriers, createShipment };
