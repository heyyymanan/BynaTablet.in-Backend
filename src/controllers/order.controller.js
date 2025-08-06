import { asyncHandler } from '../utils/asyncHandler.js';
import { Order } from '../models/order.model.js';
import { ApiError } from '../utils/apiErrors.js';
import { nanoid } from 'nanoid';
import { StandardCheckoutClient, Env } from 'pg-sdk-node';
import { StandardCheckoutPayRequest } from 'pg-sdk-node';
import dotenv from 'dotenv';
import { sendWhatsappMessage } from './msg91.controller.js';
import { User } from '../models/user.modle.js';
dotenv.config();


const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;
const clientVersion = 1; // as per your config
const env = Env.PRODUCTION; // switch to Env.PRODUCTION on live

const phonepeClient = StandardCheckoutClient.getInstance(clientId, clientSecret, clientVersion, env);

// Inside your controller

const createOrder = asyncHandler(async (req, res) => {
  if (!req.body.order_details || !req.user) {
    throw new ApiError(400, 'Missing required order details');
  }

  let OrderDetails;
  try {
    OrderDetails = JSON.parse(req.body.order_details);
  } catch (err) {
    throw new ApiError(400, 'Invalid JSON in request body');
  }

  const uID = req.user._id;

  const {
    customer_details,
    orderItems,
    shippingInfo,
    paymentMethod,
    isPaid,
    paidAt,
    order_amount,
    status,
    order_weight
  } = OrderDetails;

  let newOrder;
  try {
    // 🛒 Step 1: Create order
    newOrder = await Order.create({
      userId: uID,
      customer_details,
      orderItems,
      shippingInfo,
      paymentMethod,
      isPaid,
      paidAt,
      order_amount,
      status,
      order_weight: null
    });

    // 🏠 Step 2: Update user's address with shippingInfo
    await User.findByIdAndUpdate(
      uID,
      {
        $set: {
          address: shippingInfo
        }
      },
      { new: true }
    );

  } catch (err) {
    console.error("❌ DB Order Creation Error:", err);
    throw new ApiError(500, "Failed to create order in database");
  }

  // ✅ Final Step: Return created order summary
  const createdOrder = await Order.findById(newOrder._id).select(
    '-orderItems -shippingInfo -customer_details'
  );

    // 💡 Step 2: Payment Mode Check
    if (paymentMethod === 'COD') {
        const authKey = process.env.MSG91_AUTH_KEY;
                    const integrated_number=process.env.integrated_number;
                    const phoneNumbers = ['91'+createdOrder.customer_details.customer_phone];            
                    const result=sendWhatsappMessage(authKey, phoneNumbers, integrated_number,createdOrder.customer_details,createdOrder.orderNum);
                    console.log(result) //send confirmation msg
        return res.status(201).json({
            success: true,
            order: createdOrder,
        });
    }

    // 💳 Step 3: Online Payment via PhonePe SDK
    if (paymentMethod === 'Online') {
      
        try {
            const redirectUrl = `https://bynatablet.in/payment-pending?orderId=${newOrder.orderId}`;
            const sdkRequest = StandardCheckoutPayRequest.builder()
                .merchantOrderId(newOrder.orderId)
                .amount(order_amount*100) 
                .redirectUrl(redirectUrl)
                .build();

            const response = await phonepeClient.pay(sdkRequest);
            console.log(response)

            return res.status(201).json({
                success: true,
                message: '🎉 Online Order placed & PhonePe checkout URL created!',
                order: createdOrder,
                phonepe_checkout_url: response.redirectUrl,
            });
        } catch (err) {
            console.error("❌ PhonePe SDK Error:", err.message || err);
            throw new ApiError(500, 'Order saved but failed to create PhonePe checkout session');
        }
    }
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
