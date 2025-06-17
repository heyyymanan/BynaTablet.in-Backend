import { asyncHandler } from '../utils/asyncHandler.js';
import { Order } from '../models/order.modle.js';
import { ApiError } from '../utils/apiErrors.js';
import { Cashfree, CFEnvironment } from "cashfree-pg";
import { nanoid } from 'nanoid';
import dotenv from 'dotenv';
dotenv.config();

const generateOrderId = () => {
    let order_id = "order_" + nanoid();
    return order_id;

}
const generateCustomerId = () => {
    let customer_id = "customer_" + nanoid();
    return customer_id;
}

// 🔐 Initialize Cashfree

const cashfree = new Cashfree(
    CFEnvironment.SANDBOX,
    process.env.CLIENT_ID,
    process.env.CLIENT_SECRET
);

const createOrder = asyncHandler(async (req, res) => {
    if (!req.body.order_details) {
        throw new ApiError(400, 'Missing required order details');
    }

    

    let OrderDetails;
    try {
        OrderDetails = JSON.parse(req.body.order_details);
        
    } catch (err) {
        throw new ApiError(400, 'Invalid JSON in request body');
    }

    const {
        customer_details,
        orderItems,
        shippingInfo,
        paymentMethod,
        isPaid,
        paidAt,
        order_amount,
        status,
    } = OrderDetails;

    // 🧠 Step 1: Create Order in your DB
    const newOrder = await Order.create({
        order_id: generateOrderId(),
        customer_details,
        orderItems,
        shippingInfo,
        paymentMethod,
        isPaid,
        paidAt,
        order_amount,
        status,
    });
    const createdOrder = await Order.findById(newOrder._id).select(
        '-orderItems -shippingInfo -customer_details.lastName'
    );

    // 💡 Step 2: Condition check
    if (paymentMethod === 'COD') {
        // ✅ COD: Just confirm the order without payment gateway
        return res.status(201).json({
            success: true,
            message: '🛒 COD Order placed successfully!',
            order: createdOrder,
        });
    }

    // 💳 Step 3: If paymentMethod is "online", go to Cashfree
    // if (paymentMethod === 'Online') {
    //     try {
    //         const cfOrderRequest = {
    //             order_id: newOrder.order_id,
    //             order_amount: order_amount,
    //             order_currency: 'INR',
    //             customer_details: {
    //                 customer_id: generateCustomerId(),
    //                 customer_name: customer_details.firstname,
    //                 customer_email: customer_details.customer_email,
    //                 customer_phone: customer_details.customer_phone,
    //             },
    //             order_meta: {
    //                     return_url: "https://test.cashfree.com/pgappsdemos/return.php?order_id=" + newOrder.order_id,
    //             },
    //             order_note: "",
    //         };
            
    //         const cfResponse = await cashfree.PGCreateOrder(cfOrderRequest);

    //         console.log('✅ Cashfree Order Created:', cfResponse.data);

    //         return res.status(201).json({
    //             success: true,
    //             message: '🎉 Online Order placed & Cashfree session created!',
    //             cashfree_order: cfResponse.data,
    //         });
    //     } catch (err) {
    //         console.error('❌ Cashfree SDK Error:', err.message || err);
    //         throw new ApiError(500, 'Order saved but failed to create Cashfree order');
    //     }
    // }
});

const viewOrder = asyncHandler(async (req, res) => {

    try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const orders = await Order.find({})
      .sort({ createdAt: -1 }) // most recent first
      .skip(skip)
      .limit(limit);

    const totalOrders = await Order.countDocuments();

    res.status(200).json({
      success: true,
      page,
      totalPages: Math.ceil(totalOrders / limit),
      totalOrders,
      orders,
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }

});

const confirmOrder = asyncHandler(async (req, res) => {

    try {
    const { orderId } = req.body;

    const order = await Order.find(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    order.status = "Confirmed";
    await order.save();

    res.status(200).json({ success: true, message: "Order confirmed successfully" });
  } catch (error) {
    console.error("Error confirming order:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }

});

export { createOrder,viewOrder,confirmOrder };
