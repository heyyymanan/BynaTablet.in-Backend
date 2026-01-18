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
          <p><strong>Customer:</strong> ${customerName} Email:(${customerEmail})</p>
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
      to: "shreejiremedies25@gmail.com,mananindia5@gmail.com",
      subject: `🛒 New Order #${orderId} Received`,
      html: htmlContent,
    });

    console.log(`New order email sent for Order ID: ${orderId}`);
    return true;
  } catch (err) {
    console.error("Error sending new order email:", err);
    throw new Error("Failed to send email");
  }
};
