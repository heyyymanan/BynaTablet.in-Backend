import { asyncHandler } from '../utils/asyncHandler.js';
import { Order } from '../models/order.model.js';
import { ApiError } from '../utils/apiErrors.js';

import { StandardCheckoutClient, Env } from 'pg-sdk-node';
import { StandardCheckoutPayRequest } from 'pg-sdk-node';
import dotenv from 'dotenv';
import { User } from '../models/user.modle.js';
import { sendEmailToCustomer, sendEmailToOwner } from './sendEmails.controller.js';
import { Product } from '../models/product.model.js';
import axios from 'axios';
dotenv.config();


const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;
const clientVersion = 1; // as per your config
const env = Env.PRODUCTION; // switch to Env.PRODUCTION on live

const phonepeClient = StandardCheckoutClient.getInstance(clientId, clientSecret, clientVersion, env);

const getStateFromPincode = async (pincode) => {
  // ✅ validation
  if (!pincode || !/^\d{6}$/.test(String(pincode))) {
    throw new Error("Invalid pincode. Must be a 6-digit number.");
  }

  const url = `https://api.postalpincode.in/pincode/${pincode}`;
  const { data } = await axios.get(url);

  if (!data || !Array.isArray(data) || data.length === 0) {
    throw new Error("No data found for this pincode.");
  }

  const result = data[0];

  if (result.Status !== "Success" || !result.PostOffice?.length) {
    throw new Error("No location found for this pincode.");
  }

  const first = result.PostOffice[0];

  return first.State;
};

// latest
const createGuestOrder = asyncHandler(async (req, res) => {
  if (!req.body.order_details) {
    throw new ApiError(400, "Missing required order details");
  }

  let OrderDetails;
  try {
    OrderDetails = JSON.parse(req.body.order_details);
  } catch (err) {
    throw new ApiError(400, "Invalid JSON in request body");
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
    order_weight,
    shipping_price,
    discount,
    bill_amount,
    courier_data,
    ETA
  } = OrderDetails;

  // ✅ Validations (basic)
  if (!Array.isArray(orderItems) || orderItems.length === 0) {
    throw new ApiError(400, "Order items missing");
  }

  const shipPhone = String(shippingInfo?.phone || "");
  const shipPincode = String(shippingInfo?.pincode || "");

  if (!shipPhone || !/^\d{10}$/.test(shipPhone)) {
    throw new ApiError(400, "Invalid phone number");
  }

  if (!shipPincode || !/^\d{6}$/.test(shipPincode)) {
    throw new ApiError(400, "Invalid pincode");
  }

  if (!shippingInfo?.fullAddress || String(shippingInfo.fullAddress).length < 10) {
    throw new ApiError(400, "Invalid address");
  }

  if (!["COD", "Online"].includes(paymentMethod)) {
    throw new ApiError(400, "Invalid payment method");
  }

  const iscod = paymentMethod === "COD";

  // ✅ user id from auth (if logged in)
  let uID = req.user?._id || null;
  let guestUserCreated = false;

  // ✅ Make address object that matches your schema
  const addressToSave = {
    firstName: shippingInfo.firstName || customer_details?.firstname || "",
    lastName: shippingInfo.lastName || customer_details?.lastname || "",
    email: shippingInfo.email || customer_details?.customer_email || "",
    phone: shipPhone,
    fullAddress: shippingInfo.fullAddress || "",
    landmark: shippingInfo.landmark || "",
    city: shippingInfo.city || "",
    state: shippingInfo.state || "",
    pincode: shipPincode,
    country: shippingInfo.country || "India",
    tag: shippingInfo.tag || "Home",
    isActive: true,
  };

  // ✅ fallback: customer details
  const safeCustomerDetails = {
    customer_id: uID ? String(uID) : "",
    firstname: customer_details?.firstname || shippingInfo.firstName || "",
    lastname: customer_details?.lastname || shippingInfo.lastName || "",
    customer_email: customer_details?.customer_email || shippingInfo.email || "",
    customer_phone: customer_details?.customer_phone || shipPhone,
  };

  // ✅ If guest checkout → create/find user by primaryPhone
  if (!uID) {
    let guestUser = await User.findOne({ primaryPhone: shipPhone });

    if (!guestUser) {
      guestUser = await User.create({
        first_name: shippingInfo.firstName || safeCustomerDetails.firstname || "Guest",
        last_name: shippingInfo.lastName || safeCustomerDetails.lastname || "",
        email: shippingInfo.email || safeCustomerDetails.customer_email || "", // sparse unique so ok
        primaryPhone: shipPhone, // ✅ unique login identity
        phoneNumbers: [shipPhone], // optional
        isGuest: true,
        addresses: [addressToSave], // ✅ save first address
      });

      guestUserCreated = true;
    } else {
      // ✅ Keep extra phone in phoneNumbers[] (even if same, addToSet safe)
      await User.updateOne(
        { _id: guestUser._id },
        {
          $addToSet: {
            phoneNumbers: shipPhone,
            addresses: addressToSave,
          },
        }
      );
    }

    uID = guestUser._id;
    safeCustomerDetails.customer_id = String(uID);
  } else {
    // ✅ Logged-in user → store address + store extra phone if different
    const loggedUser = await User.findById(uID).select("primaryPhone phoneNumbers");

    if (loggedUser) {
      const loginPhone = String(loggedUser.primaryPhone || "");

      const updateOps = {
        $addToSet: {
          addresses: addressToSave,
        },
      };

      // ✅ if checkout phone differs from login phone → store as extra
      if (shipPhone && loginPhone && shipPhone !== loginPhone) {
        updateOps.$addToSet.phoneNumbers = shipPhone;
      }

      await User.updateOne({ _id: uID }, updateOps);
    }
  }

  // ✅ Create order (now userId is ALWAYS set)
  let newOrder;
  try {
    newOrder = await Order.create({
      userId: uID,
      customer_details: safeCustomerDetails,
      orderItems,
      shippingInfo,
      paymentMethod,
      isCOD: iscod,
      isPaid: Boolean(isPaid),
      paidAt: paidAt || null,
      order_amount,
      status: status || "Pending",
      order_weight,
      bill_amount,
      courier_data,
      ETA,
      shipping_price,
      discount,
    });

    // ✅ push order into user always
    await User.findByIdAndUpdate(
      uID,
      { $push: { orders: newOrder._id } },
      { new: true }
    );
  } catch (err) {
    console.error("❌ DB Order Creation Error:", err);
    throw new ApiError(500, "Failed to create order in database");
  }

  const createdOrder = await Order.findById(newOrder._id).select("-orderItems -shippingInfo");

  
  
  // ✅ COD flow
  if (paymentMethod === "COD") {
    // ✅ Send owner email
    try {
      sendEmailToOwner(createdOrder.orderId);
      sendEmailToCustomer(createdOrder.orderId);
    } catch (e) {
      console.log("⚠️ sendEmailToOwner / sendEmailToCustomer failed:", e?.message);
    }
    return res.status(201).json({
      success: true,
      guestUserCreated,
      order: createdOrder,
    });
  }

  // ✅ Online Payment via PhonePe SDK
  if (paymentMethod === "Online") {
    try {
      const redirectUrl = `https://bynatablet.in/payment-pending?orderId=${newOrder.orderId}`;

      const sdkRequest = StandardCheckoutPayRequest.builder()
        .merchantOrderId(newOrder.orderId)
        .amount(order_amount * 100)
        .redirectUrl(redirectUrl)
        .build();

      const response = await phonepeClient.pay(sdkRequest);

      return res.status(201).json({
        success: true,
        guestUserCreated,
        message: "🎉 Online Order placed & PhonePe checkout URL created!",
        order: createdOrder,
        phonepe_checkout_url: response.redirectUrl,
      });
    } catch (err) {
      console.error("❌ PhonePe SDK Error:", err.message || err);
      throw new ApiError(500, "Order saved but failed to create PhonePe checkout session");
    }
  }

  return res.status(201).json({
    success: true,
    guestUserCreated,
    order: createdOrder,
  });
});


// quick checkout
const orderShprcktWebhook = asyncHandler(async (req, res) => {
  // ✅ 1) Validate payload
  if (!req.body || Object.keys(req.body).length === 0) {
    throw new ApiError(400, "Missing required order details");
  }

  // ✅ 2) Handle both JSON string & object
  let OrderDetails = req.body;
  console.log(OrderDetails)

  if (typeof req.body === "string") {
    try {
      OrderDetails = JSON.parse(req.body);
    } catch (err) {
      throw new ApiError(400, "Invalid JSON in request body");
    }
  }
  // console.log(OrderDetails)

  const billing = OrderDetails.billing_address || {};
  const shipping = OrderDetails.shipping_address || {};

  // ✅ 3) Extract customer phone
  const rawPhone = billing.phone || shipping.phone; // shiprocket gives 10 digits
  if (!rawPhone) {
    throw new ApiError(400, "Customer phone missing in Shiprocket webhook payload");
  }

  // ✅ 4) Convert phone to 12-digit phone_number (India)
  // Your schema requires exactly 12 digits
  let phone_number = String(rawPhone).trim();

  // If already has country code (like 9180...), keep it
  if (phone_number.length === 10) phone_number = "91" + phone_number;

  if (!/^[0-9]{12}$/.test(phone_number)) {
    throw new ApiError(
      400,
      `Invalid phone_number format after conversion: ${phone_number}`
    );
  }

  // ✅ 5) Customer name mapping
  const firstName =
    billing.first_name || shipping.first_name || billing.name?.split(" ")?.[0] || "Not Recieved";

  const lastName =
    billing.last_name ||
    shipping.last_name ||
    billing.name?.split(" ")?.slice(1)?.join(" ") ||
    "-";


  // ✅ 6) shippingInfo mapping (Order schema requires these as required)
  const shippingInfo = {
    firstName: shipping.first_name || billing.first_name || firstName,
    lastName: shipping.last_name || billing.last_name || lastName,
    email: "",

    // keep shipping phone in 10 digits OR 12 digits? (your Order schema doesn't validate)
    phone: String(rawPhone),

    fullAddress: `${shipping.address1 || billing.address1 || ""} ${shipping.address2 || billing.address2 || ""
      }`.trim(),

    landmark: shipping.address2 || billing.address2 || "",
    city: shipping.city || billing.city || "",
    state: shipping.state || billing.state || await getStateFromPincode(shipping.zip || billing.zip) || "Unknown",
    pincode: shipping.zip || billing.zip || "",
    country: shipping.country || billing.country || "",
  };

  // ✅ 7) customer_details mapping
  const customer_details = {
    customer_id: "",
    firstname: firstName,
    lastname: lastName,
    customer_email: "",
    customer_phone: String(rawPhone),
  };

  // ✅ 8) Find/Create user using phone_number
  let user = await User.findOne({ phone_number });

  if (!user) {
    user = await User.create({
      first_name: firstName,
      last_name: lastName,
      phone_number,
      email: undefined, // sparse unique safe
      addresses: [shippingInfo],
    });
  }

  // ✅ 9) Map order amount
  const totalPrice = Number(OrderDetails.total_price || 0);
  const shippingPrice = Number(OrderDetails.shipping_price || 0);
  const discount = Number(OrderDetails.total_discount || 0);
  const tax = Number(OrderDetails.tax || 0);

  const bill_amount = totalPrice;
  const order_amount = totalPrice + shippingPrice + 50 + tax - discount; //50 is for cod

  // ✅ 10) Status mapping
  const stage = (OrderDetails.latest_stage || "").toUpperCase();
  let status = "Pending";

  if (stage === "ORDER_PLACED") status = "Pending";
  if (stage === "SHIPPED") status = "Shipped";
  if (stage === "DELIVERED") status = "Delivered";
  if (stage === "CANCELLED" || stage === "CANCELED") status = "Canceled";

  // ✅ 11) Payment method mapping (your payload doesn't give it)
  const paymentMethod = "COD";
  const isCOD = paymentMethod === "COD";
  const isPaid = paymentMethod === "Online";
  const paidAt = isPaid ? new Date() : null;

  // ✅ 12) Map items => orderItems using shiprocket ids
  const incomingItems = Array.isArray(OrderDetails.items) ? OrderDetails.items : [];
  if (incomingItems.length === 0) {
    throw new ApiError(400, "Order items missing in Shiprocket webhook payload");
  }

  const orderItems = [];

  for (const item of incomingItems) {
    const shiprocketProductId = Number(item.product_id);
    const shiprocketVariantId = Number(item.variant_id);

    if (!shiprocketProductId || !shiprocketVariantId) {
      throw new ApiError(400, "Item product_id or variant_id missing from webhook items");
    }

    // ✅ Product match (product.shiprocket_id)
    const product = await Product.findOne({ shiprocket_id: shiprocketProductId });

    if (!product) {
      throw new ApiError(
        404,
        `Product not found for shiprocket_id: ${shiprocketProductId} (${item.name})`
      );
    }

    // ✅ Variant match (variants.shiprocket_variant_id)
    const variant = product.variants?.find(
      (v) => Number(v.shiprocket_variant_id) === shiprocketVariantId
    );

    if (!variant) {
      throw new ApiError(
        404,
        `Variant not found for shiprocket_variant_id: ${shiprocketVariantId} in product ${product.name}`
      );
    }

    orderItems.push({
      name: item.title || item.name || product.name,
      quantity: Number(item.quantity || 1),
      price: Number(item.price || variant.price || 0),
      variantSku: variant.sku,
      size: variant.size,
      productId: product._id,
    });
  }

  // ✅ 13) Calculate order weight (optional)
  let order_weight = 0;
  for (const oi of orderItems) {
    const product = await Product.findById(oi.productId).select("variants");
    const variant = product?.variants?.find((v) => v.sku === oi.variantSku);
    const w = Number(variant?.weight || 0);
    order_weight += w * oi.quantity;
  }

  // ✅ 14) Create Order
  let newOrder;
  try {
    newOrder = await Order.create({
      userId: user._id,
      customer_details,
      orderItems,
      shippingInfo,

      paymentMethod,
      isCOD,
      isPaid,
      paidAt,

      order_amount,
      shipping_price: shippingPrice,
      status,
      order_weight,

      tracking_link: OrderDetails.tracking_link || null,
      tracking_id: OrderDetails.tracking_id || null,
      shipment_id: OrderDetails.shipment_id || null,
    });
  } catch (err) {
    console.error("❌ DB Order Creation Error:", err);
    throw new ApiError(500, "Failed to create order in database");
  }

  // ✅ 15) Add order to user.orders (since your schema has orders[])
  try {
    await User.findByIdAndUpdate(
      user._id,
      {
        $addToSet: { addresses: shippingInfo },
        $push: { orders: newOrder._id },
      },
      { new: true }
    );
  } catch (err) {
    console.error("❌ User Update Error:", err);
    // don't fail webhook
  } finally {
    sendEmailToOwner(newOrder.orderId)
  }

  // ✅ 16) Respond
  return res.status(200).json({
    success: true,
    message: "✅ Shiprocket webhook order saved successfully",
    orderId: newOrder.orderId,
    dbOrder: newOrder,
  });
});


// require login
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

  const iscod = OrderDetails.paymentMethod === "COD" ? "true" : "false";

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

    newOrder = await Order.create({
      userId: uID,
      customer_details,
      orderItems,
      shippingInfo,
      paymentMethod,
      isCOD: iscod,
      isPaid,
      paidAt,
      order_amount,
      status,
      order_weight
    });


    await User.findByIdAndUpdate(
      uID,
      {
        $addToSet: { addresses: shippingInfo } // adds only if not duplicate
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
    const integrated_number = process.env.integrated_number;
    const phoneNumbers = ['91' + createdOrder.customer_details.customer_phone];
    // const result = sendWhatsappMessage(authKey, phoneNumbers, integrated_number, createdOrder.customer_details, createdOrder.orderNum);
    // console.log(result) //send confirmation msg
    await sendEmailToOwner(createdOrder.orderId)
    await sendEmailToCustomer(createdOrder.orderId)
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
        .amount(order_amount * 100)
        .redirectUrl(redirectUrl)
        .build();

      const response = await phonepeClient.pay(sdkRequest);
      console.log(response.redirectUrl)


      sendEmailToOwner(createdOrder.orderId)
      sendEmailToCustomer(createdOrder.orderId)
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

const deleteOrderById = asyncHandler(async (req, res) => {
  const { _id } = req.params;

  console.log(_id)

  if (!_id) {
    throw new ApiError(400, "Order _id is required");
  }

  const deleted = await Order.findByIdAndDelete(_id)

  if (!deleted) {
    throw new ApiError(404, "Order not found");
  }

  return res.status(200).json({ success: true, message: "Order Deleted successfully" });
});

export { createOrder, viewOrder, confirmOrder, orderShprcktWebhook, createGuestOrder, deleteOrderById };
