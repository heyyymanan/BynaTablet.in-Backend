import nodemailer from "nodemailer";
import { Order } from "../models/order.model.js";

export const sendEmailToOwner = async (orderId) => {
  // Fetch order from DB
  const order = await Order.findOne({ orderId }).lean();

  if (!order) {
    throw new Error("Order not found");
  }

  // Extract info from order
  const {
    customer_details,
    shippingInfo,
    orderItems,
    order_amount,
    paymentMethod
  } = order;

  const customerName = `${shippingInfo.firstName} ${shippingInfo.lastName}`;
  const customerEmail = shippingInfo.email || customer_details.customer_email || "";
  const customerPhone = shippingInfo.phone || customer_details.customer_phone;
  const customerAddress = `${shippingInfo.fullAddress}, ${shippingInfo.landmark ? shippingInfo.landmark + ', ' : ''}${shippingInfo.city}, ${shippingInfo.state} - ${shippingInfo.pincode}, ${shippingInfo.country}`;

  try {
    // Setup transporter
    const transporter = nodemailer.createTransport({
      host: "smtp.hostinger.com",
      port: 465,
      secure: true,
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS,
      },
    });

    // Build items table
    const itemsHtml = orderItems
      .map(
        (item) => `
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${item.name}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${item.quantity}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">₹${item.price}</td>
        </tr>
      `
      )
      .join("");

    // Email HTML template
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; background: #f9f9f9; padding: 20px;">
        <div style="max-width: 600px; margin: auto; background: #fff; padding: 20px; border-radius: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          <h2 style="color: #333; text-align: center;font-family:serif">📦 New Order Received 📦</h2>
          <p style="font-size: 16px; color: #555;">Hello Jyoti Sir, Congratulations!</p>
          <p style="font-size: 16px; color: #555;">You’ve got a new order with the following details:</p>
          
          <p><strong>Order ID:</strong> ${orderId}</p>
          <p><strong>Customer:</strong> ${customerName} Email:${customerEmail}</p>
          <p><strong>Phone:</strong> ${customerPhone}</p>
          <p><strong>Address:</strong> ${customerAddress}</p>
          <p><strong>Payment Method:</strong> ${paymentMethod}</p>

          <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
            <thead>
              <tr style="background: #84cc16; color: white;">
                <th style="padding: 10px; border: 1px solid #ddd;">ITEM</th>
                <th style="padding: 10px; border: 1px solid #ddd;">QTY</th>
                <th style="padding: 10px; border: 1px solid #ddd;">PRICE</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <h3 style="margin-top: 20px; color: #333;">Total: ₹${order_amount}</h3>

          <p style="font-size: 14px; color: #777; margin-top: 30px;">
            This is an automated email from your shop system @BynaTablet.in.
          </p>
        </div>
      </div>
    `;

    // Send email to business owner
    await transporter.sendMail({
      from: `"Admin Panel" <${process.env.MAIL_USER}>`,
      to: `${process.env.NODE_ENV!='dev'?'shreejiremedies25@gmail.com':''},mananindia5@gmail.com`,
      subject: `🛒 New Order #${orderId} Received`,
      html: htmlContent,
    });

    console.log(`New order email sent to owner for Order ID: ${orderId}`);
    return true;
  } catch (err) {
    console.error("Error sending new order email:", err);
    throw new Error("Failed to send email");
  }
};


export const sendEmailToCustomer = async (orderId) => {
  const order = await Order.findOne({ orderId }).lean();


  if (!order) throw new Error("Order not found");

  const {
    shippingInfo,
    customer_details,
    orderItems,
    bill_amount,
    discount,
    shipping_price,
    order_amount,
    paymentMethod,
    createdAt,
  } = order;

  const customerName = `${shippingInfo?.firstName || customer_details?.firstname || ""} ${shippingInfo?.lastName || customer_details?.lastname || ""
    }`.trim();

  const customerEmail = shippingInfo?.email || customer_details?.customer_email || "";
  if (!customerEmail) throw new Error("Customer email not found");

  const customerPhone = order.customer_details.customer_phone || order.shippingInfo.phone;

  const formattedDate = createdAt
    ? new Date(createdAt).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    : new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const customerAddress = `${shippingInfo.fullAddress}${shippingInfo.landmark ? ", " + shippingInfo.landmark : ""
    }, ${shippingInfo.city}, ${shippingInfo.state} - ${shippingInfo.pincode}, ${shippingInfo.country}`;

  const safeDiscount = discount || 0;
  const safeShipping = shipping_price || 0;
  const safeBill = bill_amount || order_amount;

  try {
    const transporter = nodemailer.createTransport({
      host: "smtp.hostinger.com",
      port: 465,
      secure: true,
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS,
      },
    });

    // Items UI (like your design)
    const itemsHtml = orderItems
      .map(
        (item) => `
        <tr>
          <td style="padding: 14px 12px; border-bottom: 1px solid #eaeaea;">
            <div style="font-size: 14px; color: #111; font-weight: 600;">
              ${item.name}
            </div>
            <div style="font-size: 12px; color: #666; margin-top: 3px;">
              SKU: ${item.variantSku} &nbsp;|&nbsp; Size: ${item.size}
            </div>
          </td>

          <td style="padding: 14px 12px; border-bottom: 1px solid #eaeaea; text-align:center; font-size: 14px; color: #111;">
            ${item.quantity}
          </td>

          <td style="padding: 14px 12px; border-bottom: 1px solid #eaeaea; text-align:right; font-size: 14px; color: #111; font-weight: 600;">
            ₹${item.price}
          </td>
        </tr>
      `
      )
      .join("");

    // Email HTML (classic like image)
    const htmlContent = `
      <div style="margin:0; padding:0; background:#f5f6f7;">
        <div style="max-width:720px; margin:0 auto; padding:28px 12px;">

          <!-- Header -->
          <div style="background:#84cc16; padding:22px 24px; border-radius:14px 14px 0 0;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div>
              <div style="color:#fff; font-size:16px; font-weight:700; letter-spacing:0.3px;">
                BynaTablet.in
              </div>
              <div style="color:#dbe7e6; font-size:12px; margin-top:2px;">
                Order Confirmation
              </div>
            </div>
          </div>
        </div>

          <!-- Body Container -->
          <div style="background:#ffffff; border-radius:0 0 14px 14px; border:1px solid #e9ecef; border-top:none; overflow:hidden;">

            <!-- Confirmation Block -->
            <div style="padding:22px 24px; text-align:center; border-bottom:1px solid #eef1f3;">
              

              <h1 style="margin:14px 0 6px; font-size:18px; color:#111; letter-spacing:0.4px;">
                ORDER CONFIRMATION
              </h1>

              <p style="margin:0; font-size:13px; line-height:1.6; color:#555;">
                Hello ${customerName || "Customer"},<br/>
                Thank you for your order. We have received it and will ship it soon.
              </p>

              <div style="margin-top:14px;">
                <span style="display:inline-block; padding:9px 14px; background:#2f6b68; color:#fff; border-radius:10px; font-size:13px; font-weight:600;">
                  We're Currently Processing Your Order
                </span>
              </div>
            </div>

            <!-- Order meta -->
            <div style="padding:16px 24px; display:flex; justify-content:space-between; gap:12px; border-bottom:1px solid #eef1f3;">
              <div style="font-size:13px; color:#555;">
                <div style="font-size:11px; color:#888; letter-spacing:0.6px;">ORDER NO</div>
                <div style="font-size:14px; color:#111; font-weight:700; margin-top:3px;">${orderId}</div>
              </div>
              <div style="font-size:13px; color:#555; text-align:right;">
                <div style="font-size:11px; color:#888; letter-spacing:0.6px;">DATE</div>
                <div style="font-size:14px; color:#111; font-weight:700; margin-top:3px;">${formattedDate}</div>
              </div>
            </div>

            <!-- Items -->
            <div style="padding:18px 24px;">
              <table style="width:100%; border-collapse:collapse;">
                <thead>
                  <tr>
                    <th style="text-align:left; padding:10px 12px; font-size:11px; color:#666; letter-spacing:0.8px; border-bottom:1px solid #eaeaea;">
                      ITEM DESCRIPTION
                    </th>
                    <th style="text-align:center; padding:10px 12px; font-size:11px; color:#666; letter-spacing:0.8px; border-bottom:1px solid #eaeaea; width:80px;">
                      QTY
                    </th>
                    <th style="text-align:right; padding:10px 12px; font-size:11px; color:#666; letter-spacing:0.8px; border-bottom:1px solid #eaeaea; width:110px;">
                      PRICE
                    </th>
                  </tr>
                </thead>

                <tbody>
                  ${itemsHtml}
                </tbody>
              </table>

              <!-- Summary -->
              <div style="margin-top:16px; border-top:1px solid #eef1f3; padding-top:14px;">
                <div style="display:flex; justify-content:space-between; padding:6px 0; font-size:13px; color:#444;">
                  <span>Subtotal : &nbsp;</span>
                  <span>₹${safeBill}</span>
                </div>

                <div style="display:flex; justify-content:space-between; padding:6px 0; font-size:13px; color:#444;">
                  <span>Shipping : &nbsp;</span>
                  <span>₹${safeShipping}</span>
                </div>

                <div style="display:flex; justify-content:space-between; padding:6px 0; font-size:13px; color:#444;">
                  <span>Discount Applied : &nbsp;</span>
                  <span>(-₹${safeDiscount})</span>
                </div>

                <div style="display:flex; justify-content:space-between; padding:10px 0; font-size:14px; color:#111; font-weight:800; border-top:1px solid #eef1f3; margin-top:8px;">
                  <span>Total &nbsp;</span>
                  <span>₹${order_amount}</span>
                </div>

                <div style="font-size:12px; color:#666; margin-top:8px;">
                  Payment Method: <strong style="color:#111;">${paymentMethod}</strong>
                </div>
              </div>

              <!-- Shipping Address -->
              <div style="margin-top:18px; padding:14px; border:1px solid #eaeaea; border-radius:12px; background:#fafafa;">
                <div style="font-size:11px; color:#888; letter-spacing:0.8px;">SHIPMENT ADDRESS</div>
                <div style="font-size:13px; color:#111; font-weight:700; margin-top:6px;">${customerName}</div>
                <div style="font-size:13px; color:#444; line-height:1.6; margin-top:4px;">
                  ${customerAddress}<br/>
                  Phone: ${customerPhone}
                </div>
              </div>

              <!-- Support -->
              <div style="margin-top:18px; padding:16px; border-radius:12px; background:#fff7dd; border:1px solid #f1e3ab;">
                <div style="font-size:14px; font-weight:700; color:#111;">Need help with your order?</div>
                <div style="font-size:13px; color:#444; margin-top:6px; line-height:1.6;">
                  Contact our support team and share your Order ID: <strong>${orderId}</strong>
                </div>
                <div style="font-size:13px; color:#111; margin-top:8px;">
                  Support Email: <strong>support@bynatablet.in</strong>
                </div>
              </div>

            </div>

            <!-- Footer -->
            <div style="padding:14px 24px; background:#f8f9fa; border-top:1px solid #eef1f3;">
              <p style="margin:0; font-size:12px; color:#777; line-height:1.6;">
                This is an automated email from BynaTablet.in. Please do not reply to this email.
              </p>
            </div>

          </div>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"BynaTablet.in" <${process.env.MAIL_USER}>`,
      to: customerEmail,
      subject: `Order Confirmation - ${orderId}`,
      html: htmlContent,
    });

    console.log(`Customer confirmation email sent for Order ID: ${orderId}`);
    return true;
  } catch (err) {
    console.error("Error sending customer confirmation email:", err);
    throw new Error("Failed to send customer email");
  }
};
